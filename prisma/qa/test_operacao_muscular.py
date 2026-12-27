"""Operação Unidade Motora (Operacao-Sistema-Muscular.html): contas do recrutamento e da frequência, pela tela.
A camada da sala (sala-firebase.js) é trocada por três funções vazias. Uso: CHROME=... python test_operacao_muscular.py"""
import os,sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
RAIZ=Path(__file__).resolve().parents[2];CHROME=os.getenv('CHROME')
STUB="window.prepararOperacao=()=>{};window.travarOperacao=()=>{};window.relogioOperacao={iniciar(){},parar(){}};"
def serve(route):
    p=urlparse(route.request.url).path
    if p.endswith('sala-firebase.js'):return route.fulfill(body=STUB,content_type='text/javascript')
    f=RAIZ/p.lstrip('/')
    return route.fulfill(path=str(f)) if f.is_file() else route.abort()
CERTO={'clinico1':(100,100,30,40),'clinico2':(100,100,0,30),'escolar1':(100,100,70,45),'escolar2':(100,100,20,40),'escolar3':(100,50,0,30),'escolar4':(100,100,0,35)}
falhas=0
def V(c,t):
    global falhas
    print(('ok    ' if c else 'FALHA ')+t);falhas+=0 if c else 1
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox'])
    for W,H in[(390,844),(320,568)]:
        pg=br.new_context(viewport={'width':W,'height':H},is_mobile=True,has_touch=True).new_page();er=[];pg.on('pageerror',lambda e:er.append(str(e)[:120]));pg.route('**/*',serve)
        pg.goto('https://op.local/fisiologia/Operacao-Sistema-Muscular.html');pg.wait_for_function('window.relogioOperacao')
        def poe(i,v):pg.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[i,v])
        def inicia(caso):
            pg.evaluate("document.getElementById('custom-modal').classList.remove('active')");pg.locator('#case-select').select_option(caso);pg.locator('.btn-start').click()
        def modal():return pg.locator('#modal-title').inner_text()+' | '+pg.locator('#modal-text').inner_text() if pg.evaluate("document.getElementById('custom-modal').classList.contains('active')") else ''
        print(f'\n{W}×{H}')
        for caso,(a,b,c,f) in CERTO.items():
            inicia(caso);poe('slider-t1',a);poe('slider-t2a',b);poe('slider-t2x',c);txt=pg.locator('#forca-agora').inner_text()
            pg.locator('#phase-1-card .btn-action').click();ok1=pg.locator('#phase-2-card').is_visible() and not modal()
            poe('slider-freq',f);rot=pg.locator('#waveform-label').inner_text();pg.locator('#phase-2-card .btn-action').click();m=modal()
            V(ok1 and 'Sucesso' in m,f'{caso}: {a}/{b}/{c} e {f} Hz conclui · "{txt}" · "{rot}"')
        # erros que precisam barrar
        inicia('clinico1');poe('slider-t1',25);poe('slider-t2a',0);poe('slider-t2x',100);pg.locator('#phase-1-card .btn-action').click();V('Henneman' in modal(),'só rápidas (25/0/100) é barrado: '+modal()[-110:])
        inicia('clinico1');poe('slider-t1',100);poe('slider-t2a',50);poe('slider-t2x',60);pg.locator('#phase-1-card .btn-action').click();V('Henneman' in modal(),'IIx antes das IIa (100/50/60) é barrado: '+modal()[-90:])
        inicia('clinico2');poe('slider-t1',100);poe('slider-t2a',90);poe('slider-t2x',5);pg.locator('#phase-1-card .btn-action').click();V('sem as fibras tipo IIx' in modal(),'caso sem IIx barra o uso de IIx: '+modal()[-80:])
        inicia('clinico1');poe('slider-t1',100);poe('slider-t2a',100);poe('slider-t2x',60);pg.locator('#phase-1-card .btn-action').click();V('fora do alvo' in modal(),'força fora do alvo é barrada: '+modal()[-70:])
        for f,chave in[(20,'insuficiente'),(60,'além do necessário')]:
            inicia('clinico1');poe('slider-t1',100);poe('slider-t2a',100);poe('slider-t2x',30);pg.locator('#phase-1-card .btn-action').click();poe('slider-freq',f);pg.locator('#phase-2-card .btn-action').click();V(chave in modal(),f'{f} Hz com fibra IIx: {chave}')
        inicia('escolar3');poe('slider-t1',100);poe('slider-t2a',50);poe('slider-t2x',0);pg.locator('#phase-1-card .btn-action').click();poe('slider-freq',50);pg.locator('#phase-2-card .btn-action').click();V('além do necessário' in modal(),'50 Hz com fibra IIa é demais')
        pg.wait_for_timeout(450);b=pg.locator('#modal-btn').bounding_box();V(b['height']>=43.5,f"botão do aviso com {b['height']:.0f} px")
        pg.evaluate("document.getElementById('custom-modal').classList.remove('active')")
        m=pg.evaluate("""()=>{const o={peq:{},baixo:[],larg:document.documentElement.scrollWidth<=innerWidth+1};for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('#custom-modal:not(.active)'))continue;if(!e.children.length&&e.textContent.trim()){const s=parseFloat(getComputedStyle(e).fontSize);if(s<11.95){const k=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+' '+s.toFixed(1);o.peq[k]=(o.peq[k]||0)+1}}if(['BUTTON','SELECT','A','INPUT'].includes(e.tagName)){const r=e.getBoundingClientRect();if(r.height<43.5)o.baixo.push((e.id||e.textContent.trim().slice(0,18))+' '+Math.round(r.width)+'x'+Math.round(r.height))}}return o}""")
        V(m['larg'],'sem rolagem lateral');V(not m['peq'],'sem letra abaixo de 12 px: '+str(m['peq']));V(not m['baixo'],'controles com 44 px: '+str(m['baixo']));V(not er,'sem erro de página: '+str(er[:2]))
        inicia('clinico1');poe('slider-t1',100);poe('slider-t2a',100);poe('slider-t2x',20);pg.screenshot(path=f'/tmp/trq/osm{W}.png',full_page=True)
    br.close()
print('\ntudo ok' if not falhas else f'\n{falhas} falha(s)');sys.exit(1 if falhas else 0)
