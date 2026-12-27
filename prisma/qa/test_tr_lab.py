"""Integração do motor com sala sintética, sem rede e sem Firebase."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2] / "fisiologia" / "tr-lab" / "motor"
CHROME = os.getenv("CHROME")
HOST = """<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0} iframe{width:100vw;height:100dvh;border:0}</style>
<script>window.msgs=[];window.addEventListener('message',e=>{msgs.push(e.data)});
function send(obj){document.querySelector('iframe').contentWindow.postMessage(obj,location.origin)}
</script><iframe src="motor/index.html" allow="fullscreen"></iframe>"""
def serve(route):
    path = urlparse(route.request.url).path
    if path == '/':
        route.fulfill(body=HOST,content_type='text/html')
    elif path.startswith('/motor/') and path.split('/')[-1] in ['index.html','engine.js','app.js','style.css','sala.js']:
        route.fulfill(path=str(ROOT/path.split('/')[-1]))
    else: route.abort()

with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx=br.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror', lambda e: (print('Erro:', e),errors.append(str(e))))
    page.set_default_timeout(3500)
    page.route('**/*',serve)
    page.goto('https://tr.local/')
    page.wait_for_function('msgs[0]?.tr==="ready"')
    frame=page.frames[1]
    page.clock.install()
    def post(tr,**data):
        page.evaluate('data=>send(data)', {'tr':tr,**data})
        page.wait_for_timeout(8)
    def load(tr):
        return page.evaluate('type=>msgs.filter(x=>x.tr===type)',tr)
    def click(s): frame.locator(s).click()
    def width():
        assert frame.evaluate('document.documentElement.scrollWidth <= innerWidth'), frame.evaluate('[screen,document.documentElement.scrollWidth,innerWidth]')
    def state():
        return frame.evaluate('({screen,phase,expected:current?.trial?.expected,recorded:current?.recorded,n:session?.blocks?.[0]?.records?.length})')
    def drive(target):
        for n in range(2600):
            st=state()
            if st['screen']==target:return
            if st['screen']!='test':raise AssertionError(st)
            if st['phase']=='active' and not st['recorded'] and st['expected'] is not None:
                frame.evaluate('(k)=>response(k,t0+250)',st['expected'])
            page.clock.run_for(410)
        raise AssertionError(st)
    def configure(kind='TRS',protocol='fixed',audio=False):
        post('configure')
        click('[data-type='+kind+']')
        if kind=='CPT':
            frame.locator('#cptDuration').select_option('60')
        else:
            click('[data-protocol='+protocol+']')
            frame.locator('input[value=a]').set_checked(audio)
            if kind=='TRE':frame.locator('#choices').select_option('4')
            if protocol=='fixed':frame.locator('#fixed').select_option('10')
            if protocol=='duration':frame.locator('#limit').select_option('120')
        width()
        click('#prepare')
        page.wait_for_timeout(10)
        cfg=load('config')[-1]['config']
        assert 'participant' not in cfg and 'device' not in cfg
        return cfg
    def prepare(cfg,block=0):
        n=len(load('prepared'))
        post('prepare',config=cfg,participant='P-14',block=block)
        width()
        assert state()['screen']=='prep', [state(),load('error')]
        post('configure')
        post('go')
        assert state()['screen']=='prep'
        click('#readyPosition')
        if 'a' in cfg['blocks'][block]['mods']:
            click('#soundTest');click('#heard')
        click('#start')
        assert state()['screen']=='intro'
        width()
        click('#train')
        page.clock.run_for(1200)
        post('go')
        drive('intro')
        width()
        page.wait_for_timeout(15)
        assert len(load('prepared'))==n+1
        page.clock.run_for(10000)
        assert state()['n']==0 and state()['screen']=='intro'
        frame.evaluate("window.postMessage({tr:'go'},location.origin)")
        page.wait_for_timeout(10)
        assert state()['screen']=='intro', 'aceitou comando de origem incorreta'
        post('go')
        width()
        assert state()['screen']=='test', state()
    def collect(cfg,pause=False,block=0):
        n=len(load('result'))
        prepare(cfg,block)
        page.clock.run_for(800)
        post('go')
        post('prepare',config=cfg,participant='P-14',block=block)
        if pause:
            post('pause')
            assert state()['screen']=='paused' and frame.locator('#resume').is_disabled()
            assert state()['n']==1
            page.clock.run_for(60000)
            post('pause')
            post('resume')
            assert state()['screen']=='test' and state()['n']==1
            click('#pause')
            post('pause')
            post('resume')
            assert state()['screen']=='paused', 'o professor não deve anular uma pausa local'
            click('#resume')
        drive('handoff')
        page.wait_for_timeout(10)
        assert len(load('result'))==n+1
        r=load('result')[-1]['session']
        assert r['config']['participant']=='P-14'
        assert len(r['blocks'])==1 and r['blocks'][0]['id']==cfg['blocks'][block]['id']
        b=r['blocks'][0]
        assert len(b['training'])>=6 and len(b['records'])==len(set(q['id'] for q in b['records']))
        assert all(q['rt']==250 for q in b['records'] if q['outcome']=='hit')
        post('go')
        assert len(load('result'))==n+1
        print(cfg['type'],cfg['protocol'],b['title'],len(b['records']),b['endReason'])
        return r
    first=configure(audio=True)
    assert len(first['blocks'])==2
    click('#cancelConfig')
    page.wait_for_timeout(30)
    assert len(load('close'))==1
    for step in ('prep','intro','wait'):
        n=len(load('withdraw'))
        post('prepare',config=first,participant='P-14',block=0)
        if step!='prep':
            click('#readyPosition');click('#start')
        if step=='wait':
            click('#train')
            drive('intro')
            assert frame.locator('#waiting').is_visible()
        click('#withdrawPrep' if step=='prep' else '#withdrawIntro')
        page.wait_for_timeout(50)
        post('go')
        assert len(load('withdraw'))==n+1,(step,state(),load('withdraw'))
        assert state()['screen']=='handoff' and not load('result'), state()
    print('Voltar à sala durante a preparação, antes do treino e depois do treino, sem entrega indevida')
    visual=collect(first,pause=True)
    assert len(visual['blocks'][0]['records'])==10
    assert visual['blocks'][0]['records'][0]['outcome']=='interrupted'
    assert len(load('paused'))==2 and len(load('resumed'))==2
    audio=collect(first,block=1)
    assert audio['blocks'][0]['id']=='b2'
    full={**visual,'blocks':[visual['blocks'][0],audio['blocks'][0]]}
    post('report',session=full)
    for tab in ['evolution','stats','compare','data','overview']:
        click('[data-tab='+tab+']');assert frame.locator('#tab-'+tab).is_visible();width()
    frame.locator('#reportBlock').select_option('b2')
    frame.evaluate('window.print=()=>{window.__printed=document.querySelectorAll("#printReport > section").length}')
    click('#print')
    assert frame.evaluate('window.__printed')==2
    frame.evaluate("window.dispatchEvent(new Event('afterprint'))")
    for ext in ['csv','json']:
        with page.expect_download() as d:click('#'+ext)
        assert d.value.suggested_filename.endswith('.'+ext)
        text=d.value.path().read_text()
        assert 'P-14' in text and 'b2' in text
    click('#homeReport')
    page.wait_for_timeout(30)
    assert len(load('close'))==2
    print('Relatório, duas condições, cinco abas, CSV, JSON e preparação do PDF aprovados')
    assert len(collect(configure('TRD'))['blocks'][0]['records'])==20
    assert len(collect(configure('TRE'))['blocks'][0]['records'])==40
    assert len(collect(configure('TRS','adaptive'))['blocks'][0]['records'])==20
    assert collect(configure('TRS','duration'))['blocks'][0]['endReason']=='tempo'
    assert len(collect(configure('CPT'))['blocks'][0]['records'])==60
    assert not errors,errors
    assert not load('error'),load('error')
    print('Aprovado com relógio virtual, sem medir latência física dos aparelhos.')
    br.close()
