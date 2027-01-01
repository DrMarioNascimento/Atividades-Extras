import { acompanhar, limparSalas, operacoes } from './inatividade.mjs';
import { pausarRelogio, pararRelogio, recuperarPartida, salvarPartida } from './operacao-sessao.js';
const PARAM = new URLSearchParams(location.search);
/* Ensaio local (?ensaio=1): usa sala-local.js em vez do Firebase; só em localhost ou dentro do /simulador. */
const ENSAIO = PARAM.has('ensaio') && (['localhost', '127.0.0.1'].includes(location.hostname) || window.parent !== window);
const G = 'https://www.gstatic.com/firebasejs/12.17.1/';
const [MA, MU, MF] = ENSAIO
  ? await Promise.all([import('./sala-local.js'), import('./sala-local.js'), import('./sala-local.js')])
  : await Promise.all([import(G + 'firebase-app.js'), import(G + 'firebase-auth.js'), import(G + 'firebase-firestore.js')]);
const { initializeApp, getApps } = MA;
const { getAuth, GoogleAuthProvider, signInWithPopup, signInAnonymously, signOut } = MU;
const { getFirestore, doc, getDoc, getDocs, setDoc, updateDoc, collection, onSnapshot } = MF;

/* Sala dos laboratórios de Fisiologia — no formato do Laboratório do
   Pesquisador (Learning-lab/delineamentos): tela inicial com "Entrar na sala"
   e "Módulo do Professor", equipes com nome e emoji, e um painel-telão com a
   grade de equipes e o placar de cadeados da partida. O QR fica num modal.

   O professor entra com o Google (conta conferida em config/mestres); as
   equipes entram sem conta (anônimo) e gravam só o próprio progresso.

   Nenhum laboratório foi reescrito para isto: o progresso é lido da tela que
   eles já pintam (cadeados, status da missão, modal de falha). Os sete usam
   os mesmos ids, e é esse o contrato. */

const CONFIG = {
  apiKey: 'AIzaSyCDpYpar6S9X1uQvjm8yf4WXJGxXHxZLNM',
  authDomain: 'atividades-extras-e40b6.firebaseapp.com',
  projectId: 'atividades-extras-e40b6',
  storageBucket: 'atividades-extras-e40b6.firebasestorage.app',
  messagingSenderId: '220943378937',
  appId: '1:220943378937:web:7c24574644d58a760bf528'
};
const app = getApps().find(a => a.name === 'ae-salas') || initializeApp(CONFIG, 'ae-salas');
const auth = getAuth(app), db = getFirestore(app);

const LAB = decodeURIComponent(location.pathname.split('/').pop() || '').replace(/\.html$/i, '');
const TITULO = (document.querySelector('header h1')?.textContent || document.title).replace(/^Operação:\s*/, '').trim();
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GUARDA = 'ae.sala.' + LAB;
const CADEADOS = 2;
const EMOJIS = ['🦊', '🐨', '🦉', '🐙', '🦁', '🐼', '🐝', '🐯', '🐱', '🐰', '🐻', '🐧', '🦋', '🐢', '🐬', '🦈', '🦅', '🐘', '🦒', '🐵', '🦄', '🐞', '🦜', '🐳', '🔬', '🧬', '🦴', '💪', '⚡', '🧠', '🫀', '🫁', '🧪', '🚀', '🌟', '🔥', '🏆', '⚽', '🏀', '🍀'];
const UNICOS = EMOJIS.length;
const BOT = PARAM.get('bot') || '';

let code = '', role = '', room = null, equipes = [], unsubRoom = null, unsubEquipes = null, unsubTv = null;
let tv = false, telaoMs = 0, tickTv = null, beatTv = null, batidaId = null, banido = false, bloqueado = false;
let tentativas = 0, falhas = 0, inicioMs = 0, ultimoEnvio = '', ultimoStatus = '', envioTimer = null;
let entrada = { codigo: '', avatar: '' };

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const anteriores = new Set();
const colecao = c => ENSAIO || anteriores.has(c) ? 'salas' : operacoes[LAB];
const salaRef = c => doc(db, colecao(c), c);
async function localizar(c) {
  if (ENSAIO) return getDoc(salaRef(c));
  const atual = await MF.getDocFromServer(doc(db, operacoes[LAB], c));
  if (atual.exists()) { anteriores.delete(c); return atual; }
  const anterior = await MF.getDocFromServer(doc(db, 'salas', c));
  if (anterior.exists() && anterior.data().lab === LAB) anteriores.add(c);
  return anterior;
}
const equipeRef = (c, uid) => doc(db, colecao(c), c, 'equipes', uid);
function gerar() { let s = ''; for (let i = 0; i < 6; i++) s += ALFA[Math.floor(Math.random() * ALFA.length)]; return s; }
function linkDe(c, lab = LAB) { const u = new URL(lab + '.html', location.href); u.searchParams.set('sala', c); return u.toString(); }
function guardar(c) { try { c ? localStorage.setItem(GUARDA, c) : localStorage.removeItem(GUARDA); } catch {} }
function guardado() { try { return localStorage.getItem(GUARDA) || ''; } catch { return ''; } }

