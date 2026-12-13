/* Shared state between control.html and the TV (index.html).
   Online: one Firestore doc on atmos1 (same collection as the CCPC Election app), stored as a JSON string.
   Add ?local to both URLs to sync through this browser only (testing without internet). */
import CFG from '../config.js';

export function fresh() { return { v: 1, prize: '', sound: true, round: null, winners: [] }; }

export async function connect(onState, onError = () => {}) {
  const local = new URLSearchParams(location.search).has('local');
  if (local) {
    const KEY = 'ccpc-xmas-raffle-2026', bc = new BroadcastChannel(KEY);
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); } };
    bc.onmessage = () => onState(read());
    setTimeout(() => onState(read()));
    return { local: true, save(S) { localStorage.setItem(KEY, JSON.stringify(S)); bc.postMessage(1); } };
  }
  const { initializeApp } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js');
  const { getFirestore, doc, onSnapshot, setDoc } = await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js');
  const app = initializeApp(CFG.firebase.atmos1, 'xmas-raffle');
  const REF = doc(getFirestore(app), 'pklmng-ccpc-election', 'xmas-raffle-2026');
  onSnapshot(REF, s => {
    let S = fresh();
    try { if (s.exists()) S = { ...fresh(), ...JSON.parse(s.data().json) }; } catch (e) { console.warn(e); }
    onState(S);
  }, e => { console.warn(e); onError(e); });
  return {
    local: false,
    save(S) { return setDoc(REF, { json: JSON.stringify(S), updatedAtMs: Date.now() }).catch(e => { console.warn(e); onError(e); }); },
  };
}
