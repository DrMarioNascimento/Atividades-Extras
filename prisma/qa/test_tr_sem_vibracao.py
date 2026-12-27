"""TR Lab da sala: aluno com aparelho que não vibra (iPhone) não fica barrado. Sala sintética, sem Firebase.
Uso: CHROME=... python test_tr_sem_vibracao.py"""
import os,sys,time
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
RAIZ=Path(__file__).resolve().parents[2];CHROME=os.getenv('CHROME');BASE='https://tr.local';falhas=0
def V(c,t):
    global falhas
    print(('ok    ' if c else 'FALHA ')+t);falhas+=0 if c else 1
def serve(route):
    p=urlparse(route.request.url).path
    if p.endswith('/'):p+='index.html'
    if p=='/fisiologia/tr-lab/network.js':return route.fulfill(path=str(RAIZ/'prisma/qa/tr_rede_sintetica.js'),content_type='text/javascript')
    f=RAIZ/p.lstrip('/')
    return route.fulfill(path=str(f)) if urlparse(route.request.url).netloc=='tr.local' and f.is_file() else route.abort()
def quadro(page):
    for _ in range(80):
        fs=[f for f in page.frames if '/motor/' in f.url]
        if fs:
            try:fs[-1].wait_for_function('typeof screen==="string"',timeout=3000);return fs[-1]
            except Exception:pass
        page.wait_for_timeout(100)
    raise AssertionError('motor não abriu')