function css() {
  if (!document.querySelector('link[data-ae-fontes]')) {
    const f = document.createElement('link');
    f.rel = 'stylesheet'; f.dataset.aeFontes = '1';
    f.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=IBM+Plex+Mono:wght@500;600&display=swap';
    document.head.appendChild(f);
  }
  const st = document.createElement('style');
  st.textContent = `
#aeGate{--ink:#1c2620;--ink-soft:#3b453d;--green-dark:#0f2e24;--green-mid:#1e4a3a;--green-ok:#2c6349;--paper:#f3ede0;--paper-2:#eae1c8;--line:#c9b98c;--gold:#b6893a;--gold-soft:#dcae5b;--gold-dim:#9c7936;--red:#8f3b2e;--display:'Oswald','Arial Narrow',sans-serif;--body:'Lora',Georgia,serif;--mono:'IBM Plex Mono','Courier New',monospace;
  position:fixed;inset:0;z-index:2000;overflow:auto;font-family:var(--body);color:var(--ink);line-height:1.55;-webkit-font-smoothing:antialiased;
  background:radial-gradient(1200px 600px at 20% -10%,rgba(182,137,58,.10),transparent 60%),var(--paper)}
#aeGate[hidden]{display:none}
#aeGate *{box-sizing:border-box}
.ae-app{max-width:540px;margin:0 auto;min-height:100%;padding-bottom:32px}
.ae-app.wide{max-width:100%}
.ae-brand{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:22px 16px 20px;background:linear-gradient(180deg,var(--green-dark),var(--green-mid) 65%,var(--green-ok));color:var(--paper);border-bottom:3px solid var(--gold)}
.ae-brand-name{font-family:var(--mono);font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--gold-soft)}
.ae-brand-title{font-family:var(--display);font-size:1.35rem;font-weight:700;color:var(--paper);line-height:1.2}
.ae-section{padding:12px 16px 20px}
.ae-card{background:linear-gradient(180deg,#fffef9 0%,var(--paper) 55%,var(--paper-2) 100%);border-radius:10px;padding:16px;margin-bottom:12px;border:1.5px solid rgba(15,46,36,.12);box-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 4px 0 rgba(15,46,36,.1),0 10px 22px rgba(15,46,36,.12)}
.ae-card p{font-size:14.5px;margin:0 0 8px}
.ae-eyebrow{font-family:var(--mono);font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#7a5721;display:block;margin-bottom:4px}
.ae-muted{color:var(--ink-soft);font-size:13px}
.ae-hero{text-align:center;padding:22px 10px 14px}
.ae-hero h1{font-family:var(--display);font-size:1.75rem;color:var(--green-dark);line-height:1.15;margin:0}
.ae-hero p{font-size:14.5px;color:var(--ink-soft);margin-top:8px}
.ae-actions{display:flex;flex-direction:column;gap:12px;margin-top:18px}
.ae-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-family:var(--mono);font-size:13px;font-weight:600;letter-spacing:.04em;padding:14px 18px;border:none;border-radius:8px;cursor:pointer;transition:transform .1s,box-shadow .1s;text-decoration:none}
.ae-block{width:100%}
.ae-primary{background:linear-gradient(180deg,var(--green-ok) 0%,var(--green-dark) 100%);color:var(--paper);box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 5px 0 #0a1f18,0 10px 20px rgba(15,46,36,.35)}
.ae-secondary{background:linear-gradient(180deg,#fffef9 0%,var(--paper) 55%,var(--paper-2) 100%);color:var(--green-dark);border:1.5px solid rgba(15,46,36,.2);box-shadow:0 1px 0 rgba(255,255,255,.85) inset,0 4px 0 rgba(15,46,36,.16),0 8px 16px rgba(15,46,36,.12)}
.ae-gold{background:linear-gradient(180deg,var(--gold-soft) 0%,var(--gold) 55%,var(--gold-dim) 100%);color:var(--green-dark);font-weight:700;box-shadow:0 1px 0 rgba(255,255,255,.45) inset,0 5px 0 #7a5a22,0 10px 18px rgba(182,137,58,.35)}
.ae-danger{background:linear-gradient(180deg,#a64a3b 0%,var(--red) 100%);color:#fff5ef;box-shadow:0 5px 0 #5a2219,0 10px 18px rgba(143,59,46,.3)}
.ae-ghost{background:transparent;color:var(--ink-soft);text-decoration:underline;text-underline-offset:3px;padding:8px 4px;font-size:12px;box-shadow:none}
.ae-btn:active{transform:translateY(3px)}
.ae-btn:disabled{opacity:.45;cursor:not-allowed;transform:none}
.ae-btn,.ae-select,.ae-input{min-height:44px}
.ae-sm{padding:10px 14px;font-size:12.5px}
.ae-code-input{width:100%;padding:14px 12px;border:1.5px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:1.4rem;letter-spacing:.2em;text-align:center;text-transform:uppercase;background:#fff;color:var(--green-dark);font-weight:700}
.ae-input,.ae-select{width:100%;padding:12px;border:1.5px solid var(--line);border-radius:8px;font-size:16px;background:#fff;color:var(--ink);font-family:var(--body)}
.ae-label{font-family:var(--mono);font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft);display:block;margin:12px 0 4px}
.ae-erro{color:var(--red);font-size:13px;text-align:center;margin-top:8px;min-height:18px}
.ae-emoji{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0 4px}
.ae-emoji button{width:46px;height:46px;min-width:46px;min-height:46px;flex:0 0 46px;padding:0;border-radius:10px;border:1.5px solid var(--line);background:#fffef9;font-size:23px;cursor:pointer;line-height:1}
.ae-emoji button.on{border-color:var(--gold);box-shadow:0 0 0 3px rgba(220,174,91,.45)}
/* Painel-telão */
.ae-live{display:flex;flex-direction:column;gap:14px;min-height:calc(100vh - 92px);padding-bottom:6px}
.ae-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.ae-info{display:flex;flex-direction:column;gap:2px}
.ae-count{font-family:var(--mono);font-size:14px;color:var(--green-mid);font-weight:700}
.ae-tb-actions{display:flex;gap:8px;flex-wrap:wrap}
.ae-placar{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.ae-pl{border-radius:12px;padding:10px 12px;text-align:center;border:1.5px solid rgba(15,46,36,.14);background:linear-gradient(180deg,#fffef9,var(--paper));box-shadow:0 4px 0 rgba(15,46,36,.1),0 8px 16px rgba(15,46,36,.1)}
.ae-pl b{display:block;font-family:var(--display);font-size:2.2rem;line-height:1.05;color:var(--green-dark)}
.ae-pl span{font-family:var(--mono);font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft)}
.ae-pl.aberto{border-color:var(--green-ok);background:linear-gradient(180deg,#f3faf6,#d8ebe0)}.ae-pl.aberto b{color:var(--green-ok)}
.ae-pl.fechado{border-color:var(--red);background:linear-gradient(180deg,#fbf1ee,#f0d9d2)}.ae-pl.fechado b{color:var(--red)}
.ae-barra{height:10px;border-radius:99px;background:#e4d6d0;overflow:hidden;border:1px solid rgba(15,46,36,.12)}
.ae-barra i{display:block;height:100%;background:linear-gradient(90deg,var(--green-ok),#4c8266);transition:width .4s}
.ae-grid-wrap{flex:1;min-height:320px;background:linear-gradient(180deg,#fffef9 0%,var(--paper) 100%);border:1.5px solid rgba(15,46,36,.14);border-radius:16px;padding:12px;display:flex;box-shadow:0 1px 0 rgba(255,255,255,.85) inset,0 4px 0 rgba(15,46,36,.1),0 10px 22px rgba(15,46,36,.12)}
.ae-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;width:100%;align-content:start}
.ae-eq{width:100%;min-height:130px;background:linear-gradient(180deg,#f7f5ef 0%,#ebe4d4 100%);border:1.5px solid rgba(15,46,36,.18);border-radius:12px;padding:10px 8px;text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-family:var(--body);color:var(--ink);box-shadow:0 1px 0 rgba(255,255,255,.95) inset,0 5px 0 rgba(15,46,36,.14),0 10px 18px rgba(15,46,36,.12)}
.ae-eq:active{transform:translateY(3px)}
.ae-eq .av{font-size:26px;line-height:1}
.ae-eq .nm{font-size:13.5px;font-weight:700;color:var(--green-dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin-top:4px}
.ae-eq .ph{font-size:12px;color:var(--ink-soft);font-family:var(--mono);max-width:100%;margin-top:2px;line-height:1.3}
.ae-eq .sc{margin-top:auto;padding-top:6px;font-size:1.35rem;letter-spacing:.08em;line-height:1}
.ae-eq.st-andamento{border-color:var(--gold);background:linear-gradient(180deg,#fff9ee 0%,#f3e4c4 100%)}
.ae-eq.st-concluiu{border-color:var(--green-ok);background:linear-gradient(180deg,#f3faf6 0%,#d8ebe0 100%)}
.ae-eq.st-falhou{border-color:var(--red);background:linear-gradient(180deg,#fbf1ee 0%,#f0d9d2 100%)}
.ae-vazia{grid-column:1/-1;text-align:center;padding:28px 16px;color:var(--ink-soft);font-size:15px;border:1.5px dashed rgba(15,46,36,.2);border-radius:12px;background:rgba(255,255,255,.4)}
@media(min-width:900px){
  .ae-live{padding:4px 18px 10px;gap:16px}.ae-grid-wrap{padding:18px;border-radius:20px}
  .ae-grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px}
  .ae-eq{min-height:165px;border-radius:14px}.ae-eq .av{font-size:36px}.ae-eq .nm{font-size:15.5px}.ae-eq .ph{font-size:12.5px}.ae-eq .sc{font-size:1.8rem}
  .ae-pl b{font-size:2.8rem}.ae-count{font-size:16px}.ae-brand-title{font-size:1.6rem}
}
@media(min-width:1400px){
  .ae-live{padding:6px 32px 16px}.ae-grid-wrap{padding:24px}
  .ae-grid{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:20px}
  .ae-eq{min-height:205px;border-radius:18px}.ae-eq .av{font-size:50px}.ae-eq .nm{font-size:20px}.ae-eq .ph{font-size:15px}.ae-eq .sc{font-size:2.4rem}
  .ae-pl b{font-size:3.6rem}.ae-pl span{font-size:13px}.ae-count{font-size:19px}.ae-brand-title{font-size:2rem}.ae-brand-name{font-size:13px}
}
@media(max-width:520px){.ae-pl b{font-size:1.7rem}.ae-pl span{font-size:12px}}
/* Modais */
.ae-modal-bg{position:fixed;inset:0;background:rgba(15,46,36,.45);display:flex;align-items:center;justify-content:center;z-index:2100;padding:18px}
.ae-modal{background:linear-gradient(180deg,#fffef9 0%,var(--paper) 100%);border:1.5px solid rgba(15,46,36,.16);border-radius:12px;padding:20px 18px 16px;width:100%;max-width:360px;max-height:calc(100vh - 36px);overflow:auto;box-shadow:0 12px 32px rgba(15,46,36,.22);text-align:center}
.ae-modal h3{font-family:var(--display);font-size:1.2rem;color:var(--green-dark);margin:0 0 6px}
.ae-modal .ae-btn{width:100%;margin-top:8px}
.ae-modal .ae-label,.ae-modal .ae-select,.ae-modal .ae-input{text-align:left}
.ae-codigo{font-family:var(--mono);font-size:2rem;font-weight:700;letter-spacing:.14em;color:var(--green-dark);margin:6px 0 4px}
.ae-status{display:inline-block;margin:2px 0 10px;padding:3px 9px;border-radius:999px;font-family:var(--mono);font-size:12px;letter-spacing:.05em;text-transform:uppercase;background:rgba(44,99,73,.12);color:var(--green-ok);border:1px solid rgba(44,99,73,.25)}
.ae-qr{width:220px;height:220px;margin:4px auto 10px;border-radius:12px;background:#fff;border:1.5px solid var(--line);padding:8px}
.ae-qr svg{display:block;width:100%;height:100%}
.ae-link{font-size:12px;color:var(--ink-soft);word-break:break-all;margin:6px 0 4px;font-family:var(--mono);line-height:1.35}
#aePrint{display:none}
@media print{body.ae-print>*:not(#aePrint){display:none!important}body.ae-print #aePrint{display:block!important;padding:18px;font-family:Georgia,serif;color:#111}#aePrint h1{font-size:20px;margin:0 0 4px}#aePrint h2{font-size:16px;margin:18px 0 4px}#aePrint table{width:100%;border-collapse:collapse;margin-top:6px}#aePrint td{border-bottom:1px solid #bbb;padding:6px 4px;font-size:13px;vertical-align:top}#aePrint td:first-child{font-weight:700;width:42%}#aePrint .eq{break-inside:avoid}#aePrint small{color:#555}}
.ae-det{text-align:left;font-size:14.5px;margin-top:10px}
.ae-det div{padding:8px 0;border-bottom:1px solid rgba(15,46,36,.1)}
.ae-det b{font-family:var(--mono);font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-soft);display:block}

.ae-key{background:linear-gradient(180deg,#8b5cf6,#5b2fa8);color:#fff;border:1.5px solid #3e1f7a;box-shadow:0 4px 0 #3e1f7a,0 8px 14px rgba(62,31,122,.28)}
.ae-key:active{transform:translateY(3px);box-shadow:0 1px 0 #3e1f7a}
.ae-emoji{display:grid!important;grid-template-columns:repeat(8,1fr);gap:5px!important}
.ae-emoji button{width:auto!important;height:40px!important;font-size:21px!important;padding:0}
.ae-emoji button.taken{opacity:.22;filter:grayscale(1);cursor:not-allowed}
.ae-emoji button{background:linear-gradient(180deg,#fffef9,#eae1c8);box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 4px 0 rgba(15,46,36,.18),0 7px 12px rgba(15,46,36,.14);transition:transform .1s,box-shadow .1s;margin-bottom:4px}
.ae-emoji button:active:not(.taken){transform:translateY(3px);box-shadow:0 1px 0 rgba(15,46,36,.18)}
.ae-emoji button.on{box-shadow:0 0 0 3px rgba(220,174,91,.55),0 4px 0 #9c7936,0 7px 12px rgba(15,46,36,.14)}
.ae-emoji button.taken{box-shadow:none}
.ae-eq.semsinal{opacity:.55}
.ae-fora{margin-top:10px;font-size:13px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ae-fora-i{display:inline-flex;gap:6px;align-items:center;padding:4px 8px;border:1.5px solid var(--line);border-radius:10px;background:#fffef9}
.ae-tvcode{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:0 4px 4px}
.ae-codigo-tv{font-size:clamp(2rem,4.6vw,3.6rem)!important;margin:0!important}
.ae-qr-tv{width:clamp(96px,11vw,170px)!important;height:clamp(96px,11vw,170px)!important;margin:0!important;padding:4px!important}
#aeInfoBtn{position:fixed;z-index:1500;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));width:46px;height:46px;border-radius:50%;border:1.5px solid #b6893a;background:linear-gradient(180deg,#fffef9,#eae1c8);color:#0f2e24;font:700 22px/1 Georgia,serif;font-style:italic;box-shadow:0 4px 0 #9c7936,0 8px 14px rgba(15,46,36,.25);cursor:pointer}
#aeInfoBtn:active{transform:translateY(3px)}
#aeFs{position:fixed;z-index:2200;right:14px;top:14px;min-height:44px;padding:0 14px;border:1.5px solid #b6893a;border-radius:10px;background:linear-gradient(180deg,#fffef9,#eae1c8);color:#0f2e24;font:600 14px system-ui,sans-serif;box-shadow:0 4px 0 #9c7936;cursor:pointer}
/* Botão flutuante (fora do gate) */
#aeSalaBtn{position:fixed;z-index:1500;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));min-height:46px;padding:0 16px;border:1.5px solid #b6893a;border-radius:10px;background:linear-gradient(180deg,#fffef9,#f3ede0);color:#0f2e24;font:600 13px 'IBM Plex Mono',monospace;box-shadow:0 4px 0 rgba(15,46,36,.25),0 8px 20px rgba(0,0,0,.4);cursor:pointer}
#aeSalaBtn.erro{border-color:#8f3b2e;color:#8f3b2e}
.ae-fixo{outline:2px solid #dcae5b;outline-offset:1px}`;
  document.head.appendChild(st);
}

