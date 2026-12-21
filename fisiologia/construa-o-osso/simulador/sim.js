// Simulador de aula do OSTEON: telão em cima, painel do professor ao lado e a turma embaixo.
// Tudo roda neste navegador (armazenamento local); não usa Firebase nem a sala real.
const $ = (id) => document.getElementById(id);
const G = '../index.html';
let code = '', auto = true, timer = null;
const phones = $('phones'), nota = $('nota');

function prof() { try { return $('prof').contentDocument; } catch { return null; } }
function buildPhones() {
  phones.innerHTML = '';
  if (!code) return;
  const n = +$('n').value;
  for (let i = 1; i <= n; i++) {
    const d = document.createElement('div');
    d.className = 'ph';
    d.innerHTML = `<div><b>Aluno ${i}</b><span>virtual</span></div><iframe title="Aluno ${i}" src="${G}?sala=${code}&ensaio=1&sim&u=b${i}&bot=${i}"></iframe>`;
    phones.appendChild(d);
  }
}
function startRoom(c) {
  code = c;
  $('telao').src = `${G}?telao=${c}&ensaio=1&sim&u=tv`;
  nota.textContent = `Sala ${c} criada. Os alunos virtuais entram sozinhos assim que a entrada estiver liberada.`;
  buildPhones();
}
function watch() {
  const d = prof();
  if (!d) return;
  // entra como professor (ensaio local) e ajusta o número previsto
  const login = d.getElementById('loginProfessor');
  if (login && !login.disabled) login.click();
  const exp = d.getElementById('expected');
  if (exp && !exp.dataset.simSet) { exp.value = $('n').value; exp.dataset.simSet = '1'; exp.dispatchEvent(new Event('input')); }
  const c = d.querySelector('.roomcode')?.textContent?.trim();
  if (c && /^OT[A-Z0-9]{3}$/.test(c) && c !== code) startRoom(c);
  if (auto) {
    const lib = [...d.querySelectorAll('[data-do="toggleOpen"]')].find((b) => /Liberar entrada/.test(b.textContent));
    if (lib && /Telão conectado/.test(d.body.textContent)) lib.click();
  }
}
timer = setInterval(watch, 800);
$('n').oninput = () => { $('nv').textContent = $('n').value; };
$('n').onchange = () => buildPhones();
$('auto').onclick = () => { auto = !auto; $('auto').classList.toggle('on', auto); $('auto').textContent = 'Piloto automático: ' + (auto ? 'ligado' : 'desligado'); };
$('reset').onclick = () => { code = ''; phones.innerHTML = ''; $('telao').src = 'about:blank'; $('prof').src = `${G}?ensaio=1&sim&u=prof`; nota.textContent = 'Crie a sala no painel do professor.'; };
$('fs').onclick = () => {
  const tv = $('tv');
  if (document.fullscreenElement) document.exitFullscreen();
  else tv.requestFullscreen?.();
};
