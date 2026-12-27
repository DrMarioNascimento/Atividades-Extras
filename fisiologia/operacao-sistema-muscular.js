let activeCase = null;
let timeLeft = 45;
let timerEnabled = false;
let currentATP = 100;
let missionCompleted = false;

// Modelo (revisto em 27/12/2026)
// Força = soma do que cada grupo de fibras entrega, em % da força máxima do músculo:
// tipo I 20%, tipo IIa 30%, tipo IIx 50% (unidades de limiar alto entregam mais força).
// Ordem de entrada (princípio do tamanho): I, depois IIa, depois IIx. Um grupo de limiar mais alto
// só entra com o anterior em 80% ou mais, e nunca fica mais recrutado que o anterior.
// Frequência: abalos somados, g(t) = (t/τ)·e^(1−t/τ), com τ = 78 ms (I), 52 ms (IIa) e 39 ms (IIx).
// O tétano completo (índice de fusão de 95%) fica em 20, 30 e 40 Hz. Acima de 15 Hz além disso,
// a força quase não sobe e o gasto de ATP aumenta. Simplificação: três grupos no lugar de centenas
// de unidades motoras, e uma só frequência para todas.
const PESO = { t1: 0.20, t2a: 0.30, t2x: 0.50 };
const FIBRA = { t1: { nome: 'tipo I', tau: 0.078, fusao: 20 }, t2a: { nome: 'tipo IIa', tau: 0.052, fusao: 30 }, t2x: { nome: 'tipo IIx', tau: 0.039, fusao: 40 } };
const FOLGA_FREQ = 15;
let fibraMaisRapida = 't1';
const caseDatabase = {
  clinico1: { title: "Paciente A: Reabilitação de Quadríceps pós-imobilização", desc: "Paciente precisa recuperar a função com <strong>65% da força máxima</strong>. Respeite o Princípio do Tamanho de Henneman.", targetForce: 65, tolerance: 3 },
  clinico2: { title: "Paciente B: Controle de Hipertonia de Membro Superior", desc: "Contração controlada de <strong>50% da força máxima</strong>, sem chegar às fibras de limiar mais alto (tipo IIx).", targetForce: 50, tolerance: 3, semIIx: true },
  escolar1: { title: "Aluno Atleta 1: Teste de Carga Máxima (Levantamento Terra)", desc: "Força alta e sustentada, de <strong>85% da força máxima</strong>, com recrutamento progressivo.", targetForce: 85, tolerance: 3 },
  escolar2: { title: "Aluno Atleta 2: Otimização para Sprint de Velocidade", desc: "Recrutamento para contração submáxima de <strong>60% da força máxima</strong>.", targetForce: 60, tolerance: 3 },
  escolar3: { title: "Aluno C (Inclusão): Miopatia / Fadiga Precoce", desc: "Força leve e segura, de <strong>35% da força máxima</strong>, sem chegar às fibras de limiar mais alto (tipo IIx), que cansam primeiro.", targetForce: 35, tolerance: 2, semIIx: true },
  escolar4: { title: "Aluno D (Inclusão): Paralisia Cerebral Leve / Tônus", desc: "Ajuste fino de recrutamento e frequência para <strong>50% da força máxima</strong>.", targetForce: 50, tolerance: 2 }
};
function lerRecrutamento() {
  return { t1: parseInt(document.getElementById('slider-t1').value), t2a: parseInt(document.getElementById('slider-t2a').value), t2x: parseInt(document.getElementById('slider-t2x').value) };
}
function forcaDe(r) { return Math.round((r.t1 * PESO.t1 + r.t2a * PESO.t2a + r.t2x * PESO.t2x) * 10) / 10; }
// devolve o texto da regra quebrada, ou '' se a ordem de entrada está certa
function ordemQuebrada(r) {
  if (r.t2a > 0 && r.t1 < 80) return 'As fibras tipo IIa entraram com as tipo I ainda em ' + r.t1 + '%. As de limiar mais baixo entram primeiro: leve as tipo I a 80% ou mais antes de chamar as IIa.';
  if (r.t2x > 0 && r.t2a < 80) return 'As fibras tipo IIx entraram com as tipo IIa ainda em ' + r.t2a + '%. As IIx têm o limiar mais alto: só entram depois das IIa (80% ou mais).';
  if (r.t2a > r.t1) return 'Há mais fibras tipo IIa recrutadas (' + r.t2a + '%) do que tipo I (' + r.t1 + '%). Quem tem limiar mais alto nunca passa na frente.';
  if (r.t2x > r.t2a) return 'Há mais fibras tipo IIx recrutadas (' + r.t2x + '%) do que tipo IIa (' + r.t2a + '%). Quem tem limiar mais alto nunca passa na frente.';
  return '';
}
// soma de abalos na frequência f (Hz) para a fibra de constante τ; devolve a curva e o índice de fusão
function tetano(f, tau, T, dt) {
  T = T || 1.2; dt = dt || 0.004;
  const pts = [], g = t => t <= 0 ? 0 : (t / tau) * Math.exp(1 - t / tau), sat = s => Math.pow(s, 3) / (8 + Math.pow(s, 3));
  for (let t = 0; t <= T; t += dt) { let s = 0; for (let k = 0; k / f <= t; k++) s += g(t - k / f); pts.push(sat(s)); }
  // regime estável: um período inteiro, em 160 pontos
  const bruto = [];
  for (let i = 0; i <= 160; i++) { const t = T - (1 / f) * (1 - i / 160); let s = 0; for (let k = 0; k / f <= t; k++) s += g(t - k / f); bruto.push(s); }
  const mx = Math.max(...bruto);
  return { pts, fusao: Math.min(...bruto) / mx, forca: sat(mx) };
}
// menor frequência (Hz) em que a fibra chega ao tétano completo (índice de fusão de 95%)
// a fibra mais rápida recrutada é lida dos controles da fase 1 (vale também quando a partida é recuperada)
function maisRapida() { const r = lerRecrutamento(); fibraMaisRapida = r.t2x > 0 ? 't2x' : r.t2a > 0 ? 't2a' : 't1'; return FIBRA[fibraMaisRapida]; }
function freqDeFusao(F) { if (!F.f95) { let f = 2; while (f < 60 && tetano(f, F.tau).fusao < 0.95) f++; F.f95 = f; } return F.f95; }
function padraoDe(fusao) { return fusao < 0.25 ? 'Abalos isolados' : fusao < 0.75 ? 'Somação de abalos' : fusao < 0.95 ? 'Tétano incompleto' : 'Tétano completo'; }