function gate() {
  let el = $('aeGate');
  if (!el) { el = document.createElement('div'); el.id = 'aeGate'; document.body.appendChild(el); }
  el.hidden = false;
  return el;
}
function fecharGate() { const el = $('aeGate'); if (el) el.hidden = true; }
function marca(nome, titulo) { return `<div class="ae-brand"><div><div class="ae-brand-name">${esc(nome)}</div><div class="ae-brand-title">${esc(titulo)}</div></div></div>`; }
function pintar(html, largo = false) { gate().innerHTML = `<div class="ae-app${largo ? ' wide' : ''}">${html}</div>`; }
function modal(html, id = 'aeModal') {
  fecharModal(id);
  const bg = document.createElement('div');
  bg.className = 'ae-modal-bg'; bg.id = id;
  bg.innerHTML = `<div class="ae-modal" role="dialog" aria-modal="true">${html}</div>`;
  bg.addEventListener('click', e => { if (e.target === bg) fecharModal(id); });
  gate().appendChild(bg);
  return bg;
}
function fecharModal(id = 'aeModal') { $(id)?.remove(); }

/* ---------- Início ---------- */
function extras() { const u = new URLSearchParams(); if (ENSAIO) { u.set('ensaio', '1'); if (PARAM.get('u')) u.set('u', PARAM.get('u')); if (PARAM.has('sim')) u.set('sim', '1'); } return u; }
function telaoUrl(c) { const u = new URL(LAB + '.html', location.href); extras().forEach((v, k) => u.searchParams.set(k, v)); u.searchParams.set('telao', c); return u.toString(); }

function inicio(msg = '') {
  role = ''; code = ''; tv = false;
  pintar(`${marca('Fisiologia · Operações de sala', 'Laboratório de Fisiologia')}
<div class="ae-section">
  <div class="ae-hero"><h1>${esc(TITULO)}</h1><p>Missão em equipe com casos clínicos, esportivos e de inclusão. Cada fase validada abre um cadeado.</p></div>
  <div class="ae-card"><span class="ae-eyebrow">Como funciona</span><p>O professor abre a sala e projeta o código. Você entra pelo QR ou digitando o código, escolhe um nome e um emoji e começa a missão.</p></div>
  ${msg ? `<div class="ae-erro">${esc(msg)}</div>` : ''}
  <div class="ae-actions">
    <button class="ae-btn ae-gold ae-block" id="aeEntrar">Participar com código</button>
    <button class="ae-btn ae-key ae-block" id="aeProf">🔒 Só o Professor tem a chave</button>
    <a class="ae-btn ae-ghost" href="./" style="align-self:center">← Operações de sala</a>
  </div>
  <p class="ae-muted" style="margin-top:18px;font-size:12px;text-align:center">Simuladores interativos utilizados nas disciplinas de Fisiologia Humana do Prof. Dr. Mário César Nascimento ©</p>
</div>`);
  $('aeEntrar').onclick = () => telaCodigo('');
  $('aeProf').onclick = () => modalProfessor();
}

function modalProfessor(msg = '') {
  modal(`<h3>Só o Professor tem a chave</h3><p class="ae-muted">Área restrita. Entre com a conta Google autorizada.</p>
<div class="ae-erro" id="aeProfErro">${esc(msg)}</div>
<button class="ae-btn ae-primary" id="aeGoogle">Entrar com Google</button>
<button class="ae-btn ae-secondary" id="aeProfCancelar">Cancelar</button>`);
  $('aeGoogle').onclick = loginProfessor;
  $('aeProfCancelar').onclick = () => fecharModal();
}

function mensagemLogin(e) {
  const c = e?.code || '';
  if (c === 'auth/popup-blocked') return 'O navegador bloqueou a janela do Google. Libere pop-ups para este site e toque de novo.';
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return 'A janela do Google foi fechada antes de concluir.';
  if (c === 'auth/unauthorized-domain') return 'Este endereço ainda não está autorizado no Firebase (Authentication › Settings › Domínios autorizados).';
  if (c === 'auth/network-request-failed') return 'Sem conexão. Confira a internet e tente de novo.';
  if (c === 'auth/operation-not-allowed') return 'O login com Google não está ativado neste projeto Firebase.';
  return e?.message || 'Não foi possível entrar com o Google.';
}

async function loginProfessor() {
  const btn = $('aeGoogle'); if (btn) { btn.disabled = true; btn.textContent = 'Conferindo…'; }
  let user;
  try {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    user = (await signInWithPopup(auth, p)).user;
  } catch (e) { return modalProfessor(mensagemLogin(e)); }
  try {
    const cfg = await getDoc(doc(db, 'config', 'mestres'));
    const lista = cfg.exists() && Array.isArray(cfg.data().emails) ? cfg.data().emails : [];
    if (!lista.includes((user.email || '').trim())) {
      await signOut(auth);
      return modalProfessor('Esta conta Google não está autorizada.');
    }
  } catch (e) { await signOut(auth).catch(() => {}); return modalProfessor('Não foi possível conferir a autorização: ' + (e?.message || e)); }
  if (!ENSAIO) await limparSalas(MF, db, user.uid);
  fecharModal();
  telaProfessor(user);
}

function telaProfessor(user, msg = '') {
  pintar(`${marca('Área restrita', 'Conduzir a aula')}
<div class="ae-section">
  <div class="ae-card"><span class="ae-eyebrow">Sessão ao vivo · ${esc(TITULO)}</span><p>Crie uma sessão para a turma. As equipes entram pelo QR Code ou pelo código, e o painel mostra cada equipe e os cadeados abertos e fechados.</p>
    <label class="ae-label" for="aeDisplay">Como você conduz</label>
    <select class="ae-select" id="aeDisplay"><option value="ambos">Celular + telão</option><option value="telao">Só telão</option><option value="celular">Só celular</option></select>
    <p class="ae-muted" id="aeDisplayAjuda" style="font-size:12.5px;margin:8px 0 0"></p></div>
  ${msg ? `<div class="ae-erro">${esc(msg)}</div>` : ''}
  <div class="ae-actions">
    <button class="ae-btn ae-gold ae-block" id="aeCriar">Criar sessão</button>
    <a class="ae-btn ae-secondary ae-block" id="aeSimular" href="simulador/?lab=${encodeURIComponent(LAB)}">Simulador (telão + turma de teste)</a>
    <button class="ae-btn ae-secondary ae-block" id="aeSemSala">Usar o laboratório sem sala</button>
    <button class="ae-btn ae-secondary ae-block" id="aeVoltar">← Voltar ao início</button>
  </div>
</div>`);
  const ajuda = { ambos: 'A sala nasce trancada. Abra o telão no projetor; quando ele conectar, você toca em “Liberar entrada”. Você comanda pelo celular.', telao: 'O telão é o seu painel: você comanda por ele e a sala já nasce aberta.', celular: 'Sem telão. Você comanda pelo celular e a sala já nasce aberta.' };
  const sel = $('aeDisplay'), ajudaEl = $('aeDisplayAjuda');
  sel.onchange = () => { ajudaEl.textContent = ajuda[sel.value]; };
  ajudaEl.textContent = ajuda[sel.value];
  $('aeCriar').onclick = () => criarSala(user);
  $('aeSemSala').onclick = () => { role = ''; fecharGate(); };
  $('aeVoltar').onclick = () => inicio();
}

async function criarSala(user) {
  const b = $('aeCriar'); if (b) { b.disabled = true; b.textContent = 'Criando…'; }
  const display = $('aeDisplay')?.value || 'ambos';
  try {
    let c = '';
    for (let i = 0; i < 5 && !c; i++) { const t = gerar(); if (!anteriores.has(t) && !(await getDoc(salaRef(t))).exists()) c = t; }
    if (!c) throw new Error('Não foi possível gerar um código livre. Tente de novo.');
    await setDoc(salaRef(c), { lab: LAB, titulo: TITULO, mestreUid: user.uid, ativa: true, criadaEm: Date.now(), caso: '', cronometro: 'livre', tempo: 45, display, aberta: display !== 'ambos', banidos: [], pausada: false });
    guardar(c);
    if (display === 'telao') { location.href = telaoUrl(c); return; }
    code = c; role = 'mestre'; tv = false;
    history.replaceState(null, '', location.pathname + (ENSAIO ? '?' + extras().toString() : ''));
    ouvirMestre(true);
  } catch (e) { telaProfessor(user, 'Não foi possível criar a sessão: ' + (e?.message || e)); }
}

