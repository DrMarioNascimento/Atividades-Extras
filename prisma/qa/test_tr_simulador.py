import sys,os,time
sys.path.insert(0,'/home/claude/atividades-extras/prisma/qa'); os.environ.setdefault('CHROME','/usr/bin/google-chrome')
import test_salas_sim as T
from playwright.sync_api import sync_playwright
T.serve()
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio'])
    ctx=br.new_context(viewport={'width':1366,'height':900}); pg=ctx.new_page(); er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:200])); pg.on('dialog',lambda d:d.accept()); pg.on('console',lambda m: er.append('console: '+m.text[:160]) if m.type=='error' and 'favicon' not in m.text and 'gstatic' not in m.text else None)
    pg.goto(f'http://127.0.0.1:{T.PORTA}/fisiologia/tr-lab/simulador/'); pg.wait_for_timeout(2500); pf=pg.frame(name='prof')
    pass
    pf.locator('#configure').click(); pg.wait_for_timeout(1500)
    mf=[f for f in pg.frames if '/motor/' in f.url][-1]
    mf.locator('[data-type=TRS]').click(); mf.locator('[data-protocol=fixed]').click()
    for v in('a','t'):
        if mf.locator(f'input[value={v}]').count() and not mf.locator(f'input[value={v}]').is_disabled(): mf.locator(f'input[value={v}]').set_checked(False)
    mf.locator('#fixed').select_option('10'); mf.locator('#prepare').click(); pf.locator('#host').wait_for(); pg.wait_for_timeout(1200)
    if pf.locator('#qr').evaluate('e=>e.open'): pf.locator('#dismiss').click()
    print('telão ligado:', pg.locator('#telao').get_attribute('src'), '| celulares antes de liberar:', pg.locator('#phones iframe').count())
    pass
    pf.locator('#openEntry').click(); pg.wait_for_timeout(1500); print('celulares depois de liberar:', pg.locator('#phones iframe').count())
    t=time.time()
    while time.time()-t<70:
        pg.wait_for_timeout(1500); tx=pf.locator('#numbers').inner_text().replace('\n',' ')
        if pf.locator('#run').is_enabled() and '4' in tx.split('pront')[0][-4:]: break
    print('painel:', tx); pass
    pf.locator('#run').click(); t=time.time()
    while time.time()-t<120:
        pg.wait_for_timeout(2000); tx=pf.locator('#numbers').inner_text().replace('\n',' ')
        if '4finalizad' in tx.replace(' ','') : break
    print('depois da coleta:', tx, '|', pf.locator('#grid').inner_text().replace('\n',' / ')[:200]); pass
    tv=[f for f in pg.frames if 'telao=' in f.url]; print('telão:', tv[0].locator('#board').inner_text().replace('\n',' | ')[:200] if tv else 'sem quadro')
    pf.locator('#turmaBtn').click(); pg.wait_for_timeout(700); print('turma:', pf.locator('#tav .tav-cartao').count(), 'cartões'); pf.locator('#tav [data-t=volta]').click()
    print('erros:', er[:6]); br.close()
