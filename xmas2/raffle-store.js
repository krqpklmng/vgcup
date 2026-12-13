/* Shared state between xmas2-control/index.html and the TV (index.html).
   Local mode (pages opened from a folder, or ?local in the URL): syncs through this computer only,
   so open the TV and the control in two windows of the same browser.
   Online: one Firestore doc on atmos1 (same collection as the CCPC Election app), stored as a JSON string. */
(function () {
  function fresh() { return { v: 1, prize: '', sound: true, round: null, winners: [] }; }
  const isLocal = () => location.protocol === 'file:' || new URLSearchParams(location.search).has('local');

  async function connect(onState, onError) {
    onError = onError || function () {};
    if (isLocal()) {
      const KEY = 'ccpc-xmas-raffle-2026';
      const read = () => { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY))); } catch (e) { return fresh(); } };
      let bc = null; try { bc = new BroadcastChannel(KEY); bc.onmessage = () => onState(read()); } catch (e) {}
      addEventListener('storage', e => { if (e.key === KEY) onState(read()); });
      setTimeout(() => onState(read()));
      return { local: true, save(S) { localStorage.setItem(KEY, JSON.stringify(S)); try { bc && bc.postMessage(1); } catch (e) {} } };
    }
    const CFG = (await import(new URL('../config.js', location.href).href)).default;
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js');
    const { getFirestore, doc, onSnapshot, setDoc } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
    const REF = doc(getFirestore(initializeApp(CFG.firebase.atmos1, 'xmas-raffle')), 'pklmng-ccpc-election', 'xmas-raffle-2026');
    onSnapshot(REF, s => {
      let S = fresh();
      try { if (s.exists()) S = Object.assign(fresh(), JSON.parse(s.data().json)); } catch (e) { console.warn(e); }
      onState(S);
    }, e => { console.warn(e); onError(e); });
    return { local: false, save(S) { return setDoc(REF, { json: JSON.stringify(S), updatedAtMs: Date.now() }).catch(e => { console.warn(e); onError(e); }); } };
  }
  window.RaffleStore = { fresh, connect, isLocal };
})();