/* ---------- Entrada da equipe ---------- */
function telaCodigo(prefill, msg = '') {
  pintar(`${marca('Equipe', 'Entrar na sala')}
<div class="ae-section">
  <div class="ae-card"><span class="ae-eyebrow">Sessão da aula</span>
    <p>Digite o código que o professor mostrou na sala.</p>
    <input id="aeCodigo" class="ae-code-input" maxlength="6" autocomplete="off" autocapitalize="characters" value="${esc(prefill)}">
    <div class="ae-erro" id="aeCodErro">${esc(msg)}</div>
  </div>
  <div class="ae-actions">
    <button class="ae-btn ae-gold ae-block" id="aeContinuar">Continuar</button>
    <button class="ae-btn ae-secondary ae-block" id="aeVoltar">← Voltar</button>
  </div>
</div>`);
  const inp = $('aeCodigo'); inp.focus();
  inp.onkeydown = e => { if (e.key === 'Enter') conferirCodigo(); };
  $('aeContinuar').onclick = conferirCodigo;
  $('aeVoltar').onclick = () => { history.replaceState(null, '', location.pathname); inicio(); };
}

async function sessaoAnonima() {
  /* Autenticar antes de ler: a regra de leitura exige sessão, e quem chega
     pelo QR não tem nenhuma. */
  return auth.currentUser || (await signInAnonymously(auth)).user;
}

async function conferirCodigo() {
  const c = ($('aeCodigo').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const err = $('aeCodErro');
  if (c.length !== 6) { err.textContent = 'Digite o código completo (6 caracteres).'; return; }
  err.textContent = 'Verificando…';
  try {
    const u = await sessaoAnonima();
    const snap = await localizar(c);
    if (!snap.exists() || snap.data().ativa !== true) { err.textContent = 'Não há sessão ativa com esse código.'; return; }
    const r = snap.data();
    if (r.lab !== LAB) { location.href = linkDe(c, r.lab); return; }
    if (r.mestreUid === u.uid) { code = c; role = 'mestre'; tv = false; guardar(c); return ouvirMestre(true); }
    entrada = { codigo: c, avatar: '' };
    telaDados();
  } catch (e) {
    err.textContent = e?.code === 'auth/admin-restricted-operation' ? 'A entrada anônima não está ativada no Firebase.' : 'Erro: ' + (e?.message || 'ao verificar a sala');
  }
}

/* Emojis já escolhidos pelas outras equipes (até 40 não repete; acima disso pode repetir). */
async function emojisUsados(c) {
  const [rs, es] = [await getDoc(salaRef(c)), await getDocs(collection(db, colecao(c), c, 'equipes'))];
  const ban = rs.data()?.banidos || [], eu = auth.currentUser?.uid;
  const usados = es.docs.filter(d => !ban.includes(d.id) && d.id !== eu).map(d => d.data().avatar);
  return usados.length >= UNICOS ? [] : usados;
}
async function marcarUsados() {
  try {
    const usados = await emojisUsados(entrada.codigo);
    gate().querySelectorAll('.ae-emoji button').forEach(b => {
      const t = usados.includes(b.dataset.em);
      b.classList.toggle('taken', t); b.disabled = t;
      if (t && entrada.avatar === b.dataset.em) { entrada.avatar = ''; b.classList.remove('on'); }
    });
  } catch {}
}

function telaDados(msg = '') {
  pintar(`${marca('Sala ' + entrada.codigo, 'Quem é a equipe?')}
<div class="ae-section">
  <div class="ae-card"><span class="ae-eyebrow">Identificação</span>
    <p class="ae-muted">O nome e o emoji aparecem no painel do professor.</p>
    <label class="ae-label" for="aeNome">Nome da equipe</label>
    <input id="aeNome" class="ae-input" maxlength="30" minlength="2" autocomplete="off" placeholder="Nome da equipe">
    <label class="ae-label">Escolha seu emoji</label>
    <div class="ae-emoji">${EMOJIS.map(e => `<button type="button" data-em="${e}" class="${e === entrada.avatar ? 'on' : ''}">${e}</button>`).join('')}</div>
    <div class="ae-erro" id="aeDadosErro">${esc(msg)}</div>
  </div>
  <div class="ae-actions">
    <button class="ae-btn ae-gold ae-block" id="aeComecar">Entrar e começar</button>
    <button class="ae-btn ae-secondary ae-block" id="aeVoltar">← Código</button>
  </div>
</div>`);
  gate().querySelectorAll('.ae-emoji button').forEach(b => b.onclick = () => {
    entrada.avatar = b.dataset.em;
    gate().querySelectorAll('.ae-emoji button').forEach(x => x.classList.toggle('on', x === b));
  });
  $('aeNome').focus();
  $('aeComecar').onclick = entrarEquipe;
  $('aeVoltar').onclick = () => telaCodigo(entrada.codigo);
  marcarUsados();
}

async function entrarEquipe() {
  const nome = ($('aeNome').value || '').trim().slice(0, 30), err = $('aeDadosErro');
  if (nome.length < 2) { err.textContent = 'Digite o nome da equipe (pelo menos 2 letras).'; return; }
  if (!entrada.avatar) { err.textContent = 'Escolha um emoji.'; return; }
  const b = $('aeComecar'); b.disabled = true; b.textContent = 'Entrando…';
  const volta = (m) => { b.disabled = false; b.textContent = 'Entrar e começar'; err.textContent = m; };
  try {
    let u = await sessaoAnonima();
    /* Uma conta Google que não é a dona desta sala vira anônima, para a
       equipe não gravar em nome do professor. */
    if (!u.isAnonymous) { await signOut(auth); u = (await signInAnonymously(auth)).user; }
    const c = entrada.codigo, ref = equipeRef(c, u.uid);
    const [rs, antes] = [await getDoc(salaRef(c)), await getDoc(ref)];
    const r = rs.data();
    if (!rs.exists() || r.ativa !== true) return volta('Não há sessão ativa com esse código.');
    if ((r.banidos || []).includes(u.uid)) return volta('O professor retirou você da sala. Peça a ele para liberar sua volta.');
    if (r.aberta === false && !antes.exists()) return volta('Sala fechada. Aguarde o professor liberar a entrada.');
    const usados = await emojisUsados(c);
    if (usados.includes(entrada.avatar)) { marcarUsados(); return volta('Esse emoji já foi escolhido. Escolha outro.'); }
    const perfil = { nome, avatar: entrada.avatar, vistoMs: Date.now() };
    const inicial = { ...perfil, entrouMs: Date.now(), atualizadoEmMs: Date.now(), status: 'aguardando', fase: 0, caso: '', casoTitulo: '', tentativas: 0, falhas: 0, motivo: '' };
    // Duas abas com o mesmo UID jamais reinicializam um placar já existente.
    const registrar = async tx => {
      const atual = await tx.get(ref);
      if (atual.exists()) { await tx.update(ref, perfil); return { ...atual.data(), ...perfil }; }
      await tx.set(ref, inicial);
      return inicial;
    };
    const dados = await transacaoEquipe(registrar);
    code = c; role = 'equipe'; guardar(c);
    history.replaceState(null, '', location.pathname + (ENSAIO ? '?' + extras().toString() : ''));
    iniciarEquipe(dados, true);
  } catch (e) { volta(e?.message || 'Não foi possível entrar.'); }
}

/* Recarregar a página não pode tirar ninguém da sala: a sessão do Firebase
   sobrevive, e o documento da sala diz quem é professor e quem é equipe. */
async function retomar(c) {
  const u = auth.currentUser;
  if (!u) return false;
  try {
    const snap = await localizar(c);
    if (!snap.exists() || snap.data().ativa !== true) { guardar(''); return false; }
    if (snap.data().lab !== LAB) return false;
    if (snap.data().mestreUid === u.uid) { code = c; role = 'mestre'; tv = false; ouvirMestre(true); return true; }
    const eq = await (MF.getDocFromServer || getDoc)(equipeRef(c, u.uid));
    if (!eq.exists()) return false;
    code = c; role = 'equipe'; guardar(c);
    iniciarEquipe(eq.data(), false);
    return true;
  } catch { return false; }
}

/* ---------- Manual (abre após a entrada e fica no “i”) ---------- */
function manual(aoFechar) {
  const prof = role === 'mestre' || role === 'telao';
  pintar(`${marca('Sala ' + code, prof ? 'Como conduzir' : 'Como funciona')}
<div class="ae-section">
  <div class="ae-card">
    <h2 style="font-family:var(--display);font-size:1.25rem;margin:0 0 8px;color:var(--green-dark)">${prof ? 'Você conduz a aula.' : 'Nesta atividade você vive o papel de uma equipe do Laboratório de Fisiologia.'}</h2>
    ${prof
      ? `<p>🔒 Cada equipe tem 2 cadeados. Fase certa abre; erro fecha.</p><p>👆 Toque numa equipe para ver os detalhes ou expulsar.</p><p>⏸ Pause a turma quando precisar da atenção de todo mundo.</p>`
      : `<p>🔒 Resolva o caso e abra os 2 cadeados.</p><p>❌ Errou? O cadeado fecha e você tenta de novo.</p><p>👀 O professor vê seu progresso ao vivo. Quem abre os dois primeiro?</p>`}
  </div>
  <div class="ae-actions"><button class="ae-btn ae-gold ae-block" id="aeManualOk">Entendi</button></div>
</div>`);
  $('aeManualOk').onclick = () => { fecharGate(); aoFechar?.(); };
}
function instalarInfo() {
  if ($('aeInfoBtn')) return;
  const b = document.createElement('button');
  b.id = 'aeInfoBtn'; b.type = 'button'; b.textContent = 'i'; b.setAttribute('aria-label', 'Como funciona');
  b.onclick = () => manual();
  document.body.appendChild(b);
}

/* ---------- Painel do professor e telão ---------- */
let pararSinal;
function ouvirMestre(abrirPainel) {
  pararSinal?.();
  if (!ENSAIO && !tv && role === 'mestre') {
    pararSinal = acompanhar(MF, db, colecao(code) + '/' + code, auth.currentUser.uid, 'mestreUid');
  }
  unsubRoom?.(); unsubEquipes?.(); unsubTv?.(); clearInterval(tickTv);
  if (!tv) instalarBotao();
  instalarInfo();
  if (abrirPainel) painel(); else fecharGate();
  unsubRoom = onSnapshot(salaRef(code), s => {
    room = s.exists() ? s.data() : null;
    if (room && room.ativa === false) return encerrada();
    atualizarPainel();
  });
  unsubEquipes = onSnapshot(collection(db, colecao(code), code, 'equipes'), s => {
    equipes = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.entrouMs || 0) - (b.entrouMs || 0));
    atualizarPainel();
  }, e => { const g = $('aeGrade'); if (g) g.innerHTML = `<div class="ae-vazia">Não foi possível ler as equipes: ${esc(e.message)}</div>`; });
  unsubTv = onSnapshot(doc(db, colecao(code), code, 'presenca', 'telao'), s => { telaoMs = s.exists() ? (s.data().ms || 0) : 0; atualizarPainel(); }, () => {});
  tickTv = setInterval(atualizarPainel, 10000);
}

