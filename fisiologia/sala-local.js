/* Ensaio local das salas: imita só o que sala-firebase.js usa do Firebase,
   guardando tudo no localStorage deste navegador. Serve ao /simulador e a testes;
   nunca toca a sala real. Só é carregado com ?ensaio=1 em localhost ou dentro do simulador. */
const KEY = 'ae-local-db';
const P = new URLSearchParams(location.search);
const U = P.get('u') || 'solo';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const write = (db) => localStorage.setItem(KEY, JSON.stringify(db));
const seed = () => { const db = read(); if (!db['config/mestres']) { db['config/mestres'] = { emails: ['prof@local'] }; write(db); } };
seed();

export const initializeApp = () => ({});
export const getApps = () => [];
export const getFirestore = () => ({});
export const serverTimestamp = () => Date.now();

const UK = 'ae-local-user-' + U;
let current = null;
try { current = JSON.parse(sessionStorage.getItem(UK) || 'null'); } catch {}
const auth = {
  get currentUser() { return current; },
  authStateReady: () => Promise.resolve()
};
const setUser = (u) => { current = u; try { u ? sessionStorage.setItem(UK, JSON.stringify(u)) : sessionStorage.removeItem(UK); } catch {} return u; };
export const getAuth = () => auth;
export class GoogleAuthProvider { setCustomParameters() {} }
export const signInWithPopup = async () => ({ user: setUser({ uid: 'prof-' + U, email: 'prof@local', isAnonymous: false }) });
export const signInAnonymously = async () => ({ user: setUser({ uid: 'anon-' + U, email: null, isAnonymous: true }) });
export const signOut = async () => { setUser(null); };

const path = (segs) => segs.join('/');
export const doc = (_db, ...s) => ({ path: path(s) });
export const collection = (_db, ...s) => ({ path: path(s), col: true });
const snap = (p, data) => ({ id: p.split('/').pop(), exists: () => data !== undefined, data: () => (data === undefined ? undefined : JSON.parse(JSON.stringify(data))) });
export const getDoc = async (r) => snap(r.path, read()[r.path]);
export const setDoc = async (r, d) => { const db = read(); db[r.path] = JSON.parse(JSON.stringify(d)); write(db); };
export const updateDoc = async (r, d) => { const db = read(); if (!db[r.path]) throw new Error('Documento não existe'); db[r.path] = { ...db[r.path], ...JSON.parse(JSON.stringify(d)) }; write(db); };
const filhos = (db, p) => Object.keys(db).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'));
const colSnap = (db, p) => ({ docs: filhos(db, p).map(k => snap(k, db[k])) });
export const getDocs = async (c) => colSnap(read(), c.path);
export const onSnapshot = (ref, cb) => {
  let ult = null;
  const tick = () => {
    const db = read();
    const v = ref.col ? filhos(db, ref.path).map(k => [k, db[k]]) : db[ref.path];
    const s = JSON.stringify(v);
    if (s === ult) return;
    ult = s;
    cb(ref.col ? colSnap(db, ref.path) : snap(ref.path, db[ref.path]));
  };
  tick();
  const t = setInterval(tick, 250);
  return () => clearInterval(t);
};
