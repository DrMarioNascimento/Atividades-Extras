// Simulador de aula das Operações: telão em cima, painel do professor ao lado e a turma embaixo.
// Roda no armazenamento local do navegador (sala-local.js); não usa Firebase nem a sala real.
const $ = (id) => document.getElementById(id);
const LABS = [
  ['Operacao-Alveolo-Seguro-Lab', 'Alvéolo Seguro'], ['Operacao-Circuito-Fechado-Lab', 'Circuito Fechado'], ['Operacao-Fick-em-Campo-Lab', 'Fick em Campo'],
  ['Operacao-Matriz-Ossea-Lab', 'Matriz Óssea'], ['Operacao-digestao-Lab', 'Digestão'], ['Operacao-eixos-Lab', 'Eixos'], ['Operacao-linfa-Lab', 'Linfa'],
  ['Operacao-pele-Lab', 'Pele'], ['Operacao-repro-Lab', 'Reprodução'], ['Operacao-rim-Lab', 'Rim'], ['Operacao-snc-Lab', 'SNC'], ['Operacao-snp-Lab', 'SNP'],
  ['Operacao-temperatura-Lab', 'Temperatura'], ['Operacao-Fisiologia-Celular-Fase-1', 'Fisiologia Celular 1'], ['Operacao-Fisiologia-Celular-Fase-2', 'Fisiologia Celular 2'], ['Operacao-Sistema-Muscular', 'Sistema Muscular']
];
const q = new URLSearchParams(location.search);
let lab = q.get('lab') && LABS.some(l => l[0] === q.get('lab')) ? q.get('lab') : LABS[0][0];
let code = '', auto = true;
const phones = $('phones'), nota = $('nota');
$('lab').innerHTML = LABS.map(l => `<option value="${l[0]}">${l[1]}</option>`).join('');
$('lab').value = lab;
const url = (extra) => `../${lab}.html?ensaio=1&sim&${extra}`;

function prof() { try { return $('prof').contentDocument; } catch { return null; } }
function buildPhones() {
  phones.innerHTML = '';
  if (!code) return;
  const n = +$('n').value;
  for (let i = 1; i <= n; i++) {
    const d = document.createElement('div');
    d.className = 'ph';
    d.innerHTML = `<div><b>Equipe ${i}</b><span>virtual</span></div><iframe title="Equipe ${i}" src="${url(`sala=${code}&u=b${i}&bot=${i}`)}"></iframe>`;
    phones.appendChild(d);
  }
}
function startRoom(c) {
  code = c;
  $('telao').src = url(`telao=${c}&u=tv`);
  nota.textContent = `Sala ${c} criada. As equipes entram sozinhas assim que a entrada estiver liberada.`;
  buildPhones();
}
function watch() {
  const d = prof();
  if (!d) return;
  const g = d.getElementById('aeGate');
  if (!code && g && !g.hidden) {
    if (d.getElementById('aeCriar')) { const m = d.getElementById('aeDisplay'); if (m && m.value !== $('modo').value) { m.value = $('modo').value; m.dispatchEvent(new Event('change')); } d.getElementById('aeCriar').click(); }
    else if (d.getElementById('aeGoogle')) d.getElementById('aeGoogle').click();
    else if (d.getElementById('aeProf')) d.getElementById('aeProf').click();
    else if (d.getElementById('aeManualOk')) d.getElementById('aeManualOk').click();
  }
  const c = d.querySelector('#aeGate .ae-topbar .ae-eyebrow')?.textContent?.match(/sala ([A-Z0-9]{6})/)?.[1];
  if (c && c !== code) startRoom(c);
  if (auto && code) {
    const lib = d.getElementById('aeBtnAbrir');
    if (lib && !lib.hidden && !lib.disabled && /Liberar entrada/.test(lib.textContent)) lib.click();
  }
}
setInterval(watch, 700);
function reset() {
  try { localStorage.removeItem('ae-local-db'); Object.keys(sessionStorage).filter(k => k.startsWith('ae-local-user-')).forEach(k => sessionStorage.removeItem(k)); } catch {}
  code = ''; phones.innerHTML = ''; $('telao').src = 'about:blank';
  $('prof').src = url('u=prof');
  nota.textContent = 'Crie a sala no painel do professor.';
}
$('n').oninput = () => { $('nv').textContent = $('n').value; };
$('n').onchange = () => buildPhones();
$('lab').onchange = () => { lab = $('lab').value; reset(); };
$('modo').onchange = () => reset();
$('auto').onclick = () => { auto = !auto; $('auto').classList.toggle('on', auto); $('auto').textContent = 'Piloto automático: ' + (auto ? 'ligado' : 'desligado'); };
$('reset').onclick = reset;
$('fs').onclick = () => { const tv = $('tv'); if (document.fullscreenElement) document.exitFullscreen(); else tv.requestFullscreen?.(); };
reset();