EST='({screen,phase,expected:current?.trial?.expected,recorded:current?.recorded,rt:t0===null?null:performance.now()-t0})'
def responde(pages,alvo,limite=120):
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
            if st['screen']=='test' and st['phase']=='active' and not st['recorded'] and st['expected'] is not None and st['rt'] is not None and st['rt']>=240:fs[-1].evaluate('k=>response(k,performance.now())',st['expected'])
        if not falta:return
        pages[0].wait_for_timeout(60)
    raise AssertionError('tempo esgotado esperando '+alvo)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
    for modo in('isolada','alternada'):
        print('\n== visual + vibrotátil,',modo)
        ctx=br.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);ctx.route('**/*',serve);erros=[]
        def nova(sem_vib=False):
            pg=ctx.new_page();pg.on('pageerror',lambda e:erros.append(str(e)[:140]));pg.set_default_timeout(9000)
            if sem_vib:pg.add_init_script("try{delete Navigator.prototype.vibrate}catch(e){};try{Object.defineProperty(navigator,'vibrate',{value:undefined,configurable:true})}catch(e){}")
            return pg
        T=nova();T.on('dialog',lambda d:d.accept());T.goto(BASE+'/fisiologia/tr-lab/?professor=1');T.locator('#configure').click();f=quadro(T)
        f.locator('[data-type=TRS]').click();f.locator(f'[data-p={modo}]').click();f.locator('[data-protocol=fixed]').click();f.locator('input[value=a]').set_checked(False);f.locator('input[value=v]').set_checked(True);f.locator('input[value=t]').set_checked(True);f.locator('#fixed').select_option('10');f.locator('#prepare').click()
        T.locator('#host').wait_for();T.wait_for_timeout(600);code=T.evaluate('Object.keys(localStorage).find(k=>k.startsWith("tr-fake:")).slice(8)')
        if T.locator('#qr').evaluate('e=>e.open'):T.locator('#dismiss').click()
        nb=T.evaluate(f'JSON.parse(localStorage.getItem("tr-fake:{code}")).session.config.blocks.length');print('   blocos da sala:',nb)
        A=nova(True);B=nova(False)
        for pg,n in((A,'iPhone'),(B,'Android')):
            pg.goto(BASE+'/fisiologia/tr-lab/?sala='+code);pg.locator('#name').fill(n);pg.locator('#icons button').first.click();pg.locator('#joinBtn').click();pg.locator('#studentActions button').first.wait_for()
        V(A.evaluate('typeof navigator.vibrate')!='function','o aparelho de teste "iPhone" não tem vibração')
        def bloco(tatil_so):
            # aluno A (sem vibração)
            A.locator('#studentActions button').first.click()
            if tatil_so:
                A.wait_for_timeout(1200);tx=A.locator('#student').inner_text();V('Este bloco fica sem você' in tx and 'não vibra' in tx,'sem vibração, bloco só vibrotátil: fica de fora com aviso · "'+tx.replace('\n',' ')[-150:]+'"')
                V('Verificar novamente' not in A.locator('#student').inner_text(),'sem botão de "verificar aparelho": não é erro')
            else:
                fa=quadro(A);fa.wait_for_function('screen==="prep"');aviso=fa.locator('#semVibAviso').count();tem=fa.locator('#vibTest').count()
                if modo=='alternada':V(aviso==1 and tem==0,'sem vibração, bloco misto: entra sem a vibração, com aviso e sem teste vibrotátil')
                fa.locator('#readyPosition').click();fa.locator('#start').click();fa.wait_for_function('screen==="intro"')
                if modo=='alternada':V('sem vibração' in fa.locator('#blockTitle').inner_text(),'título do bloco avisa: "'+fa.locator('#blockTitle').inner_text()+'"')
                fa.locator('#train').click()
            # aluno B: tem a função de vibrar
            B.locator('#studentActions button').first.click();fb=quadro(B);fb.wait_for_function('screen==="prep"')
            if fb.locator('#noVib').count() and modo=='alternada':
                V(True,'quem tem o teste vibrotátil vê o botão "Não vibrou: seguir sem a vibração"');fb.locator('#noVib').click();B.wait_for_timeout(1200)
                fb=quadro(B);fb.wait_for_function('screen==="prep"');V(fb.locator('#vibTest').count()==0 and fb.locator('#semVibAviso').count()==1,'aparelho que não vibrou, bloco misto: segue sem a vibração')
            elif fb.locator('#vibTest').count():
                fb.locator('#vibTest').click();fb.locator('#felt').click()
            fb.locator('#readyPosition').click();fb.locator('#start').click();fb.wait_for_function('screen==="intro"');fb.locator('#train').click()
            quem=[B] if tatil_so else [A,B]
            B.wait_for_timeout(1500);responde(quem,'intro');T.wait_for_timeout(1200)
            if tatil_so:
                nums=T.locator('#numbers').inner_text().replace('\n',' ');grade=T.locator('#grid').inner_text().replace('\n',' ');print('   painel do professor:',nums,'|',grade[:170]);V('Sem vibração no aparelho' in grade,'o painel mostra "Sem vibração no aparelho" para quem ficou de fora')
            antes=T.evaluate(f'Object.keys(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).length')
            V(T.locator('#run').is_enabled(),'o professor consegue liberar o bloco');T.locator('#run').click()
            fim=time.time()+150
            while time.time()<fim and T.evaluate(f'Object.keys(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).length')<antes+len(quem):
                try:responde(quem,'__nunca__',limite=2)
                except AssertionError:pass
            return T.evaluate(f'Object.keys(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).length')-antes
        n=bloco(False);V(n==2,f'bloco 1: os dois entregam ({n} de 2)')
        if modo=='alternada':
            d=T.evaluate(f'Object.values(JSON.parse(localStorage.getItem("tr-fake:{code}")).r).map(x=>JSON.stringify(x).includes("sem vibra"))');V(all(d) and len(d)==2,'as duas entregas ficam marcadas como sem vibração')
        if nb>1:
            T.wait_for_timeout(1000);T.locator('#next').click();T.wait_for_timeout(1500);n=bloco(True);V(n==1,f'bloco só vibrotátil: quem vibra entrega, quem não vibra fica de fora ({n} de 1)')
            T.wait_for_timeout(1500);print('   painel no fim:',T.locator('#numbers').inner_text().replace('\n',' '))
        V(not erros,'sem erro de página: '+str(erros[:2]));ctx.close()
    br.close()
print('\ntudo ok' if not falhas else f'\n{falhas} falha(s)');sys.exit(1 if falhas else 0)
