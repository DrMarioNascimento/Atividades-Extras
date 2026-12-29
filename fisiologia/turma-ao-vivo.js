/* Turma ao vivo · painel de acompanhamento e relatório do professor.
   Mesmo formato do Laboratório do Pesquisador (Instrumentos de Coleta): grade com um cartão por
   participante, relatório de cada um (imagem ou PDF) e CSV ou PDF da turma.
   Uso: TurmaAoVivo.abrir({ titulo, sala, unidade, itens })
     itens: lista, ou função que devolve a lista (a tela se atualiza sozinha enquanto está aberta).
     cada item: { nome, avatar, situacao, resumo, linhas: [[rótulo, valor], ...] }
   Tudo é montado no aparelho de quem conduz. Nada é gravado nem enviado. */
(function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'turma';
  let cfg = null, relogio = 0, aberto = -1;

  function css() {
    if (document.getElementById('tavCss')) return;
    const s = document.createElement('style'); s.id = 'tavCss';
    s.textContent = `
#tav{position:fixed;inset:0;z-index:5000;background:var(--tav-fundo,#f3ede0);color:var(--tav-tinta,#16241d);overflow:auto;-webkit-overflow-scrolling:touch;font-family:var(--tav-fonte,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));box-sizing:border-box}
#tav *{box-sizing:border-box}
#tav .tav-topo{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;max-width:1180px;margin:0 auto 12px}
#tav .tav-info b{display:block;font-size:12px;letter-spacing:.09em;text-transform:uppercase;opacity:.72}
#tav .tav-info span{font-size:19px;font-weight:800}
#tav .tav-acoes{display:flex;flex-wrap:wrap;gap:8px}
#tav .tav-btn,#tavModal .tav-btn{min-height:44px;padding:10px 14px;border-radius:12px;border:1.5px solid rgba(15,46,36,.28);background:linear-gradient(180deg,#fffef9,#ece3cf);color:#0f2e24;font:inherit;font-weight:800;font-size:15px;cursor:pointer;box-shadow:inset 0 1px 0 #fff,0 3px 0 #b9ad8f,0 6px 10px rgba(0,0,0,.14)}
#tav .tav-btn:active,#tavModal .tav-btn:active{transform:translateY(2px);box-shadow:inset 0 1px 0 #fff,0 1px 0 #b9ad8f}
#tav .tav-btn.ouro,#tavModal .tav-btn.ouro{background:linear-gradient(180deg,#f7dc9a,#e0b24f);border-color:#a37a1f;box-shadow:inset 0 1px 0 #fff3cf,0 3px 0 #a37a1f,0 6px 10px rgba(0,0,0,.16)}
#tav .tav-nota{max-width:1180px;margin:0 auto 10px;font-size:13.5px;opacity:.8}
#tav .tav-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-width:1180px;margin:0 auto}
#tav .tav-cartao{min-height:128px;text-align:center;padding:12px 8px;border-radius:14px;border:1.5px solid rgba(15,46,36,.2);background:linear-gradient(180deg,#fffef9,#f1e9d6);color:inherit;font:inherit;cursor:pointer;box-shadow:inset 0 1px 0 #fff,0 4px 0 #c9bd9f,0 8px 14px rgba(0,0,0,.12)}
#tav .tav-cartao:active{transform:translateY(2px)}
#tav .tav-cartao .av{font-size:34px;line-height:1.1}
#tav .tav-cartao .nm{font-weight:800;font-size:15.5px;margin-top:4px;overflow-wrap:anywhere}
#tav .tav-cartao .st{display:inline-block;margin-top:6px;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:800;background:#0f2e24;color:#fff}
#tav .tav-cartao .rs{font-size:13px;margin-top:6px;opacity:.85}
#tav .tav-vazia{grid-column:1/-1;text-align:center;padding:32px 12px;opacity:.75}
#tavModal{position:fixed;inset:0;z-index:5100;background:rgba(15,46,36,.5);display:flex;align-items:center;justify-content:center;padding:14px}
#tavModal .tav-caixa{width:100%;max-width:400px;max-height:calc(100vh - 28px);overflow:auto;background:linear-gradient(180deg,#fffef9,#f3ede0);color:#16241d;border-radius:16px;padding:18px 16px 14px;text-align:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 18px 40px rgba(0,0,0,.35)}
#tavModal h3{margin:4px 0 2px;font-size:21px}
#tavModal .tav-det{text-align:left;margin:10px 0 4px}
#tavModal .tav-det div{padding:8px 0;border-bottom:1px solid rgba(15,46,36,.12);font-size:15px;overflow-wrap:anywhere}
#tavModal .tav-det b{display:block;font-size:12px;letter-spacing:.07em;text-transform:uppercase;opacity:.7}
#tavModal .tav-btn{width:100%;margin-top:8px}
#tavPrint{display:none}
@media print{body.tav-print>*:not(#tavPrint){display:none!important}body.tav-print #tavPrint{display:block!important;padding:18px;font-family:Georgia,serif;color:#111;background:#fff}#tavPrint h1{font-size:20px;margin:0 0 4px}#tavPrint h2{font-size:16px;margin:18px 0 4px}#tavPrint table{width:100%;border-collapse:collapse;margin-top:6px}#tavPrint td{border-bottom:1px solid #bbb;padding:6px 4px;font-size:13px;vertical-align:top}#tavPrint td:first-child{font-weight:700;width:42%}#tavPrint .it{break-inside:avoid}#tavPrint small{color:#555}}`;
    document.head.appendChild(s);
  }

  const lista = () => { try { return (typeof cfg.itens === 'function' ? cfg.itens() : cfg.itens) || []; } catch (e) { console.warn('Turma ao vivo', e); return []; } };
  const un = n => (cfg.unidade === 'equipe' ? (n === 1 ? 'equipe' : 'equipes') : (n === 1 ? 'participante' : 'participantes'));

  function baixar(nome, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function csv() {
    const itens = lista(), rot = [];
    itens.forEach(i => (i.linhas || []).forEach(([k]) => { if (!rot.includes(k)) rot.push(k); }));
    const cel = v => '"' + String(v ?? '').replace(/^[\s]*[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const cab = [cfg.unidade === 'equipe' ? 'Equipe' : 'Participante', 'Figurinha', 'Situação', ...rot];
    const lin = itens.map(i => { const m = new Map(i.linhas || []); return [i.nome, i.avatar || '', i.situacao || '', ...rot.map(k => m.get(k) ?? '')].map(cel).join(';'); });
    baixar('turma-' + slug(cfg.titulo) + '-' + slug(cfg.sala) + '.csv', new Blob(['\ufeff' + [cab.map(cel).join(';'), ...lin].join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  }
  function quebrar(ctx, texto, larg) {
    const out = []; let atual = '';
    String(texto).split(/\s+/).forEach(p => { const t = atual ? atual + ' ' + p : p; if (ctx.measureText(t).width > larg && atual) { out.push(atual); atual = p; } else atual = t; });
    if (atual) out.push(atual); return out.length ? out : [''];
  }
  function imagem(i) {
    const L = 720, cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const linhas = [['Situação', i.situacao || '—'], ...(i.linhas || [])];
    ctx.font = '26px Georgia, serif';
    const blocos = linhas.map(([k, v]) => [k, quebrar(ctx, v, L - 96)]);
    const alt = 250 + blocos.reduce((s, [, l]) => s + 44 + l.length * 34, 0) + 90;
    cv.width = L * 2; cv.height = alt * 2; ctx.scale(2, 2);
    ctx.fillStyle = '#fbf7ec'; ctx.fillRect(0, 0, L, alt);
    ctx.fillStyle = '#0f2e24'; ctx.fillRect(0, 0, L, 76);
    ctx.fillStyle = '#f4d58d'; ctx.font = '600 15px Arial, sans-serif'; ctx.fillText('ATIVIDADE DE SALA · SALA ' + String(cfg.sala || '').toUpperCase(), 36, 32);
    ctx.fillStyle = '#ffffff'; ctx.font = '700 22px Georgia, serif'; ctx.fillText(quebrar(ctx, cfg.titulo || '', L - 72)[0], 36, 60);
    ctx.font = '64px serif'; ctx.fillText(i.avatar || '👤', 36, 160);
    ctx.fillStyle = '#0f2e24'; ctx.font = '700 34px Georgia, serif'; ctx.fillText(quebrar(ctx, i.nome || '', L - 180)[0], 128, 150);
    let y = 214;
    blocos.forEach(([k, ls]) => {
      ctx.fillStyle = '#5d6b63'; ctx.font = '700 14px Arial, sans-serif'; ctx.fillText(String(k).toUpperCase(), 48, y); y += 30;
      ctx.fillStyle = '#16241d'; ctx.font = '26px Georgia, serif'; ls.forEach(t => { ctx.fillText(t, 48, y); y += 34; });
      ctx.strokeStyle = 'rgba(15,46,36,.14)'; ctx.beginPath(); ctx.moveTo(48, y - 14); ctx.lineTo(L - 48, y - 14); ctx.stroke(); y += 14;
    });
    ctx.fillStyle = '#5d6b63'; ctx.font = '14px Arial, sans-serif';
    ctx.fillText('Prof. Dr. Mário César Nascimento © · ' + new Date().toLocaleDateString('pt-BR'), 48, alt - 34);
    cv.toBlob(b => { if (b) baixar('relatorio-' + slug(i.nome) + '-' + slug(cfg.sala) + '.png', b); }, 'image/png');
  }
  function imprimir(itens) {
    document.getElementById('tavPrint')?.remove();
    const d = document.createElement('div'); d.id = 'tavPrint';
    d.innerHTML = `<h1>${esc(cfg.titulo)}</h1><small>Sala ${esc(cfg.sala)} · ${new Date().toLocaleDateString('pt-BR')} · ${itens.length} ${un(itens.length)}</small>` +
      itens.map(i => `<div class="it"><h2>${esc(i.avatar || '')} ${esc(i.nome)}</h2><table>${[['Situação', i.situacao || '—'], ...(i.linhas || [])].map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div>`).join('') +
      '<p><small>Prof. Dr. Mário César Nascimento ©</small></p>';
    document.body.appendChild(d); document.body.classList.add('tav-print');
    const limpa = () => { document.body.classList.remove('tav-print'); d.remove(); window.removeEventListener('afterprint', limpa); };
    window.addEventListener('afterprint', limpa); setTimeout(limpa, 60000);
    window.print();
  }

  function relatorio(n) {
    const i = lista()[n]; if (!i) return;
    aberto = n;
    document.getElementById('tavModal')?.remove();
    const m = document.createElement('div'); m.id = 'tavModal';
    m.innerHTML = `<div class="tav-caixa" role="dialog" aria-modal="true" aria-label="Relatório de ${esc(i.nome)}"><div style="font-size:46px;line-height:1">${esc(i.avatar || '👤')}</div><h3>${esc(i.nome)}</h3>
<div class="tav-det">${[['Situação', i.situacao || '—'], ...(i.linhas || [])].map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join('')}</div>
<button type="button" class="tav-btn ouro" data-t="img">Exportar imagem</button><button type="button" class="tav-btn" data-t="pdf">Salvar em PDF</button><button type="button" class="tav-btn" data-t="volta">← Voltar à turma</button></div>`;
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-t]')?.dataset.t;
      if (t === 'img') imagem(lista()[n] || i); else if (t === 'pdf') imprimir([lista()[n] || i]);
      else if (t === 'volta' || e.target === m) { aberto = -1; m.remove(); }
    });
    document.body.appendChild(m);
  }

  function pintar() {
    const el = document.getElementById('tav'); if (!el || !cfg) return;
    const itens = lista();
    el.querySelector('.tav-conta').textContent = `${itens.length} ${un(itens.length)}${cfg.encerrada ? ' · atividade encerrada' : ' · ao vivo'}`;
    // só redesenha quando algo mudou: redesenhar a cada 2 s fazia o toque num cartão se perder
    const html = itens.length ? itens.map((i, n) => `<button type="button" class="tav-cartao" data-n="${n}"><div class="av">${esc(i.avatar || '👤')}</div><div class="nm">${esc(i.nome)}</div>${i.situacao ? `<span class="st">${esc(i.situacao)}</span>` : ''}${i.resumo ? `<div class="rs">${esc(i.resumo)}</div>` : ''}</button>`).join('') : `<div class="tav-vazia">Ninguém na sala ainda.<br><small>Os cartões aparecem quando alguém entra com o código.</small></div>`;
    if (html !== el._tavHtml) { el._tavHtml = html; el.querySelector('.tav-grade').innerHTML = html; }
  }

  function fechar() {
    clearInterval(relogio); relogio = 0; aberto = -1;
    document.getElementById('tavModal')?.remove(); document.getElementById('tav')?.remove();
    const f = cfg?.aoFechar; cfg = null; if (typeof f === 'function') f();
  }

  function abrir(c) {
    fechar(); cfg = { unidade: 'participante', ...c }; css();
    const el = document.createElement('div'); el.id = 'tav';
    el.innerHTML = `<div class="tav-topo"><div class="tav-info"><b>Turma ao vivo · sala ${esc(cfg.sala)}</b><span>${esc(cfg.titulo)}</span><div class="tav-conta" style="font-size:14px;opacity:.8"></div></div>
<div class="tav-acoes"><button type="button" class="tav-btn ouro" data-t="pdf">Salvar em PDF</button><button type="button" class="tav-btn" data-t="csv">Exportar CSV</button><button type="button" class="tav-btn" data-t="volta">← Voltar</button></div></div>
<p class="tav-nota">Toque num cartão para abrir o relatório. Nada fica guardado depois de fechar a sala: salve o PDF ou o CSV antes.</p><div class="tav-grade"></div>`;
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-t]')?.dataset.t, n = e.target.closest('.tav-cartao')?.dataset.n;
      if (t === 'pdf') imprimir(lista()); else if (t === 'csv') csv(); else if (t === 'volta') fechar(); else if (n !== undefined) relatorio(+n);
    });
    document.body.appendChild(el); pintar();
    if (typeof cfg.itens === 'function') relogio = setInterval(pintar, 2000);
  }

  window.TurmaAoVivo = { abrir, fechar, aberta: () => !!cfg };
})();
