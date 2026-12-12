/* Sound effects of the team draw TV, made with Web Audio (no audio files): reel ticks that slow down with the reel,
   a bell when a name lands, a short fanfare when a team is complete. Browsers allow sound only after a click on the
   page, so unlock() must run inside a click handler. */

/** CSS cubic-bezier(x1,y1,x2,y2) as a function of time 0..1 -> progress 0..1 */
export function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  const df = (a, b, t) => 3 * a * (1 - t) ** 2 + 6 * (b - a) * t * (1 - t) + 3 * (1 - b) * t * t;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const d = df(x1, x2, t); if (Math.abs(d) < 1e-6) break; t -= (f(x1, x2, t) - x) / d; t = Math.min(1, Math.max(0, t)); }
    return f(y1, y2, t);
  };
}

export function createSound() {
  let ctx = null, master = null, on = true;
  const ready = () => ctx && ctx.state === 'running' && on;

  function tone({ freq, type = 'sine', at = 0, dur = 0.3, vol = 0.3, attack = 0.005, to = null }) {
    const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function click(at, vol = 0.22) {   // short filtered noise burst = one reel tick
    const t0 = ctx.currentTime + at, len = Math.floor(ctx.sampleRate * 0.03), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2; g.gain.value = vol;
    src.connect(bp).connect(g).connect(master); src.start(t0);
    tone({ freq: 1800, type: 'square', at, dur: 0.02, vol: vol * 0.25 });
  }

  return {
    get unlocked() { return !!ctx && ctx.state === 'running'; },
    async unlock() {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination); }
      if (ctx.state !== 'running') await ctx.resume();
    },
    setOn(v) { on = !!v; },
    /** one tick each time the reel passes a name: `count` names over `ms`, moving along `ease` */
    spin(count, ms, ease) {
      if (!ready()) return;
      let last = 0;
      for (let t = 0; t <= ms; t += 8) {
        const i = Math.floor(ease(t / ms) * count);
        if (i > last) { last = i; click(t / 1000, 0.12 + 0.12 * (t / ms)); }
      }
    },
    ding() {
      if (!ready()) return;
      tone({ freq: 1318.5, dur: 1.4, vol: 0.32 });
      tone({ freq: 1975.5, dur: 0.9, vol: 0.14 });
      tone({ freq: 659.25, type: 'triangle', dur: 0.6, vol: 0.18 });
      tone({ freq: 2637, dur: 0.35, vol: 0.06, at: 0.01 });
    },
    fanfare() {
      if (!ready()) return;
      [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.38]].forEach(([f, at], i) => {
        const dur = i === 3 ? 1.1 : 0.22;
        tone({ freq: f, type: 'sawtooth', at, dur, vol: 0.07, attack: 0.01 });
        tone({ freq: f, type: 'triangle', at, dur, vol: 0.16, attack: 0.01 });
      });
      tone({ freq: 523.25, type: 'triangle', at: 0.38, dur: 1.1, vol: 0.12, attack: 0.01 });
      tone({ freq: 783.99, type: 'triangle', at: 0.38, dur: 1.1, vol: 0.1, attack: 0.01 });
    },
  };
}
