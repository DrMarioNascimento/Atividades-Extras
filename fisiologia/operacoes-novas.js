(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const lab = window.OPERACOES_NOVAS[document.body.dataset.operacao];
  const select = $('case-select');
  lab.casos.forEach((c, i) => select.add(new Option(c[0], String(i))));
  let caso, ativo = 0, intervalo = null, fim = 0;
  const stop = () => { clearInterval(intervalo); intervalo = null; };
  window.toggleTimerInput = () => { $('timer-input-wrapper').hidden = $('timer-select').value !== 'on'; };
  function relogio(fase) {
    stop();
    const box = $('timer-box-' + fase);
    box.classList.toggle('hidden', $('timer-select').value !== 'on');
    if ($('timer-select').value !== 'on') return;
    const tempo = Math.max(10, Math.min(300, Number.parseInt($('custom-time').value, 10) || 45));
    fim = Date.now() + tempo * 1000;
    const tick = () => {
      const restante = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      $('countdown-' + fase).textContent = restante;
      if (!restante) falhar('O tempo desta fase terminou. Reinicie para tentar novamente.');
    };
    tick(); intervalo = setInterval(tick, 250);
  }
  function falhar(msg) {
    stop(); if (!ativo) return;
    $('retorno-' + ativo).textContent = msg;
    $('modal-box-content').classList.add('failure');
    $('modal-text').textContent = msg;
    $('global-status').textContent = 'Falhou';
    $('opcoes-' + ativo).querySelectorAll('button').forEach(b => b.disabled = true);
    ativo = 0;
  }
  function montar(fase) {
    ativo = fase;
    const base = fase === 1 ? 2 : 7;
    $('pergunta-' + fase).textContent = caso[base];
    const opcoes = $('opcoes-' + fase); opcoes.replaceChildren();
    const ordem = [0, 1, 2];
    for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    ordem.forEach(i => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opcao'; b.textContent = caso[base + 1 + i];
      b.addEventListener('click', () => {
        if (ativo !== fase) return;
        if (i !== 0) { falhar('Essa escolha não resolve o desafio. Converse com a equipe e reinicie para tentar novamente.'); return; }
        stop(); $('retorno-' + fase).textContent = caso[base + 4];
        opcoes.querySelectorAll('button').forEach(button => button.disabled = true);
        b.classList.add('certa');
        const lock = $('lock-' + fase); lock.classList.remove('locked'); lock.classList.add('unlocked'); lock.textContent = 'Cadeado aberto';
        if (fase === 1) { $('phase-2-card').classList.remove('hidden'); montar(2); }
        else { ativo = 0; $('global-status').textContent = 'Sucesso total'; $('retorno-2').textContent += ' Missão concluída!'; }
      });
      opcoes.append(b);
    });
    relogio(fase);
  }
  window.initLabSession = () => {
    stop(); caso = lab.casos[Number(select.value)] || lab.casos[0];
    $('dash-case-name').textContent = caso[0]; $('cenario').textContent = caso[1]; $('global-status').textContent = 'Em andamento';
    $('modal-box-content').classList.remove('failure'); $('modal-text').textContent = '';
    [1,2].forEach(n => { $('retorno-' + n).textContent = ''; $('timer-box-' + n).classList.add('hidden'); const lock=$('lock-'+n); lock.classList.remove('unlocked'); lock.classList.add('locked'); lock.textContent='Cadeado fechado'; });
    $('phase-1-card').classList.remove('hidden'); $('phase-2-card').classList.add('hidden'); montar(1);
  };
})();
