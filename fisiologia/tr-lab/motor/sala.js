'use strict';

// Adaptador do TR Lab para o iframe da Sala de Aula. Nenhum relógio da sala
// participa do cálculo do TR. Os estímulos e respostas continuam no app.js.
const classroom = (() => {
  const host = window.parent;
  const origin = location.origin;
  const embedded = host !== window && origin !== 'null';
  const send = (tr, data = {}) => {
    if (embedded) host.postMessage({tr, ...data}, origin);
  };
  const view = {
    mode: 'idle', block: null, index: 0, count: 0,
    ready: false, running: false, held: false, pausedByTeacher: false,
    train, configure, prepared, progress, result, paused, resumeLocal, print: printReport,
    semVibracao: () => semVibracao(),
    close: () => send('close')
  };
  function handoff(title, message) {
    $('handoffTitle').textContent = title;
    $('handoffText').textContent = message;
    screenTo('handoff');
  }
  function fail(message) {
    handoff('Confira a preparação', message);
    send('error', {message});
  }

  // Recriar os blocos a partir dos controles conhecidos em vez de incorporar
  // diretamente títulos, regras ou valores de interface recebidos da sala.
  function protocolFrom(raw) {
    if (!raw || !['TRS','TRD','TRE','CPT'].includes(raw.type))
      throw Error('Escolha uma tarefa disponível no TR Lab.');
    const cpt = raw.type === 'CPT';
    const mods = cpt ? ['v'] : raw.mods;
    if (!Array.isArray(mods) || !mods.length || new Set(mods).size !== mods.length ||
        !mods.every(m => ['v','a','t'].includes(m))) throw Error('Selecione ao menos uma modalidade.');
    const c = {
      type:raw.type, mods, presentation:cpt ? 'isolada' : raw.presentation,
      protocol:cpt ? 'fixed' : raw.protocol,
      focus:mods.includes(raw.focus) ? raw.focus : mods[0], choices:raw.choices,
      visual:raw.visual, colorSize:raw.colorSize, visualStyle:'static-relief-v1',
      input:raw.input, fixed:raw.fixed, tolerance:raw.tolerance, limit:raw.limit,
      cptTrials:raw.cptTrials, version:VERSION
    };
    const options = {
      presentation:['isolada','combinada','alternada'],
      protocol:['fixed','adaptive','duration'], choices:[2,3,4], visual:['shape','color'],
      colorSize:['field','central'], input:['pointer','keyboard'], fixed:[10,20,30,40,60,80],
      tolerance:[20,30,40], limit:[120,240,480,720], cptTrials:[60,120,180]
    };
    if (Object.keys(options).some(k => !options[k].includes(c[k])))
      throw Error('Protocolo incompatível com esta versão do TR Lab. Confira as opções da sala.');
    if (c.presentation !== 'isolada' && c.mods.length < 2)
      throw Error('Selecione pelo menos duas modalidades para combinar ou alternar.');
    if (c.type === 'TRE' && c.mods.includes('t') && c.presentation !== 'alternada' && c.choices !== 2)
      throw Error('A escolha por vibração usa duas respostas.');
    return c;
  }

  function configure(raw) {
    if (view.mode !== 'teacher' || screen !== 'home') return;
    try {
      const c = protocolFrom(raw);
      $('configError').textContent = '';
      send('config', {config:{...c, blocks:E.makeBlocks(c)}});
    } catch (e) {
      $('configError').textContent = e.message;
    }
  }

  // sem vibração: o navegador não oferece (iPhone) ou a pessoa testou e o aparelho não vibrou
  let ultimo = null;
  const vibra = () => { try { if (sessionStorage.getItem('tr.semvib')) return false; } catch {} return vibrationAvailable(); };
  function semVibracao() {
    if (view.mode !== 'student' || screen !== 'prep' || !ultimo) return;
    try { sessionStorage.setItem('tr.semvib', '1'); } catch {}
    view.mode = 'idle';
    prepare(ultimo);
  }
  function prepare(data) {
    const index = data.block;
    if (view.mode === 'student') return; // uma atualização repetida não reinicia uma tentativa
    ultimo = data;
    const c = protocolFrom(data.config);
    const blocks = E.makeBlocks(c);
    if (!Number.isInteger(index) || !blocks[index]) throw Error('Bloco indisponível. Confira a sala com o professor.');
    let block = blocks[index];
    // Aparelho sem vibração (todo iPhone, por exemplo): o aluno não fica barrado.
    // Bloco só vibrotátil: fica de fora desse bloco. Bloco com outras modalidades: faz sem a vibração.
    if (block.mods.includes('t') && !vibra()) {
      const resto = block.mods.filter(m => m !== 't');
      if (!resto.length) {
        handoff('Este bloco fica sem você', 'Seu aparelho não vibra. Aguarde o próximo bloco.');
        send('skip', {message:'Este bloco usa só vibração e o seu aparelho não vibra (é o caso do iPhone). Você fica de fora deste bloco e volta no próximo.'});
        return;
      }
      const c2 = {...c, mods:resto, presentation:resto.length < 2 ? 'isolada' : c.presentation,
                  focus:resto.includes(c.focus) ? c.focus : resto[0]};
      const b2 = E.makeBlocks(c2)[0];
      block = {...b2, id:block.id, title:b2.title + ' · sem vibração neste aparelho', semVibracao:true};
      Object.assign(c, {presentation:c2.presentation, focus:c2.focus});
    }
    if (block.mods.includes('a') && !(window.AudioContext || window.webkitAudioContext))
      throw Error('Áudio indisponível neste navegador. Avise o professor antes de prosseguir.');

    Object.assign(view, {mode:'student', block, index, count:blocks.length, ready:false,
                         running:false, held:false, pausedByTeacher:false});
    config = {
      ...c, mods:block.mods, participant:String(data.participant ?? '').slice(0,48),
      device:{userAgent:navigator.userAgent, screen:[window.screen.width,window.screen.height],
              dpr:devicePixelRatio, platform:navigator.platform,
              timezone:Intl.DateTimeFormat().resolvedOptions().timeZone}
    };
    stage = 'train';
    session = null;
    touchOK = soundOK = false;
    $('train').disabled = false;
    $('prep').querySelector('.eyebrow').textContent = 'Bloco '+(index+1)+' de '+blocks.length;
    renderPrep();
    if (block.semVibracao) $('preflight').insertAdjacentHTML('afterbegin', '<div class="hint" id="semVibAviso">Seu aparelho não vibra. Você faz este bloco sem a vibração, com os outros estímulos.</div>');
    screenTo('prep');
  }

  function withdraw() {
    if (view.mode !== 'student' || view.running || !['prep','intro'].includes(screen)) return;
    view.mode = 'idle';
    view.ready = false;
    cancel();
    if (focoAtivo) void sairTelaCheia();
    handoff('TR Lab · Sala de Aula', 'Voltando à sala…');
    send('withdraw');
  }
  on('withdrawPrep', withdraw);
  on('withdrawIntro', withdraw);

  async function train() {
    if (view.mode !== 'student' || screen !== 'intro' || view.ready || $('train').disabled) return;
    $('train').disabled = true;
    try {
      if (view.block.mods.includes('a')) await initAudio();
      if (view.mode === 'student' && screen === 'intro') startStage('train');
    } catch (e) {
      $('train').disabled = false;
      $('introHint').textContent = 'Teste de áudio indisponível. Verifique o volume e tente novamente.';
    }
  }
  function prepared() {
    view.ready = true;
    send('prepared');
  }

  // Aceitar a autorização apenas depois do treino. Se a guia estiver escondida
  // ou o áudio estiver suspenso, exigir uma retomada local antes do estímulo.
  function go() {
    if (view.mode !== 'student' || !view.ready || view.running || view.held || screen !== 'intro') return;
    view.running = true;
    view.ready = false;
    startStage('eval');
    if (document.hidden || (view.block.mods.includes('a') && ctx?.state !== 'running'))
      pauseTest('A coleta foi liberada. Retome quando estiver preparado.');
  }

  function progress() {
    const b = view.block;
    const timed = config.protocol === 'duration';
    let total;
    if (b.type === 'CPT') total = config.cptTrials;
    else if (timed) total = config.limit;
    else total = (config.protocol === 'adaptive' ? 80 : config.fixed) * E.cycle(b, () => 0.5).length;
    const done = timed ? Math.min(total, Math.floor(elapsed()/1000)) : bcur().records.length;
    send('progress', {done, total});
  }

  function paused() {
    $('resume').disabled = view.held;
    $('resume').textContent = view.held ? 'Aguarde a liberação' : 'Retomar';
    toggle('stop', stage === 'eval');
    if (view.running) send('paused');
  }

  function hold() {
    if (!view.running || view.held) return;
    view.held = true;
    view.pausedByTeacher = screen === 'test';
    if (view.pausedByTeacher) pauseTest('O professor pausou a coleta.');
    else if (screen === 'paused') {
      $('resume').disabled = true;
      $('resume').textContent = 'Aguarde a liberação';
    }
  }
  function release() {
    if (!view.running || !view.held) return;
    view.held = false;
    $('resume').disabled = false;
    $('resume').textContent = 'Retomar';
    const remote = view.pausedByTeacher;
    view.pausedByTeacher = false;
    if (!remote) return; // o professor não desfaz uma pausa local do aluno
    if (document.hidden || (config.mods.includes('a') && ctx?.state !== 'running')) {
      $('pauseReason').textContent = 'O professor liberou a coleta. Retome quando estiver preparado.';
      return;
    }
    void resumeLocal();
  }
  async function resumeLocal() {
    if (screen !== 'paused' || view.held || $('resume').disabled || document.hidden) return;
    $('resume').disabled = true;
    try {
      if (config.mods.includes('a')) await initAudio();
      if (screen !== 'paused' || view.held || document.hidden) return;
      pausedTotal += now()-pausedAt;
      pausedAt = 0;
      phase = 'idle';
      screenTo('test');
      measureDisplay();
      after(650, next);
      if (view.running) send('resumed');
    } catch (e) {
      $('pauseReason').textContent = 'Não foi possível retomar o áudio. Confira a saída de som.';
    } finally {
      $('resume').disabled = view.held;
    }
  }

  function result(completed) {
    if (!view.running) return;
    view.mode = 'done';
    view.running = false;
    handoff(completed.status === 'concluida' ? 'Bloco concluído' : 'Bloco interrompido',
            'Aguarde a confirmação da sala. Mantenha esta tela aberta.');
    send('result', {session:completed});
  }

  function report(s) {
    if (!s?.config || !s.blocks?.length) throw Error('Não há blocos para apresentar.');
    view.mode = 'report';
    showReport(s);
  }

  // Imprimir as abas e subabas de cada bloco, mesmo se a tela mostrar apenas um.
  function printReport() {
    if (screen !== 'report') return;
    const previous = $('reportBlock').value;
    const out = document.createElement('article');
    out.id = 'printReport';
    for (const block of activeReport.blocks) {
      $('reportBlock').value = block.id;
      renderReport();
      const section = document.createElement('section');
      const title = document.createElement('h1');
      title.textContent = 'TR Lab · '+block.title;
      section.append(title, $('report').querySelector('.reportbody').cloneNode(true));
      section.querySelectorAll('#tab-stats,#tab-data').forEach(el => {
        const context = document.createElement('p');
        context.className = 'print-context';
        context.textContent = [activeReport.config.participant,block.title,
          new Date(activeReport.createdAt).toLocaleString('pt-BR')].filter(Boolean).join(' · ');
        el.prepend(context);
      });
      section.querySelectorAll('[id^="tab-"]').forEach(el => el.removeAttribute('id'));
      out.append(section);
    }
    $('reportBlock').value = previous;
    renderReport();
    const credit = document.querySelector('.footer').cloneNode(true);
    credit.className = 'print-credit';
    out.append(credit);
    $('printReport')?.remove();
    document.querySelector('.shell').append(out);
    document.body.classList.add('printing');
    window.print();
  }
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing');
    $('printReport')?.remove();
  });

  function fromHost(event) {
    if (!embedded || event.origin !== origin || event.source !== host || !event.data) return;
    const msg = event.data;
    try {
      switch (msg.tr) {
        case 'configure':
          if (view.mode === 'student') return;
          view.mode = 'teacher';
          screenTo('home');
          break;
        case 'prepare': prepare(msg); break;
        case 'go': go(); break;
        case 'pause': hold(); break;
        case 'resume': release(); break;
        case 'report': if (view.mode !== 'student') report(msg.session); break;
      }
    } catch (e) { fail(e.message); }
  }
  window.addEventListener('message', fromHost);
  if (embedded) send('ready');
  else handoff('TR Lab · Sala de Aula', 'Entre pelo link ou QR Code da sala fornecido pelo professor.');
  return view;
})();