const banidos = () => (room?.banidos || []);
const visiveis = () => equipes.filter(e => !banidos().includes(e.id));
const telaoOn = () => Date.now() - telaoMs < 45000;

/* Placar da partida: cada equipe carrega dois cadeados. Aberto é fase
   validada; fechado é o que ainda falta abrir, somando todas as equipes. */
function placar() {
  const v = visiveis();
  const total = v.length * CADEADOS;
  const abertos = v.reduce((s, e) => s + Math.min(CADEADOS, Math.max(0, e.fase || 0)), 0);
  return { total, abertos, fechados: total - abertos, concluiram: v.filter(e => e.status === 'concluiu').length };
}

function iniciarBeacon() {
  clearInterval(beatTv);
  const f = () => setDoc(doc(db, colecao(code), code, 'presenca', 'telao'), { ms: Date.now() }).catch(() => {});
  f(); beatTv = setInterval(f, 15000);
}

function painel() {
  const dono = role === 'mestre';
  const qr = window.MosaicoQR ? window.MosaicoQR.svg(linkDe(code), { nivel: 'M', margem: 2, rotulo: 'QR para entrar na sala' }) : '';
  const cabTv = tv ? `<div class="ae-tvcode"><div><span class="ae-eyebrow" style="margin:0">Entre com o código</span><div class="ae-codigo ae-codigo-tv">${esc(code)}</div></div><div class="ae-qr ae-qr-tv">${qr}</div></div>` : '';
  pintar(`${marca((tv ? 'Telão · ' : 'Sessão ativa · ') + TITULO, tv ? 'Laboratório de Fisiologia' : 'Painel do Professor')}
<div class="ae-section">
 <div class="ae-live">
  ${cabTv}
  <div class="ae-topbar">
    <div class="ae-info"><span class="ae-eyebrow" style="margin:0">Turma ao vivo · sala ${esc(code)}</span><span class="ae-count" id="aeContagem">0 equipes · conectando…</span><span class="ae-count" id="aeLinhaTelao" style="font-size:12.5px"></span></div>
    ${dono ? `<div class="ae-tb-actions">
      <button class="ae-btn ae-gold ae-sm" id="aeBtnAbrir" hidden>Liberar entrada</button>
      ${tv ? '' : '<button class="ae-btn ae-secondary ae-sm" id="aeBtnQr">Código · QR</button><button class="ae-btn ae-secondary ae-sm" id="aeBtnTv">Abrir telão</button>'}
      <button class="ae-btn ae-secondary ae-sm" id="aeBtnCfg">Configurar</button>
      <button class="ae-btn ae-secondary ae-sm" id="aeBtnCsv">Exportar CSV</button>
      <button class="ae-btn ae-secondary ae-sm" id="aeBtnPausa">⏸ Pausar</button>
      <button class="ae-btn ae-danger ae-sm" id="aeBtnEncerrar">Encerrar aula</button>
      <button class="ae-btn ae-secondary ae-sm" id="aeBtnSair">Sair sem encerrar</button>
      ${tv ? '' : '<button class="ae-btn ae-ghost ae-sm" id="aeBtnLab">Laboratório →</button>'}
    </div>` : ''}
  </div>
  <div class="ae-placar">
    <div class="ae-pl aberto"><b id="aeAbertos">0</b><span>🔓 Cadeados abertos</span></div>
    <div class="ae-pl fechado"><b id="aeFechados">0</b><span>🔒 Cadeados fechados</span></div>
    <div class="ae-pl"><b id="aeConcluiram">0</b><span>🏆 Equipes concluíram</span></div>
  </div>
  <div class="ae-barra" title="Cadeados abertos na partida"><i id="aeBarra" style="width:0%"></i></div>
  <div class="ae-grid-wrap"><div class="ae-grid" id="aeGrade"></div></div>
  <div class="ae-fora" id="aeFora" hidden></div>
 </div>
</div>`, true);
  if (tv) instalarTelaCheia();
  if (dono) {
    if ($('aeBtnQr')) $('aeBtnQr').onclick = modalQr;
    if ($('aeBtnTv')) $('aeBtnTv').onclick = () => window.open(telaoUrl(code), '_blank');
    if ($('aeBtnLab')) $('aeBtnLab').onclick = fecharGate;
    $('aeBtnCfg').onclick = modalConfig;
    $('aeBtnCsv').onclick = () => exportarCsv(visiveis());
    $('aeBtnAbrir').onclick = alternarEntrada;
    $('aeBtnPausa').onclick = alternarPausa;
    $('aeBtnEncerrar').onclick = encerrar;
    $('aeBtnSair').onclick = sairSemEncerrar;
  }
  atualizarPainel();
}

function instalarTelaCheia() {
  if ($('aeFs')) return;
  const b = document.createElement('button');
  b.id = 'aeFs'; b.type = 'button'; b.textContent = '⛶ Tela cheia';
  b.onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.(); };
  document.body.appendChild(b);
}

const ROTULO = { aguardando: 'Aguardando', andamento: 'Em andamento', falhou: 'Cadeado fechado', concluiu: 'Concluiu' };
function atualizarPainel() {
  const b = $('aeSalaBtn'); if (b && role === 'mestre') b.replaceChildren(Object.assign(document.createElement('img'), { src: '../assets/icons/locks/closed-blue.png', alt: '', width: 32, height: 32 }), document.createTextNode(' Painel · ' + code));
  const p = placar(), v = visiveis();
  const set = (id, t) => { const el = $(id); if (el) el.textContent = t; };
  set('aeContagem', `${v.length} equipe${v.length === 1 ? '' : 's'} · ${room?.pausada ? 'pausado' : 'ao vivo'}`);
  set('aeAbertos', p.abertos); set('aeFechados', p.fechados); set('aeConcluiram', p.concluiram);
  const barra = $('aeBarra'); if (barra) barra.style.width = (p.total ? Math.round(100 * p.abertos / p.total) : 0) + '%';
  /* controles do professor */
  const ambos = room?.display === 'ambos';
  const ab = $('aeBtnAbrir');
  if (ab) {
    ab.hidden = !room || (room.display !== 'ambos' && room.aberta !== false);
    ab.textContent = room?.aberta === false ? 'Liberar entrada' : 'Fechar entrada';
    ab.disabled = room?.aberta === false && ambos && !telaoOn();
    ab.className = 'ae-btn ' + (room?.aberta === false ? 'ae-gold' : 'ae-secondary') + ' ae-sm';
    if (room && room.display !== 'ambos') ab.hidden = true;
  }
  const bp = $('aeBtnPausa'); if (bp) bp.textContent = room?.pausada ? '▶ Retomar' : '⏸ Pausar';
  const lt = $('aeLinhaTelao');
  if (lt) lt.textContent = ambos ? (telaoOn() ? '📺 Telão conectado' + (room.aberta === false ? ' — pode liberar a entrada' : '') : '📺 Aguardando o telão… ' + (room.aberta === false ? 'sala trancada' : '')) : (room?.aberta === false ? '🔒 Sala fechada' : '');
  const g = $('aeGrade');
  if (!g) return;
  const agora = Date.now();
  g.innerHTML = v.length ? v.map((e, i) => {
    const st = ['andamento', 'concluiu', 'falhou'].includes(e.status) ? e.status : 'entrou';
    const fase = Math.min(CADEADOS, e.fase || 0);
    const semSinal = e.vistoMs && agora - e.vistoMs > 60000;
    const cad = '<img src="../assets/icons/locks/open-blue.png" alt="" aria-hidden="true" style="display:inline-block;width:1.7em;height:1.7em;max-width:none;object-fit:contain;vertical-align:middle;flex-shrink:0">'.repeat(fase) + '<img src="../assets/icons/locks/closed-blue.png" alt="" aria-hidden="true" style="display:inline-block;width:1.7em;height:1.7em;max-width:none;object-fit:contain;vertical-align:middle;flex-shrink:0">'.repeat(CADEADOS - fase);
    const ph = e.status === 'aguardando' || !e.status ? 'Aguardando início' : [e.casoTitulo, ROTULO[e.status]].filter(Boolean).join(' · ');
    return `<button type="button" class="ae-eq st-${st}${semSinal ? ' semsinal' : ''}" data-i="${i}"><div class="av">${esc(e.avatar || '👥')}</div><div class="nm">${esc(e.nome || 'Equipe')}</div><div class="ph">${esc(ph)}</div><div class="ph" style="font-weight:700">${semSinal ? '📴 sem sinal' : '🟢 online'}</div><div class="sc" aria-label="${fase} de ${CADEADOS} cadeados abertos">${cad}</div></button>`;
  }).join('') : '<div class="ae-vazia">Nenhuma equipe na sala ainda.<br><span style="font-size:13px;opacity:.8">Os cartões aparecem quando alguém entra com o código.</span></div>';
  g.querySelectorAll('.ae-eq').forEach(c => c.onclick = () => modalEquipe(v[+c.dataset.i]));
  /* quem foi expulso */
  const fora = $('aeFora');
  if (fora) {
    const lista = equipes.filter(e => banidos().includes(e.id));
    fora.hidden = !lista.length || role !== 'mestre';
    fora.innerHTML = lista.length ? '<b>Fora da sala:</b> ' + lista.map(e => `<span class="ae-fora-i">${esc(e.avatar || '👥')} ${esc(e.nome || 'Equipe')} <button type="button" class="ae-btn ae-secondary ae-sm" data-lib="${esc(e.id)}">Liberar volta</button></span>`).join(' ') : '';
    fora.querySelectorAll('[data-lib]').forEach(x => x.onclick = () => liberarVolta(x.dataset.lib));
  }
}

