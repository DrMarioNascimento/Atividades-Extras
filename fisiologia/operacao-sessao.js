/* Estado de interface das 16 Operações. As permissões e o placar continuam
   sob controle da sala. A cópia da aba só recompõe os controles do jogador. */
const $ = id => document.getElementById(id);
let intervalo, faseAtual, limite, pausaEm, retomarRelogio;
export function pararRelogio() {
  clearInterval(intervalo);
  limite = 0;
}
export function pausarRelogio(pausado) {
  if (pausado && !pausaEm) pausaEm = Date.now();
  if (!pausado && pausaEm) {
    if (limite) limite += Date.now() - pausaEm;
    pausaEm = 0;
  }
}
function cronometrar(fase, segundos, aoEsgotar) {
  pararRelogio();
  faseAtual = fase;
  const agora = pausaEm || Date.now();
  limite = agora + Math.max(10, Math.min(300, segundos || 45)) * 1000;
  if (retomarRelogio?.fase === fase) {
    limite = retomarRelogio.pausaEm
      ? agora + (retomarRelogio.limite - retomarRelogio.pausaEm)
      : retomarRelogio.limite;
  }
  $('timer-box-' + fase).classList.remove('hidden');
  const mostrador = $('countdown-' + fase);
  const restante = () => Math.max(0, Math.ceil((limite - (pausaEm || Date.now())) / 1000));
  mostrador.textContent = restante();
  intervalo = setInterval(() => {
    if (pausaEm) return;
    const t = restante();
    mostrador.textContent = t;
    if (!t) { pararRelogio(); aoEsgotar(); }
  }, 200);
}

/* Os motores das páginas são scripts clássicos. O início e o novo ensaio
   sempre devolvem dois cadeados fechados e controles editáveis. */
window.relogioOperacao = { iniciar: cronometrar, parar: pararRelogio };
window.prepararOperacao = () => {
  pararRelogio();
  for (const f of [1, 2]) {
    $('timer-box-' + f).classList.add('hidden');
    const card = $('phase-' + f + '-card');
    card.style.opacity = '1';
    card.querySelectorAll('input,button').forEach(el => { el.disabled = false; });
    const lock = $('lock-' + f);
    lock.className = 'padlock-status locked';
    lock.textContent = 'Cadeado fechado';
  }
};
window.travarOperacao = fase => {
  const container = fase ? $('phase-' + fase + '-card') : document;
  container.querySelectorAll(fase ? 'input,button' : '.card input,.card button').forEach(el => { el.disabled = true; });
};

const sliders = () => [...document.querySelectorAll('input[type="range"]')];
export function salvarPartida(chave, estado) {
  if (!chave || estado.status === 'aguardando') return;
  const dados = {
    ...estado,
    timer: $('timer-select').value,
    tempo: $('custom-time').value,
    relogio: limite ? { fase: faseAtual, limite, pausaEm } : null,
    opcoes: [1, 2].map(f => $('opcoes-' + f)?.querySelector('.certa')?.textContent),
    controles: Object.fromEntries(sliders().map(el => [el.id, el.value]))
  };
  try { sessionStorage.setItem(chave, JSON.stringify(dados)); } catch {}
}
export function recuperarPartida(chave, remoto, iniciar) {
  let dados;
  try { dados = JSON.parse(sessionStorage.getItem(chave)); } catch { return false; }
  if (!dados || !['andamento', 'concluiu'].includes(dados.status) ||
      dados.tentativas < remoto.tentativas ||
      (dados.tentativas === remoto.tentativas && (
        dados.fase < remoto.fase || remoto.status === 'falhou' ||
        (remoto.status === 'concluiu' && dados.status !== 'concluiu') ||
        (remoto.inicioMs && dados.inicioMs !== remoto.inicioMs)))) return false;
  if (![...$('case-select').options].some(o => o.value === dados.caso)) return false;
  $('case-select').value = dados.caso;
  $('timer-select').value = dados.timer;
  $('custom-time').value = dados.tempo;
  retomarRelogio = dados.relogio;
  try {
    iniciar();
    for (const el of sliders()) {
      if (!(el.id in dados.controles)) continue;
      el.value = dados.controles[el.id];
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    // Só reproduzir fases já confirmadas. A fase aberta permanece como rascunho.
    for (let f = 1; f <= dados.fase; f++) {
      if ($('opcoes-' + f)) [...$('opcoes-' + f).querySelectorAll('button')].find(b => b.textContent === dados.opcoes[f - 1])?.click();
      else window['validatePhase' + f]();
    }
    return dados;
  } finally { retomarRelogio = null; }
}