function toggleTimerInput() {
  document.getElementById('timer-input-wrapper').style.display = (document.getElementById('timer-select').value === 'on') ? 'block' : 'none';
}
function updateATPDisplay(val) {
  currentATP = val;
  let bar = document.getElementById('atp-bar');
  let text = document.getElementById('atp-text');
  bar.style.width = val + '%';
  text.innerText = val + '% ' + (val > 50 ? '(Estável)' : val > 20 ? '(Alerta)' : '(Crítico)');
  bar.style.background = val <= 20 ? 'var(--danger)' : (val <= 50 ? 'var(--warning)' : 'var(--success)');
}
function showModal(type, icon, title, text) {
  let box = document.getElementById('modal-box-content');
  box.className = 'modal-box ' + type;
  { const target = document.getElementById('modal-icon'); if (icon === '🔒') target.innerHTML = '<img src="../assets/icons/locks/closed-white.png" alt="" aria-hidden="true" style="display:inline-block;width:1.5em;height:1.5em;max-width:none;object-fit:contain;vertical-align:middle;flex-shrink:0">'; else target.innerText = icon; }
  document.getElementById('modal-title').innerText = title;
  document.getElementById('modal-text').innerHTML = text;
  document.getElementById('custom-modal').classList.add('active');
}
function closeModal() { document.getElementById('custom-modal').classList.remove('active'); }
function initLabSession() {
  activeCase = caseDatabase[document.getElementById('case-select').value];
  timerEnabled = document.getElementById('timer-select').value === 'on';
  if (timerEnabled) timeLeft = parseInt(document.getElementById('custom-time').value) || 45;
  missionCompleted = false;
  updateATPDisplay(100);
  document.getElementById('dash-case-name').innerText = activeCase.title.split(':')[0];
  document.getElementById('global-status').innerText = 'Em Andamento';
  document.getElementById('global-status').style.color = 'var(--warning)';
  document.getElementById('phase-1-card').classList.remove('hidden');
  document.getElementById('phase-2-card').classList.add('hidden');
  for (const i of ['lock-1', 'lock-2']) { const l = document.getElementById(i); l.className = 'padlock-status locked'; l.innerText = 'Cadeado Fechado'; }
  fibraMaisRapida = 't1';
  document.getElementById('slider-freq').value = 5;
  window.prepararOperacao();
  document.getElementById('p1-objective').innerHTML = '<strong>Cenário Selecionado:</strong> ' + activeCase.title + '<br>' + activeCase.desc + '<br><em>Urgência:</em> ' + (timerEnabled ? ('Cronômetro ativo com limite de <strong>' + timeLeft + 's</strong> por fase!') : 'Modo de análise livre ativado.');
  document.getElementById('slider-t1').value = 0;
  document.getElementById('slider-t2a').value = 0;
  document.getElementById('slider-t2x').value = 0;
  updateRawInputs();
  if (timerEnabled) startTimer(1, () => { if (!missionCompleted) failMission('TEMPO ESGOTADO!'); });
  else document.getElementById('timer-box-1').classList.add('hidden');
}
function startTimer(phaseNum, onExpire) {
  window.relogioOperacao.iniciar(phaseNum, timeLeft, onExpire);
}
function failMission(reasonText) {
  window.relogioOperacao.parar();
  updateATPDisplay(0);
  document.getElementById('global-status').innerText = 'MISSÃO FALHOU';
  document.getElementById('global-status').style.color = 'var(--danger)';
  showModal('failure', '🔒', 'Cadeado Fechado: Missão Não Cumprida', '<strong>Diagnóstico Operacional:</strong><br>' + reasonText);
  window.travarOperacao();
}
function updateRawInputs() {
  const r = lerRecrutamento();
  document.getElementById('val-t1').innerText = r.t1;
  document.getElementById('val-t2a').innerText = r.t2a;
  document.getElementById('val-t2x').innerText = r.t2x;
  const f = forcaDe(r), ao = document.getElementById('forca-agora');
  if (ao && activeCase) {
    const dif = f - activeCase.targetForce, dentro = Math.abs(dif) <= activeCase.tolerance;
    ao.innerHTML = 'Força agora: <strong>' + String(f).replace('.', ',') + '%</strong> da máxima · alvo ' + activeCase.targetForce + '% ± ' + activeCase.tolerance + (dentro ? ' · <strong>na faixa</strong>' : dif < 0 ? ' · falta força' : ' · passou do alvo');
    ao.style.color = dentro ? 'var(--success)' : 'var(--warning)';
  }
  if (activeCase) drawCanvasP1(r);
}
// barra empilhada: o que cada grupo de fibras entrega, com a faixa do alvo
function drawCanvasP1(r) {
  const canvas = document.getElementById('canvas-p1');
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.clientWidth - 40;
  canvas.height = 110;
  const W = canvas.width, x0 = 8, L = W - 16, y = 34, h = 34, px = v => x0 + L * v / 100;
  ctx.clearRect(0, 0, W, canvas.height);
  ctx.fillStyle = '#1f2937'; ctx.fillRect(x0, y, L, h);
  let a = 0;
  for (const [k, cor] of [['t1', '#ef4444'], ['t2a', '#f59e0b'], ['t2x', '#3b82f6']]) { const v = r[k] * PESO[k]; ctx.fillStyle = cor; ctx.fillRect(px(a), y, L * v / 100, h); a += v; }
  const t = activeCase.targetForce, tol = activeCase.tolerance;
  ctx.fillStyle = 'rgba(34,197,94,.28)'; ctx.fillRect(px(t - tol), y - 10, L * 2 * tol / 100, h + 20);
  ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px(t), y - 12); ctx.lineTo(px(t), y + h + 12); ctx.stroke();
  ctx.fillStyle = '#e5e7eb'; ctx.font = '13px system-ui,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('alvo ' + t + '%', Math.min(W - 34, Math.max(34, px(t))), 16);
  ctx.textAlign = 'left'; ctx.fillText('0', x0, 100); ctx.textAlign = 'right'; ctx.fillText('100%', W - 8, 100);
  ctx.textAlign = 'left'; let lx = x0 + 22;
  for (const [n, cor] of [['I', '#ef4444'], ['IIa', '#f59e0b'], ['IIx', '#3b82f6']]) { ctx.fillStyle = cor; ctx.fillRect(lx, 90, 12, 12); ctx.fillStyle = '#e5e7eb'; ctx.fillText(n, lx + 16, 101); lx += 50; }
}
function validatePhase1() {
  window.relogioOperacao.parar();
  const r = lerRecrutamento(), force = forcaDe(r), quebra = ordemQuebrada(r);
  if (quebra) {
    updateATPDisplay(10);
    failMission('Princípio do Tamanho de Henneman não respeitado. ' + quebra);
  } else if (activeCase.semIIx && r.t2x > 0) {
    updateATPDisplay(20);
    failMission('Este caso pede força sem as fibras tipo IIx, e elas entraram em ' + r.t2x + '%. Chegue ao alvo só com as tipo I e IIa.');
  } else if (Math.abs(force - activeCase.targetForce) > activeCase.tolerance) {
    updateATPDisplay(25);
    failMission('A força gerada (' + String(force).replace('.', ',') + '% da máxima) ficou fora do alvo (' + activeCase.targetForce + '% ± ' + activeCase.tolerance + ').');
  } else {
    document.getElementById('lock-1').className = 'padlock-status unlocked';
    document.getElementById('lock-1').innerText = 'Cadeado Aberto';
    window.travarOperacao(1);
    document.getElementById('phase-2-card').classList.remove('hidden');
    updatePhase2Preview();
    if (timerEnabled) startTimer(2, () => { if (!missionCompleted) failMission('TEMPO ESGOTADO na Fase 2.'); });
  }
}
function updatePhase2Preview() {
  const freq = parseInt(document.getElementById('slider-freq').value), F = maisRapida(), t = tetano(freq, F.tau);
  document.getElementById('val-freq').innerText = freq;
  const o = document.getElementById('p2-objective');
  if (o) o.innerHTML = 'A fibra mais rápida que você recrutou foi a <strong>' + F.nome + '</strong>. Ajuste a frequência até o <strong>tétano completo</strong> dessa fibra. Quanto mais rápida a fibra, maior a frequência para fundir. Passar muito do ponto gasta ATP sem ganhar força.';
  const demais = freq > freqDeFusao(F) + FOLGA_FREQ;
  document.getElementById('waveform-label').innerText = padraoDe(t.fusao) + ' · fusão ' + Math.round(t.fusao * 100) + '% · força ' + Math.round(t.forca * 100) + '% do máximo da fibra' + (demais ? ' · frequência além do necessário' : '');
  drawClassicCurves(t.pts);
}
// curva de força no tempo (1,2 s), pela soma dos abalos
function drawClassicCurves(pts) {
  const canvas = document.getElementById('canvas-p2');
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.parentElement.clientWidth - 40;
  canvas.height = 150;
  const W = canvas.width, base = canvas.height - 24, amp = base - 14;
  ctx.clearRect(0, 0, W, canvas.height);
  ctx.strokeStyle = '#374151'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(0, base - amp); ctx.lineTo(W, base - amp); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#9ca3af'; ctx.font = '12px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText('força máxima da fibra', 4, base - amp - 3); ctx.fillText('0', 4, canvas.height - 6); ctx.textAlign = 'right'; ctx.fillText('1,2 s', W - 4, canvas.height - 6);
  ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 2.5; ctx.beginPath();
  pts.forEach((v, i) => { const x = i / (pts.length - 1) * W, y = base - v * amp; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.stroke();
}
function validatePhase2() {
  window.relogioOperacao.parar();
  const freq = parseInt(document.getElementById('slider-freq').value), F = maisRapida(), t = tetano(freq, F.tau);
  if (t.fusao < 0.95) {
    updateATPDisplay(15);
    failMission('Frequência insuficiente (' + freq + ' Hz): ' + padraoDe(t.fusao).toLowerCase() + ', com fusão de ' + Math.round(t.fusao * 100) + '%. A fibra ' + F.nome + ' ainda relaxa entre um estímulo e outro. Suba a frequência até o traçado ficar liso.');
  } else if (freq > freqDeFusao(F) + FOLGA_FREQ) {
    updateATPDisplay(15);
    failMission('Frequência além do necessário (' + freq + ' Hz). A fibra ' + F.nome + ' já estava em tétano completo bem antes: a força quase não sobe e o gasto de ATP aumenta, o que adianta a fadiga.');
  } else {
    missionCompleted = true;
    document.getElementById('lock-2').className = 'padlock-status unlocked';
    document.getElementById('lock-2').innerText = 'Cadeado Aberto';
    window.travarOperacao(2);
    document.getElementById('global-status').innerText = 'Sucesso Total';
    document.getElementById('global-status').style.color = 'var(--success)';
    showModal('success', '🏆', 'Parabéns! Missão Concluída com Sucesso', 'O protocolo para <strong>' + activeCase.title + '</strong> foi validado.<br><br><img src="../assets/icons/locks/open-white.png" alt="" aria-hidden="true" style="display:inline-block;width:2.1em;height:2.1em;max-width:none;object-fit:contain;vertical-align:middle;flex-shrink:0"> <strong>Cadeado Aberto e Caso Salvo!</strong>');
  }
}