async function alternarEntrada() {
  if (role !== 'mestre' || !room) return;
  try { await updateDoc(salaRef(code), { aberta: room.aberta === false }); } catch (e) { alert('Não foi possível mudar a entrada: ' + e.message); }
}
async function alternarPausa() {
  if (role !== 'mestre' || !room) return;
  try { await updateDoc(salaRef(code), { pausada: !room.pausada }); } catch (e) { alert('Não foi possível pausar: ' + e.message); }
}
async function expulsar(e) {
  if (role !== 'mestre' || !e) return;
  if (!confirm('Expulsar ' + (e.nome || 'esta equipe') + ' da sala? Ela só volta se você tocar em “Liberar volta”.')) return;
  try { await updateDoc(salaRef(code), { banidos: [...new Set([...banidos(), e.id])] }); fecharModal(); } catch (err) { alert('Não foi possível expulsar: ' + err.message); }
}
async function liberarVolta(id) {
  if (role !== 'mestre') return;
  try { await updateDoc(salaRef(code), { banidos: banidos().filter(x => x !== id) }); } catch (err) { alert('Não foi possível liberar: ' + err.message); }
}

function modalQr() {
  const url = linkDe(code);
  const qr = window.MosaicoQR ? window.MosaicoQR.svg(url, { nivel: 'M', margem: 2, rotulo: 'QR para entrar na sala' }) : '';
  modal(`<h3>Código da sala</h3><div class="ae-codigo">${esc(code)}</div><span class="ae-status">Firebase · ao vivo</span>
<div class="ae-qr">${qr}</div>
<p class="ae-muted" style="font-size:12px;margin:0">Apontar a câmera ou digitar o código.</p>
<div class="ae-link">${esc(url)}</div><div class="ae-muted" id="aeCopiado" style="min-height:18px;font-size:12px"></div>
<button class="ae-btn ae-secondary" id="aeCopiar">Copiar link</button>
<button class="ae-btn ae-secondary" id="aeTestar">Testar link</button>
<button class="ae-btn ae-ghost" id="aeFechar">Fechar</button>`);
  $('aeCopiar').onclick = async () => { try { await navigator.clipboard.writeText(url); $('aeCopiado').textContent = 'Link copiado.'; } catch { $('aeCopiado').textContent = 'Não foi possível copiar; selecione o link acima.'; } };
  $('aeTestar').onclick = () => window.open(url, '_blank');
  $('aeFechar').onclick = () => fecharModal();
}

