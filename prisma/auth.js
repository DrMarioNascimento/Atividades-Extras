import { limparSalas } from '../fisiologia/inatividade.mjs';
import * as fs from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
// Existing Atividades Extras Firebase; no new database or exposed allowlist.
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js';
import { getFirestore, doc, getDocFromServer } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
const CONFIG = {
  apiKey: 'AIzaSyCDpYpar6S9X1uQvjm8yf4WXJGxXHxZLNM',
  authDomain: 'atividades-extras-e40b6.firebaseapp.com',
  projectId: 'atividades-extras-e40b6',
  storageBucket: 'atividades-extras-e40b6.firebasestorage.app',
  messagingSenderId: '220943378937',
  appId: '1:220943378937:web:7c24574644d58a760bf528'
};
const app=getApps().find(a=>a.name==='ae-salas')||initializeApp(CONFIG,'ae-salas');
const auth=getAuth(app), db=getFirestore(app);
let epoch=0;
export function subscribe(callback) {
  getRedirectResult(auth).catch(()=>callback({state:'error',message:'Não foi possível concluir a entrada. Tente novamente.'}));
  return onAuthStateChanged(auth, async user=>{
    const n=++epoch;
    if(!user){callback({state:'guest'});return;}
    callback({state:'checking'});
    if(user.isAnonymous || !user.emailVerified || !user.email || !user.providerData.some(p=>p.providerId==='google.com')){
      if(n===epoch)callback({state:'denied',message:'Use uma conta Google docente autorizada.'});return;
    }
    try{
      const snap=await getDocFromServer(doc(db,'config','mestres'));
      if(n!==epoch)return;
      if(snap.exists()&&Array.isArray(snap.data().emails)&&snap.data().emails.some(e=>typeof e==='string'&&e===user.email)){
        await limparSalas(fs, db, user.uid);
        if(n!==epoch)return;
        callback({state:'teacher',uid:user.uid});
      }else callback({state:'denied',message:'Esta conta não está autorizada para condução docente.'});
    }catch(e){if(n===epoch)callback({state:'error',message:'Não foi possível conferir a autorização no servidor. Acesso docente permanece bloqueado.'});}
  },()=>callback({state:'error',message:'Falha na autenticação. Tente novamente.'}));
}
export async function enter(){
  const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
  try{await signInWithPopup(auth,p);}catch(e){
    if(['auth/popup-blocked','auth/operation-not-supported-in-this-environment'].includes(e.code)){await signInWithRedirect(auth,p);return;}
    throw e;
  }
}
export async function leave(){await signOut(auth);}
