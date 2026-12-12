/* Where the team draw state lives: one Firestore doc (pklmng-vgcup-teamdraw/state), or this browser's localStorage
   with ?demo (no Firebase; open /tv?demo and /teamsettings?demo in two tabs of the same browser). */
import { emptyState } from './teamdraw-logic.js';
import CFG from './config.js';

const COLL = 'pklmng-vgcup-teamdraw', DOC = 'state', ACCOUNT = 'teams@picklemanage.app', LS = 'vgcup-teamdraw-demo';
const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
export const isDemo = new URLSearchParams(location.search).has('demo');

/** -> { demo, onAuth(cb(bool)), signIn(passcode), signOut(), watch(cb(state, {live})), save(state) } */
export async function openStore() {
  if (isDemo) {
    const read = () => { try { return JSON.parse(localStorage.getItem(LS)) || emptyState(); } catch { return emptyState(); } };
    const subs = new Set();
    addEventListener('storage', e => { if (e.key === LS) subs.forEach(cb => cb(read(), { live: true })); });
    let authCb = () => {}, inside = sessionStorage.getItem(LS + '-in') === '1';
    return {
      demo: true,
      onAuth(cb) { authCb = cb; cb(inside); },
      async signIn(pass) { if (pass !== 'dec2026') throw Object.assign(new Error('bad'), { code: 'auth/invalid-credential' }); inside = true; sessionStorage.setItem(LS + '-in', '1'); authCb(true); },
      async signOut() { inside = false; sessionStorage.removeItem(LS + '-in'); authCb(false); },
      watch(cb) { subs.add(cb); cb(read(), { live: true }); return () => subs.delete(cb); },
      async save(state) { localStorage.setItem(LS, JSON.stringify(state)); subs.forEach(cb => cb(state, { live: true })); },
    };
  }
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const app = initializeApp(CFG.firebase.atmos1, 'teamdraw');
  const auth = A.getAuth(app), db = F.getFirestore(app), ref = F.doc(db, COLL, DOC);
  return {
    demo: false,
    onAuth(cb) { A.onAuthStateChanged(auth, u => cb(!!u)); },
    signIn(pass) { return A.signInWithEmailAndPassword(auth, ACCOUNT, pass); },
    signOut() { return A.signOut(auth); },
    watch(cb, onErr = console.warn) {
      return F.onSnapshot(ref, { includeMetadataChanges: true },
        snap => cb({ ...emptyState(), ...(snap.data() || {}) }, { live: !snap.metadata.fromCache && !snap.metadata.hasPendingWrites }), onErr);
    },
    save(state) { return F.setDoc(ref, state); },
  };
}

/** Random number in [0,1) from the browser's crypto source. */
export function rand() { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; }
export const newId = () => Date.now().toString(36) + '-' + Math.floor(rand() * 1e9).toString(36);