function modalConfig() {
  const sel = $('case-select');
  const opcoes = '<option value="">Cada equipe escolhe</option>' + (sel ? [...sel.querySelectorAll('option')].map(o => `<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('') : '');
  modal(`<h3>Configurar a partida</h3><p class="ae-muted">Vale para todas as equipes, na hora em que tocarem em Iniciar.</p>
<label class="ae-label" for="aeCfgCaso">Caso</label><select class="ae-select" id="aeCfgCaso">${opcoes}</select>
<label class="ae-label" for="aeCfgCron">Cronômetro</label><select class="ae-select" id="aeCfgCron"><option value="livre">Cada equipe escolhe</option><option value="off">Sem cronômetro</option><option value="on">Com cronômetro</option></select>
<label class="ae-label" for="aeCfgTempo">Segundos por fase</label><input class="ae-input" id="aeCfgTempo" type="number" min="10" max="300">
<div class="ae-erro" id="aeCfgErro"></div>
<button class="ae-btn ae-primary" id="aeCfgSalvar">Salvar</button>
<button class="ae-btn ae-ghost" id="aeCfgFechar">Fechar</button>`);
  $('aeCfgCaso').value = room?.caso || '';
  $('aeCfgCron').value = room?.cronometro || 'livre';
  $('aeCfgTempo').value = room?.tempo || 45;
  $('aeCfgFechar').onclick = () => fecharModal();
  $('aeCfgSalvar').onclick = async () => {
    try {
      await updateDoc(salaRef(code), { caso: $('aeCfgCaso').value, cronometro: $('aeCfgCron').value, tempo: Math.min(300, Math.max(10, parseInt($('aeCfgTempo').value, 10) || 45)) });
      fecharModal();
    } catch (e) { $('aeCfgErro').textContent = 'Não foi possível salvar: ' + e.message; }
  };
}

/* ---------- Relatório da equipe e da turma (modelo do Laboratório do Pesquisador) ---------- */
function duracao(e) {
  if (!e.inicioMs) return '—';
  const seg = Math.max(0, Math.round(((e.fimMs || Date.now()) - e.inicioMs) / 1000));
  return Math.floor(seg / 60) + ' min ' + String(seg % 60).padStart(2, '0') + ' s';
}
function linhasEquipe(e) {
  const fase = Math.min(CADEADOS, e.fase || 0);
  return [
    ['Situação', ROTULO[e.status] || 'Aguardando'],
    ['Cadeados', `${fase} aberto(s) · ${CADEADOS - fase} fechado(s)`],
    ['Caso', e.casoTitulo || '—'],
    ['Tentativas', String(e.tentativas || 0)],
    ['Vezes que o cadeado fechou', String(e.falhas || 0)],
    ['Tempo', duracao(e)],
    ...(e.motivo ? [['Último diagnóstico', e.motivo]] : [])
  ];
}
function nomeArquivo(t) { return String(t || 'equipe').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'equipe'; }
function baixar(nome, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function exportarCsv(itens) {
  const cab = ['Equipe', 'Figurinha', 'Situação', 'Caso', 'Cadeados abertos', 'Cadeados no total', 'Tentativas', 'Vezes que o cadeado fechou', 'Tempo', 'Último diagnóstico'];
  const cel = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const lin = itens.map(e => [e.nome || 'Equipe', e.avatar || '', ROTULO[e.status] || 'Aguardando', e.casoTitulo || '', Math.min(CADEADOS, e.fase || 0), CADEADOS, e.tentativas || 0, e.falhas || 0, duracao(e), e.motivo || ''].map(cel).join(';'));
  baixar('turma-' + nomeArquivo(TITULO) + '-' + code + '.csv', new Blob(['\ufeff' + [cab.map(cel).join(';'), ...lin].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
}
function quebrar(ctx, texto, larg) {
  const out = []; let atual = '';
  String(texto).split(/\s+/).forEach(p => { const t = atual ? atual + ' ' + p : p; if (ctx.measureText(t).width > larg && atual) { out.push(atual); atual = p; } else atual = t; });
  if (atual) out.push(atual); return out;
}
function imagemEquipe(e) {
  const L = 720, linhas = linhasEquipe(e), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  ctx.font = '26px Georgia, serif';
  const blocos = linhas.map(([k, v]) => [k, quebrar(ctx, v, L - 96)]);
  const alt = 250 + blocos.reduce((s, [, l]) => s + 44 + l.length * 34, 0) + 90;
  cv.width = L * 2; cv.height = alt * 2; ctx.scale(2, 2);
  ctx.fillStyle = '#fbf7ec'; ctx.fillRect(0, 0, L, alt);
  ctx.fillStyle = '#0f2e24'; ctx.fillRect(0, 0, L, 76);
  ctx.fillStyle = '#f4d58d'; ctx.font = '600 15px Arial, sans-serif'; ctx.fillText('OPERAÇÕES DE SALA · SALA ' + code, 36, 32);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 22px Georgia, serif'; ctx.fillText(quebrar(ctx, TITULO, L - 72)[0] || '', 36, 60);
  ctx.font = '64px serif'; ctx.fillText(e.avatar || '👥', 36, 160);
  ctx.fillStyle = '#0f2e24'; ctx.font = '700 34px Georgia, serif'; ctx.fillText(quebrar(ctx, e.nome || 'Equipe', L - 180)[0] || '', 128, 150);
  let y = 214;
  blocos.forEach(([k, ls]) => {
    ctx.fillStyle = '#5d6b63'; ctx.font = '700 14px Arial, sans-serif'; ctx.fillText(k.toUpperCase(), 48, y); y += 30;
    ctx.fillStyle = '#16241d'; ctx.font = '26px Georgia, serif'; ls.forEach(t => { ctx.fillText(t, 48, y); y += 34; });
    ctx.strokeStyle = 'rgba(15,46,36,.14)'; ctx.beginPath(); ctx.moveTo(48, y - 14); ctx.lineTo(L - 48, y - 14); ctx.stroke(); y += 14;
  });
  ctx.fillStyle = '#5d6b63'; ctx.font = '14px Arial, sans-serif';
  ctx.fillText('Prof. Dr. Mário César Nascimento © · ' + new Date().toLocaleDateString('pt-BR'), 48, alt - 34);
  cv.toBlob(b => { if (b) baixar('relatorio-' + nomeArquivo(e.nome) + '-' + code + '.png', b); }, 'image/png');
}
function htmlEquipe(e) {
  return `<div class="eq"><h2>${esc(e.avatar || '👥')} ${esc(e.nome || 'Equipe')}</h2><table>${linhasEquipe(e).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>`;
}
function imprimir(itens) {
  document.getElementById('aePrint')?.remove();
  const d = document.createElement('div'); d.id = 'aePrint';
  d.innerHTML = `<h1>${esc(TITULO)}</h1><small>Operações de sala · sala ${esc(code)} · ${new Date().toLocaleDateString('pt-BR')} · ${itens.length} equipe(s)</small>${itens.map(htmlEquipe).join('')}<p><small>Prof. Dr. Mário César Nascimento ©</small></p>`;
  document.body.appendChild(d); document.body.classList.add('ae-print');
  const limpa = () => { document.body.classList.remove('ae-print'); d.remove(); window.removeEventListener('afterprint', limpa); };
  window.addEventListener('afterprint', limpa); setTimeout(limpa, 60000);
  window.print();
}
function modalEquipe(e, fim = false) {
  if (!e) return;
  const dono = role === 'mestre' || fim;
  modal(`<div style="font-size:44px;line-height:1">${esc(e.avatar || '👥')}</div><h3>${esc(e.nome || 'Equipe')}</h3>
<div class="ae-det">${linhasEquipe(e).map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join('')}</div>
${dono ? '<button class="ae-btn ae-gold" id="aeEqImg">Exportar imagem</button><button class="ae-btn ae-secondary" id="aeEqPdf">Salvar em PDF</button>' : ''}
${role === 'mestre' ? '<button class="ae-btn ae-danger" id="aeEqExpulsar">Expulsar da sala</button>' : ''}
<button class="ae-btn ae-secondary" id="aeEqFechar">← Voltar à turma</button>`);
  $('aeEqFechar').onclick = () => fecharModal();
  if ($('aeEqImg')) $('aeEqImg').onclick = () => imagemEquipe(e);
  if ($('aeEqPdf')) $('aeEqPdf').onclick = () => imprimir([e]);
  if ($('aeEqExpulsar')) $('aeEqExpulsar').onclick = () => expulsar(e);
}

async function encerrar() {
  if (role !== 'mestre') return;
  if (!confirm('Encerrar a aula ' + code + '? As equipes deixam de enviar progresso.')) return;
  try { await updateDoc(salaRef(code), { ativa: false, encerradaEm: Date.now() }); }
  catch (e) { alert('Não foi possível encerrar: ' + e.message); }
}

function paraTudo() {
  pararSinal?.();
  unsubRoom?.(); unsubEquipes?.(); unsubTv?.(); unsubRoom = unsubEquipes = unsubTv = null;
  clearInterval(tickTv); clearInterval(beatTv); clearInterval(batidaId);
  $('aeSalaBtn')?.remove(); $('aeInfoBtn')?.remove(); $('aeFs')?.remove();
}
function sairSemEncerrar() {
  if (!confirm('Sair sem encerrar? A aula continua aberta. Após mais de uma hora sem atividade, será apagada no próximo acesso docente.')) return;
  const c = code;
  paraTudo(); role = ''; tv = false;
  inicio('Você saiu do painel. A aula ' + c + ' continua aberta.');
}
function mostrarBalanco(itens) {
  const concl = itens.filter(e => e.status === 'concluiu').length;
  const cartoes = itens.map((e, i) => {
    const fase = Math.min(CADEADOS, e.fase || 0);
    const st = ['andamento', 'concluiu', 'falhou'].includes(e.status) ? e.status : 'entrou';
    return `<button type="button" class="ae-eq st-${st}" data-i="${i}"><div class="av">${esc(e.avatar || '👥')}</div><div class="nm">${esc(e.nome || 'Equipe')}</div><div class="ph">${esc([e.casoTitulo, ROTULO[e.status] || 'Aguardando'].filter(Boolean).join(' · '))}</div><div class="ph" style="font-weight:700">${fase} de ${CADEADOS} cadeados · ${e.tentativas || 0} tentativa(s)</div></button>`;
  }).join('');
  pintar(`${marca('Sala ' + code, 'Aula encerrada')}<div class="ae-section"><div class="ae-live">
    <div class="ae-topbar"><div class="ae-info"><span class="ae-eyebrow" style="margin:0">Balanço da aula</span><span class="ae-count">${itens.length} equipe${itens.length === 1 ? '' : 's'} · ${concl} concluíram</span></div>
      <div class="ae-tb-actions"><button class="ae-btn ae-gold ae-sm" id="aeFimPdf">Salvar em PDF</button><button class="ae-btn ae-secondary ae-sm" id="aeFimCsv">Exportar CSV</button><button class="ae-btn ae-ghost ae-sm" id="aeInicio">← Início</button></div></div>
    <p class="ae-muted" style="font-size:13px;margin:8px 0 0">Toque numa equipe para abrir o relatório dela. Depois de sair desta tela, o balanço não fica guardado.</p>
    <div class="ae-grid-wrap"><div class="ae-grid">${cartoes || '<div class="ae-vazia">Nenhuma equipe registrada.</div>'}</div></div>
  </div></div>`, true);
  gate().querySelectorAll('.ae-eq').forEach(c => c.onclick = () => modalEquipe(itens[+c.dataset.i], true));
  $('aeFimPdf').onclick = () => imprimir(itens);
  $('aeFimCsv').onclick = () => exportarCsv(itens);
  $('aeInicio').onclick = () => inicio();
}
function encerrada() {
  const mostrar = role === 'mestre' && !tv;
  const itens = visiveis();
  paraTudo(); guardar(''); role = '';
  if (mostrar) mostrarBalanco(itens);
  else inicio('A aula ' + code + ' foi encerrada.');
}

function instalarBotao(erroEnvio = false) {
  let b = $('aeSalaBtn');
  if (!b) { b = document.createElement('button'); b.id = 'aeSalaBtn'; b.type = 'button'; document.body.appendChild(b); }
  b.classList.toggle('erro', erroEnvio);
  if (role === 'mestre') { b.replaceChildren(Object.assign(document.createElement('img'), { src: '../assets/icons/locks/closed-blue.png', alt: '', width: 32, height: 32 }), document.createTextNode(' Painel · ' + code)); b.onclick = painel; }
  else b.onclick = () => alert(erroEnvio ? 'O progresso não chegou ao professor. Confira a internet; o próximo passo tenta de novo.' : 'Sala ' + code);
  return b;
}

/* ---------- Equipe no laboratório ---------- */
let rotuloEquipe = '', chavePartida = '', nomeEquipe = '';
function iniciarEquipe(dados, primeira) {
  fecharGate();
  nomeEquipe = dados?.nome || '';
  chavePartida = `ae.partida.${LAB}.${code}.${auth.currentUser.uid}`;
  ultimoEnvio = '';
  inicioMs = dados?.inicioMs || 0;
  tentativas = dados?.tentativas || 0;
  falhas = dados?.falhas || 0;
  ultimoStatus = dados?.status || '';
  rotuloEquipe = `${dados?.avatar || '👥'} ${dados?.nome || ''} · sala ${code}`;
  instalarBotao().textContent = rotuloEquipe;
  instalarInfo();
  unsubRoom?.();
  banido = false; bloqueado = false;
  unsubRoom = onSnapshot(salaRef(code), s => {
    room = s.exists() ? s.data() : null;
    if (!room || room.ativa !== true) { encerradaEquipe(); return; }
    estadoDaSala();
    aplicarConfig();
  }, () => encerradaEquipe());
  clearInterval(batidaId); batidaId = setInterval(batida, 20000);
  observarLab();
  abrirFila(dados);
  if (!primeira && !BOT) {
    const salva = recuperarPartida(chavePartida, dados, iniciarOriginal);
    if (salva) {
      tentativas = salva.tentativas;
      ultimoStatus = salva.tentativas === dados.tentativas ? dados.status : '';
      falhas = Math.max(falhas, salva.falhas || 0);
      inicioMs = salva.inicioMs;
      if (salva.tentativas === dados.tentativas && salva.fase === dados.fase && salva.status === dados.status) {
        ultimoEnvio = JSON.stringify([estadoDaTela(), tentativas]);
      }
      enviar();
    }
    aplicarConfig();
  }
  if (primeira) manual();
  if (BOT) simularBot();
}

/* Expulsão e pausa vêm do professor pela sala; a tela da equipe só reage. */
function estadoDaSala() {
  const eu = auth.currentUser?.uid;
  banido = !!eu && (room.banidos || []).includes(eu);
  pausarRelogio(banido || room.pausada);
  salvarEstado();
  if (banido) {
    bloqueado = true;
    pintar(`${marca('Sala ' + code, 'Você saiu da sala')}<div class="ae-section"><div class="ae-card"><p><b>O professor retirou você da sala.</b></p><p class="ae-muted">Só dá para voltar quando ele liberar sua volta.</p><div class="ae-erro" id="aeTentarMsg"></div></div><button class="ae-btn ae-gold ae-block" id="aeTentar">Tentar voltar</button></div>`);
    $('aeTentar').onclick = async () => {
      const s = await getDoc(salaRef(code)).catch(() => null);
      if (s?.exists() && (s.data().banidos || []).includes(eu)) $('aeTentarMsg').textContent = 'Ainda não foi liberado. Peça ao professor para tocar em “Liberar volta”.';
      else estadoDaSala();
    };
  } else if (room.pausada) {
    bloqueado = true;
    pintar(`${marca('Sala ' + code, 'Pausado')}<div class="ae-section"><div class="ae-card" style="text-align:center"><div style="font-size:52px;line-height:1">⏸</div><p><b>O professor pausou a atividade.</b></p><p class="ae-muted">Olhe para a frente. Volta sozinho quando ele retomar.</p></div></div>`);
  } else if (bloqueado) {
    bloqueado = false;
    fecharGate();
  }
}

async function batida() {
  if (role !== 'equipe' || banido || !auth.currentUser) return;
  if (filaEquipe?.itens.length) processarFila(filaEquipe);
  try { await updateDoc(equipeRef(code, auth.currentUser.uid), { vistoMs: Date.now() }); } catch {}
}

function encerradaEquipe() {
  const ultimo = { ...estadoDaTela(), nome: nomeEquipe, tentativas, falhas };
  pararRelogio();
  pausarRelogio(false);
  clearTimeout(envioTimer);
  clearTimeout(filaEquipe?.timer);
  filaEquipe = null;
  try { sessionStorage.removeItem(chavePartida); sessionStorage.removeItem(chavePartida + '.envios'); } catch {}
  chavePartida = '';
  paraTudo(); guardar('');
  role = '';
  mostrarBalanco([ultimo]);
  $('custom-modal')?.classList.remove('active');
  for (const f of [1, 2]) $('phase-' + f + '-card')?.classList.add('hidden');
  $('global-status').textContent = 'Aguardando';
}

/* Equipe de teste do /simulador: entra sozinha e vai abrindo os cadeados. */
function simularBot() {
  const n = +BOT || 1;
  let passo = 0;
  const upd = (campos) => updateDoc(equipeRef(code, auth.currentUser.uid), { ...campos, atualizadoEmMs: Date.now(), vistoMs: Date.now() }).catch(() => {});
  setInterval(() => {
    if (role !== 'equipe' || banido || room?.pausada) return;
    passo++;
    if (passo === 1) upd({ status: 'andamento', fase: 0, caso: 'sim', casoTitulo: 'Caso simulado', tentativas: 1 });
    else if (passo === 2 + (n % 3)) upd({ status: 'andamento', fase: 1 });
    else if (passo === 4 + (n % 4)) upd({ status: n % 5 === 0 ? 'falhou' : 'concluiu', fase: n % 5 === 0 ? 1 : 2, falhas: n % 5 === 0 ? 1 : 0 });
  }, 3000);
}
function botEntrada() {
  setInterval(() => {
    const g = $('aeGate'); if (!g || g.hidden) return;
    if ($('aeManualOk')) return $('aeManualOk').click();
    if (role === 'equipe') return;
    if ($('aeNome')) {
      if (!$('aeNome').value) $('aeNome').value = 'Equipe ' + BOT;
      const livres = [...g.querySelectorAll('.ae-emoji button:not(.taken)')];
      if (!entrada.avatar && livres.length) livres[(+BOT * 3) % livres.length].click();
      if (!$('aeComecar').disabled) $('aeComecar').click();
    } else if ($('aeContinuar') && $('aeCodigo').value.length === 6) $('aeContinuar').click();
  }, 1500);
}

/* O professor fixa caso e cronômetro; a equipe vê os campos travados.
   initLabSession libera todo input da página, por isso isto roda de novo
   depois de cada Iniciar. */
function aplicarConfig() {
  if (role !== 'equipe' || !room) return;
  const caso = $('case-select'), cron = $('timer-select'), tempo = $('custom-time');
  if (caso) {
    const fixo = !!room.caso && !!caso.querySelector(`option[value="${CSS.escape(room.caso)}"]`);
    if (fixo) caso.value = room.caso;
    caso.disabled = fixo; caso.classList.toggle('ae-fixo', fixo);
  }
  if (cron) {
    const fixo = room.cronometro === 'on' || room.cronometro === 'off';
    if (fixo) cron.value = room.cronometro;
    cron.disabled = fixo; cron.classList.toggle('ae-fixo', fixo);
    if (tempo) {
      if (room.cronometro === 'on') tempo.value = room.tempo || 45;
      tempo.disabled = room.cronometro === 'on'; tempo.classList.toggle('ae-fixo', room.cronometro === 'on');
    }
    if (typeof window.toggleTimerInput === 'function') window.toggleTimerInput();
  }
}

function estadoDaTela() {
  const aberto = id => $(id)?.classList.contains('unlocked');
  const txt = ($('global-status')?.textContent || '').trim().toUpperCase();
  const status = txt.includes('FALHOU') ? 'falhou' : txt.includes('SUCESSO') ? 'concluiu' : txt.includes('ANDAMENTO') ? 'andamento' : 'aguardando';
  const sel = $('case-select'), opt = sel?.selectedOptions?.[0];
  const box = $('modal-box-content');
  const motivo = status === 'falhou' && box?.classList.contains('failure') ? ($('modal-text')?.textContent || '').replace(/^Diagn[óo]stico[^:]*:\s*/i, '').trim().slice(0, 240) : '';
  return {
    fase: aberto('lock-2') ? 2 : aberto('lock-1') ? 1 : 0,
    status,
    caso: status === 'aguardando' ? '' : (sel?.value || ''),
    casoTitulo: status === 'aguardando' ? '' : (opt?.textContent || '').split(':')[0].trim().slice(0, 60),
    motivo
  };
}

function salvarEstado() {
  if (role !== 'equipe' || BOT || !chavePartida) return;
  salvarPartida(chavePartida, { ...estadoDaTela(), tentativas, inicioMs, falhas });
}
const finalizada = e => e.status === 'concluiu' || e.status === 'falhou';
const transacaoEquipe = fn => ENSAIO
  ? fn({ get: getDoc, set: setDoc, update: updateDoc })
  : MF.runTransaction(db, fn);
let filaEquipe = null;
function salvarFila(f) {
  try { sessionStorage.setItem(f.chave, JSON.stringify(f.itens)); } catch {}
}
function abrirFila(dados) {
  clearTimeout(filaEquipe?.timer);
  const f = filaEquipe = { chave: chavePartida + '.envios', ref: equipeRef(code, auth.currentUser.uid), itens: [], ocupado: false, timer: 0 };
  if (BOT) return;
  try {
    const anteriores = JSON.parse(sessionStorage.getItem(f.chave) || '[]');
    f.itens = anteriores.filter(e => e.tentativas > tentativas ||
      (e.tentativas === tentativas && e.inicioMs === dados.inicioMs && !finalizada(dados)));
  } catch {}
  const ultimo = f.itens.at(-1);
  if (ultimo) {
    tentativas = ultimo.tentativas; inicioMs = ultimo.inicioMs; ultimoStatus = ultimo.status;
    falhas = Math.max(falhas, ultimo.falhas || 0);
    processarFila(f);
  }
}
async function processarFila(f) {
  if (!f || f.ocupado || f.desatualizada || f !== filaEquipe || banido || role !== 'equipe') return;
  f.ocupado = true;
  try {
    while (f === filaEquipe && f.itens.length && !banido) {
      const registro = f.itens[0];
      const remoto = await transacaoEquipe(async tx => {
        const atual = (await tx.get(f.ref)).data();
        if (!atual) throw new Error('Equipe não encontrada.');
        const mesmo = atual.tentativas === registro.tentativas;
        // Uma aba antiga não pode regredir a fase, refazer o fechamento de um
        // cadeado, nem sobrescrever a mesma tentativa iniciada por outra aba.
        if (atual.tentativas > registro.tentativas ||
            (mesmo && (finalizada(atual) || atual.fase > registro.fase ||
              (atual.inicioMs && atual.inicioMs !== registro.inicioMs)))) return atual;
        const gravado = { ...registro, falhas: (atual.falhas || 0) + Number(registro.status === 'falhou') };
        await tx.update(f.ref, gravado);
        return gravado;
      });
      if (f !== filaEquipe) return;
      f.itens.shift(); salvarFila(f);
      falhas = Math.max(falhas, remoto.falhas || 0);
      if (remoto.tentativas > tentativas || (remoto.tentativas === tentativas &&
          (remoto.inicioMs !== inicioMs || (finalizada(remoto) && remoto.status !== ultimoStatus)))) {
        f.desatualizada = true;
        instalarBotao(true).textContent = rotuloEquipe + ' · recarregue para retomar';
        return;
      }
    }
    if (f === filaEquipe && !f.desatualizada) instalarBotao(false).textContent = rotuloEquipe;
  } catch (err) {
    if (f !== filaEquipe) return;
    console.warn('Sala: progresso pendente', err);
    instalarBotao(true).textContent = rotuloEquipe + ' · aguardando envio';
    clearTimeout(f.timer);
    f.timer = setTimeout(() => processarFila(f), 3000);
  } finally { f.ocupado = false; }
}
function enviar() {
  clearTimeout(envioTimer);
  const f = filaEquipe;
  if (role !== 'equipe' || BOT || banido || !f || f.desatualizada || !code || !auth.currentUser) return;
  const e = estadoDaTela();
  if (!tentativas || e.status === 'aguardando') return;
  const chave = JSON.stringify([e, tentativas]);
  if (chave === ultimoEnvio || finalizada({status: ultimoStatus})) return;
  const terminal = finalizada(e);
  if (e.status === 'falhou') falhas++;
  ultimoStatus = e.status;
  salvarEstado();
  const campos = { ...e, tentativas, inicioMs, falhas, atualizadoEmMs: Date.now(), fimMs: terminal ? Date.now() : null };
  const publicar = () => {
    if (f !== filaEquipe || f.desatualizada) return;
    ultimoEnvio = chave;
    f.itens.push(campos);
    salvarFila(f);
    processarFila(f);
  };
  // Só a exibição intermediária aguarda a janela de 350 ms.
  if (terminal) publicar();
  else envioTimer = setTimeout(publicar, 350);
}

let observando = false, iniciarOriginal;
function observarLab() {
  if (observando) return;
  observando = true;
  const init = iniciarOriginal = window.initLabSession;
  document.addEventListener('input', ev => {
    if (ev.target.matches('input[type="range"]')) salvarEstado();
  });
  window.addEventListener('pagehide', salvarEstado);
  if (typeof init === 'function') {
    window.initLabSession = function (...args) {
      aplicarConfig();
      // Capturar o encerramento até se o reinício vier antes do MutationObserver.
      if (role === 'equipe' && filaEquipe?.desatualizada) {
        alert('A partida avançou em outra aba. Recarregue para retomar a versão atual.');
        return;
      }
      if (role === 'equipe' && finalizada(estadoDaTela())) enviar();
      const r = init.apply(this, args);
      if (role === 'equipe') { tentativas += 1; inicioMs = Math.max(inicioMs + 1, Date.now()); ultimoStatus = ''; aplicarConfig(); enviar(); }
      return r;
    };
  }
  const mo = new MutationObserver(() => { if (role === 'equipe') enviar(); });
  ['global-status', 'lock-1', 'lock-2', 'modal-text'].forEach(id => {
    const el = $(id); if (el) mo.observe(el, { attributes: true, childList: true, characterData: true, subtree: true });
  });
}

/* ---------- Início ---------- */
function iniciarTelao(c) {
  return (async () => {
    try {
      const u = await sessaoAnonima();
      const s = await localizar(c);
      if (!s.exists() || s.data().lab !== LAB || s.data().ativa !== true) return inicio('Não há aula ativa com o código ' + c + '.');
      code = c; tv = true;
      role = s.data().mestreUid === u.uid ? 'mestre' : 'telao';
      ouvirMestre(true);
      iniciarBeacon();
    } catch (e) { inicio('Não foi possível abrir o telão: ' + (e?.message || e)); }
  })();
}
async function boot() {
  css();
  pintar(`${marca('Fisiologia · Operações de sala', TITULO)}<div class="ae-section"><div class="ae-card"><p>Carregando a sala…</p></div></div>`);
  try { await auth.authStateReady(); } catch {}
  if (!ENSAIO && auth.currentUser?.emailVerified && !auth.currentUser.isAnonymous) {
    await limparSalas(MF, db, auth.currentUser.uid);
  }
  const tel = (PARAM.get('telao') || '').trim().toUpperCase();
  if (tel) return iniciarTelao(tel);
  const daUrl = (PARAM.get('sala') || '').trim().toUpperCase();
  const alvo = daUrl || guardado();
  if (BOT) botEntrada();
  if (alvo && await retomar(alvo)) return;
  if (daUrl) return telaCodigo(daUrl);
  inicio();
}
boot();
