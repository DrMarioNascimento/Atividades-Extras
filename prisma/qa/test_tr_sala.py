"""TR Lab da sala, percurso inteiro com sala sintética (sem Firebase e sem conta Google).
Professor no celular, telão e três alunos em abas do mesmo navegador de teste. A rede é trocada
por prisma/qa/tr_rede_sintetica.js. Mede, em cada tela: rolagem lateral, letra abaixo de 12 px
e controle abaixo de 44 px. Uso: CHROME=/caminho/do/chrome python test_tr_sala.py
Não confere login docente, regras do Firestore, QR lido por câmera, som, vibração nem latência real."""
import os,sys,time,json
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
RAIZ=Path(__file__).resolve().parents[2];CHROME=os.getenv('CHROME');BASE='https://tr.local'
MEDE="""()=>{const o={peq:{},baixo:[],larg:true};const ver=(d,w,lim)=>{if(d.documentElement.scrollWidth>lim+1)o.larg=false;for(const e of d.querySelectorAll('body *')){if(!e.offsetParent||e.closest('svg')||e.closest('[inert]')||e.closest('[hidden]'))continue;const cs=w.getComputedStyle(e);if(cs.visibility==='hidden')continue;if(!e.children.length&&e.textContent.trim()){const s=parseFloat(cs.fontSize);if(s<11.95){const k=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&e.className.baseVal===undefined&&e.className?'.'+String(e.className).split(' ')[0]:'')+' '+s.toFixed(1)+'px';o.peq[k]=(o.peq[k]||0)+1}}let r=null;if(['BUTTON','SELECT','A','SUMMARY'].includes(e.tagName)||(e.tagName==='INPUT'&&!['checkbox','radio'].includes(e.type)))r=e.getBoundingClientRect();else if(e.tagName==='INPUT'){const l=e.closest('label');r=(l||e).getBoundingClientRect()}if(r&&r.width>0&&(r.height<43.5||r.width<43.5))o.baixo.push((e.id||e.textContent.trim().slice(0,18)||e.type)+' '+Math.round(r.width)+'x'+Math.round(r.height))}};ver(document,window,innerWidth);const f=document.querySelector('#stage iframe');if(f&&f.contentDocument&&f.contentDocument.body)ver(f.contentDocument,f.contentWindow,f.clientWidth);return o}"""
ACHADOS=[];VISTAS=[]
def serve(route):
    p=urlparse(route.request.url).path
    if p.endswith('/'):p+='index.html'
    if p=='/fisiologia/tr-lab/network.js':return route.fulfill(path=str(RAIZ/'prisma/qa/tr_rede_sintetica.js'),content_type='text/javascript')
    f=RAIZ/p.lstrip('/')
    if urlparse(route.request.url).netloc=='tr.local' and f.is_file():return route.fulfill(path=str(f))
    route.abort()
def mede(page,nome):
    page.wait_for_timeout(350);m=page.evaluate(MEDE);vp=page.viewport_size;rot=f"{nome} ({vp['width']}×{vp['height']})";VISTAS.append(rot)
    if not m['larg']:ACHADOS.append(rot+': rolagem lateral')
    for k,n in m['peq'].items():ACHADOS.append(f'{rot}: letra pequena {k} ×{n}')
    for b in sorted(set(m['baixo'])):ACHADOS.append(f'{rot}: controle baixo {b}')
def quadro(page):
    for _ in range(60):
        fs=[f for f in page.frames if '/motor/' in f.url]
        if fs:
            try:
                fs[-1].wait_for_function('typeof screen==="string"',timeout=3000);return fs[-1]
            except Exception:pass
        page.wait_for_timeout(100)
    raise AssertionError('motor não abriu')
EST='({screen,phase,expected:current?.trial?.expected,recorded:current?.recorded,rt:t0===null?null:performance.now()-t0})'
def responde(pages,alvo,limite=150):
    fim=time.time()+limite
    while time.time()<fim:
        falta=0
        for pg in pages:
            fs=[f for f in pg.frames if '/motor/' in f.url]
            if not fs:continue
            try:st=fs[-1].evaluate(EST)
            except Exception:continue
            if st['screen']==alvo:continue
            falta+=1
            if st['screen']=='test' and st['phase']=='active' and not st['recorded'] and st['expected'] is not None and st['rt'] is not None and st['rt']>=240:
                fs[-1].evaluate('k=>response(k,performance.now())',st['expected'])
        if not falta:return
        pages[0].wait_for_timeout(60)
    raise AssertionError('tempo esgotado esperando '+alvo)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
    ctx=br.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);ctx.route('**/*',serve);erros=[]
    def nova(w,h):
        pg=ctx.new_page();pg.set_viewport_size({'width':w,'height':h});pg.on('pageerror',lambda e:erros.append(str(e)[:160]));pg.set_default_timeout(8000);return pg
    # professor no celular
    T=nova(390,844);AVISOS=[];T.on('dialog',lambda d:(AVISOS.append(d.message),d.accept()));T.goto(BASE+'/fisiologia/tr-lab/?professor=1');T.locator('#configure').wait_for();mede(T,'professor · sessões da turma')
    T.locator('#configure').click();f=quadro(T);mede(T,'professor · configurar sessão')
    f.locator('[data-type=TRS]').click();f.locator('[data-protocol=fixed]').click()
    for v in('a','t'):
        if f.locator(f'input[value={v}]').count() and not f.locator(f'input[value={v}]').is_disabled():f.locator(f'input[value={v}]').set_checked(False)
    f.locator('#fixed').select_option('10');mede(T,'professor · configurar sessão (TRS fixo)');f.locator('#prepare').click()
    T.locator('#host').wait_for();T.wait_for_timeout(600);code=T.evaluate('Object.keys(localStorage).find(k=>k.startsWith("tr-fake:")).slice(8)');print('sala sintética',code)
    if T.locator('#qr').evaluate('e=>e.open'):mede(T,'professor · código e QR');T.locator('#dismiss').click()
    mede(T,'professor · painel, sala vazia')
    # telão
    B=nova(1366,768);B.goto(BASE+'/fisiologia/tr-lab/?telao='+code);B.locator('#board').wait_for();mede(B,'telão · aguardando')
    # sala em preparo: quem tenta entrar é barrado; depois o professor libera a entrada
    C=nova(390,844);C.goto(BASE+'/fisiologia/tr-lab/?sala='+code);C.locator('#joinBtn').wait_for();C.locator('#name').fill('Cedo demais');C.locator('#joinBtn').click();C.wait_for_timeout(1200)
    print('entrada barrada em preparo:','em preparo' in C.inner_text('body').lower());C.close()
    print('telão em preparo:','preparo' in B.inner_text('#boardTitle').lower())
    mede(T,'professor · sala em preparo');print('Liberar bloco escondido:',T.locator('#run').is_hidden());T.locator('#openEntry').click();T.wait_for_timeout(900)
    print('entrada liberada:',T.locator('#openEntry').is_hidden(),'| Liberar bloco à vista:',T.locator('#run').is_visible())
    print('Como você conduz, celular + telão: botão do telão à vista:',T.locator('#project').is_visible())
    T.evaluate("localStorage.setItem('tr-conduz','celular')");T.locator('#invite').click();T.locator('#dismiss').click();T.wait_for_timeout(300)
    # alunos
    S=[]
    for i,(w,h) in enumerate([(390,844),(320,568),(430,932)]):
        pg=nova(w,h);pg.goto(BASE+'/fisiologia/tr-lab/?sala='+code);pg.locator('#joinBtn').wait_for()
        if i==0:
            n=pg.locator('#icons button').count();txt=pg.locator('#icons').inner_text()
            assert n==40 and '🐸' not in txt,(n,txt);print('símbolos:',n,'sem sapo')
        mede(pg,'aluno · entrar com código');pg.locator('#name').fill(f'Teste {i+1}');pg.locator('#icons button').nth(i*13).click();pg.locator('#joinBtn').click()
        pg.locator('#student').wait_for();pg.locator('#studentActions button').first.wait_for();mede(pg,'aluno · espera');S.append(pg)
    T.wait_for_timeout(900);assert T.locator('#grid').inner_text().count('Teste')==3,T.locator('#grid').inner_text();mede(T,'professor · painel, três alunos');mede(B,'telão · três alunos')
    for pg in S:
        pg.locator('#studentActions button').first.click();f=quadro(pg);f.wait_for_function('screen==="prep"');mede(pg,'aluno · preparação')
        f.locator('#readyPosition').click();f.locator('#start').click();f.wait_for_function('screen==="intro"');mede(pg,'aluno · instrução');f.locator('#train').click()
    S[0].wait_for_timeout(1500);mede(S[0],'aluno · treino em curso');responde(S,'intro');mede(S[1],'aluno · treino feito, aguardando o professor')
    T.wait_for_timeout(1200);mede(T,'professor · painel, alunos prontos')
    print('Como você conduz, só celular: botão do telão escondido:',T.locator('#project').is_hidden())
    T.locator('#run').click();S[0].wait_for_timeout(1500)
    for pg in S:quadro(pg).wait_for_function('screen==="test"',timeout=15000)
    mede(S[1],'aluno · coleta em curso');mede(T,'professor · coleta em curso');mede(B,'telão · coleta em curso')
    fim=time.time()+180
    while time.time()<fim and T.evaluate(f'Object.keys(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).length')<3:
        try:responde(S,'__nunca__',limite=2)
        except AssertionError:pass
    n=T.evaluate(f'Object.keys(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).length');assert n==3,f'chegaram {n} resultados de 3'
    S[0].wait_for_timeout(1500)
    for i,pg in enumerate(S):mede(pg,'aluno · depois da coleta')
    mede(T,'professor · painel, coleta concluída');mede(B,'telão · coleta concluída')
    # Turma · relatórios: um cartão por aluno, CSV e relatório individual
    T.locator('#turmaBtn').click();T.locator('#tav .tav-cartao').first.wait_for();mede(T,'professor · turma ao vivo')
    assert T.locator('#tav .tav-cartao').count()==3,T.locator('#tav').inner_text()
    with T.expect_download(timeout=8000) as d:T.locator('#tav [data-t=csv]').click()
    linhas=open(d.value.path(),encoding='utf-8-sig').read().strip().splitlines();assert len(linhas)==4,linhas;print('Turma · relatórios: 3 cartões, CSV com',len(linhas)-1,'alunos |',linhas[0][:110])
    T.locator('#tav .tav-cartao').first.click();T.locator('#tavModal .tav-caixa').wait_for();mede(T,'professor · relatório de um aluno')
    with T.expect_download(timeout=8000) as d:T.locator('#tavModal [data-t=img]').click()
    print('relatório individual em imagem:',os.path.getsize(d.value.path()),'bytes');T.locator('#tavModal [data-t=volta]').click();T.locator('#tav [data-t=volta]').click();T.wait_for_timeout(300);assert T.locator('#tav').count()==0
    # Como você conduz, só telão: o painel é o que se projeta, então os quadros não mostram a mediana de cada aluno
    antes=T.locator('#grid').inner_text();T.evaluate("localStorage.setItem('tr-conduz','telao')");T.locator('#reportBtn').click();T.locator('#back').click();T.locator('#host').wait_for();T.wait_for_timeout(500);depois=T.locator('#grid').inner_text()
    print('Como você conduz, só telão: botão do telão escondido:',T.locator('#project').is_hidden(),'| mediana individual à vista antes:',' ms' in antes,'| depois:',' ms' in depois)
    assert T.locator('#project').is_hidden() and ' ms' in antes and ' ms' not in depois,(antes,depois)
    T.evaluate("localStorage.setItem('tr-conduz','celular')");T.locator('#invite').click();T.locator('#dismiss').click();T.wait_for_timeout(500)
    T.locator('#reportBtn').click();T.locator('#reports .trr').wait_for();mede(T,'professor · relatório da turma');assert T.locator('#reports').inner_text().count('Teste')>=3
    D=nova(1366,768);D.goto(BASE+'/fisiologia/tr-lab/?professor=1');D.locator('#oldCode').wait_for();mede(D,'professor no computador · sessões');D.locator('#oldCode').fill(code);D.locator('#recover button').click();D.locator('#host').wait_for();D.wait_for_timeout(900);mede(D,'professor no computador · painel');D.locator('#reportBtn').click();D.locator('#reports .trr').wait_for();mede(D,'professor no computador · relatório');D.close()
    T.locator('#back').click();T.locator('#host').wait_for()
    # fim da coleta em dois tempos: Finalizar coleta abre o recebimento; Reabrir coleta volta; Encerrar entregas só depois da espera
    fase=lambda:T.evaluate(f'JSON.parse(localStorage.getItem("tr-fake:{code}")).session.phase')
    T.locator('#finish').click();T.wait_for_timeout(1200);assert fase()=='delivery',fase();mede(T,'professor · recebendo resultados');mede(B,'telão · recebendo resultados');mede(S[0],'aluno · recebendo resultados')
    print('recebimento aberto:',T.locator('#finish').inner_text(),'|',T.locator('#run').inner_text(),'|',T.locator('#helpHost').inner_text()[:60])
    T.locator('#finish').click();T.wait_for_timeout(1200);print('fechar antes dos 20 s é barrado:',fase()=='delivery')
    assert fase()=='delivery'
    if T.locator('dialog[open]').count():T.locator('dialog[open] button').last.click();T.wait_for_timeout(300)
    T.locator('#run').click();T.wait_for_timeout(1200);print('reabrir a coleta volta para:',fase());assert fase()!='delivery'
    T.evaluate("localStorage.setItem('tr-fake-espera','1500')");T.locator('#finish').click();T.wait_for_timeout(2600);assert fase()=='delivery',fase()
    T.locator('#finish').click();T.wait_for_timeout(1500)
    if T.locator('dialog[open]').count():mede(T,'professor · confirmar encerramento');T.locator('dialog[open] button').last.click();T.wait_for_timeout(1200)
    est=T.evaluate(f'JSON.parse(localStorage.getItem("tr-fake:{code}")).session.phase');mede(T,'professor · sala encerrada');mede(B,'telão · sala encerrada');mede(S[0],'aluno · sala encerrada')
    print('confirmações pedidas ao professor:',AVISOS)
    print('fase final da sala:',est);print(len(VISTAS),'telas medidas');print('erros de página:',erros[:3] or 'nenhum')
    for a in ACHADOS:print(' ACHADO',a)
    print('sem achados' if not ACHADOS else f'{len(ACHADOS)} achado(s)');br.close();sys.exit(1 if ACHADOS or erros or est!='closed' else 0)
