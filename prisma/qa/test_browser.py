from playwright.sync_api import sync_playwright
import json,sys,time,pathlib,os
BASE=os.environ.get('PRISMA_URL','http://127.0.0.1:8765/prisma/')
root=pathlib.Path(__file__).resolve().parents[1];out=root/'qa-results';out.mkdir(exist_ok=True)
widths=[320,390,430,768,1024,1280,1440,1920,390,1366]
heights=[640,844,932,1024,768,720,900,1080,720,768]
catalog=json.loads((root/'catalog.json').read_text())
entries={e['id']:e for e in catalog['entries']}
mock="""
let cb=()=>{}; export function subscribe(f){cb=f; queueMicrotask(()=>f({state:localStorage.testAuth==='teacher'?'teacher':'guest',uid:localStorage.testAuth==='teacher'?'teacher-qa':undefined}));}
export async function enter(){if(window.qaDeny){cb({state:'denied',message:'Conta não autorizada (teste).'});return;}localStorage.testAuth='teacher';cb({state:'teacher',uid:'teacher-qa'});}
export async function leave(){delete localStorage.testAuth;cb({state:'guest'})}
"""
def verify(a,msg):assert a,msg
def visible(p,sel):return p.locator(sel).is_visible()
def no_horiz(p):return p.evaluate("document.documentElement.scrollWidth<=innerWidth && document.body.scrollWidth<=innerWidth")
def control_sizes(p):return p.evaluate("""() => [...document.querySelectorAll('button:not(.hotspot),select,input')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')&&(!e.closest('dialog')||e.closest('dialog').open)).every(e=>e.getBoundingClientRect().height>=43.5)""")
def enter(p):p.locator('#signInGoogle').click();p.locator('#courseSelect').wait_for()
def route(ctx):ctx.route('**/prisma/auth.js',lambda route:route.fulfill(status=200,content_type='text/javascript',body=mock))
def open_catalog(p):p.locator('#catalogButton').click()
def close(p):p.locator('#closePanel').click()
def filter_(p,key,val):p.locator(f'[data-filter="{key}"][data-value="{val}"]').click()
def choose_course(p,c):p.locator('#courseSelect').select_option(c)
def select_topic(p,t):p.locator('#subjectSelect').select_option(t)
def entry(p,id):return p.locator(f'[data-entry="{id}"]')
def search(p,txt):p.locator('#search').fill(txt)
def check_open(p,id):
 e=entry(p,id);verify(e.count()==1,'entry missing '+id);e.locator('.action').click();verify(p.evaluate('window.qaOpened.at(-1)')==entries[id]['url'],'wrong link')
def check_view(p):
 verify(no_horiz(p),'horizontal overflow');verify(control_sizes(p),'control small');
def click_object(p,id):
  if p.locator(f'[data-object="{id}"]').is_visible():
   p.locator(f'[data-object="{id}"]').click();p.locator('#panel').wait_for()
  else:
   p.locator('#objectsButton').click()
   labels={'sala-aula':'Sala de Aula','cofre':'O Cofre','barco':'DERIVA Ética','ampulheta':'DERIVA Fisiológico','microscopio':'Microscópio · Fisiologia Celular','pulmoes':'Sistema Respiratório','balanca':'Ética','computador':'Computador · Central docente'}
   p.get_by_role('button',name=labels[id],exact=False).first.click()
def setup(browser,i,deny=False):
 ctx=browser.new_context(viewport={'width':widths[i],'height':heights[i]},device_scale_factor=1, reduced_motion='reduce')
 route(ctx);p=ctx.new_page();p.set_default_timeout(8000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.add_init_script("window.qaOpened=[]; window.open=(url)=>{window.qaOpened.push(url);return null};"+("window.qaDeny=true;" if deny else ""))
 p.goto(BASE);p.locator('#roomImage').wait_for();p.wait_for_function("document.getElementById('roomImage').naturalWidth>0")
 return ctx,p,errors
def verify_classroom_book(p):
 book=p.locator('.fx-book')
 book.evaluate('img=>img.decode()')
 book.scroll_into_view_if_needed()
 verify(book.evaluate("""img=>{
  const scene=document.querySelector('#world').getBoundingClientRect();
  const button=document.querySelector('[data-object="sala-aula"]');
  const r=img.getBoundingClientRect(), b=button.getBoundingClientRect();
  const hit=(x,y)=>document.elementFromPoint(x,y)?.closest('button')===button;
  return Math.abs(r.x-scene.x-scene.width*.6647)<1 && Math.abs(r.y-scene.y-scene.height*.1468)<1
   && ['left','top','right','bottom'].every(k=>Math.abs(r[k]-b[k])<1)
   && [.08,.5,.92].every(x=>[.25,.5,.75].every(y=>hit(r.x+r.width*x,r.y+r.height*y)))
   && !hit(scene.x+scene.width*.6527,scene.y+scene.height*.1383);
 }"""),'Sala de Aula must respond over the book and stay on the upper shelf')
def verify_scene_portals(browser):
 # Verify every painted object's click center, not just a subset of catalog routes.
 for width,height in [(1366,768),(768,1024),(390,844)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
  route(ctx);p=ctx.new_page();p.set_default_timeout(8000)
  try:
   p.goto(BASE);p.wait_for_function("document.getElementById('roomImage').naturalWidth>0")
   verify(p.locator('#roomImage').get_attribute('src')=='assets/sala-prisma-v1.4.webp','wrong scene revision')
   monitor=p.locator('#monitorScreen')
   verify(monitor.is_visible() and monitor.locator('.monitor-tile').count()==4,'four official project tiles')
   p.wait_for_function("Array.from(document.querySelectorAll('#monitorScreen img')).every(i=>i.complete&&i.naturalWidth>0)")
   verify(monitor.evaluate("e=>getComputedStyle(e).pointerEvents==='none'"),'monitor artwork must not block portal')
   clock=p.locator('#cofreVisual')
   verify(clock.is_visible(),'original clock must be visible')
   verify(clock.locator('#ring0 text[data-label-index="1"]').evaluate('e=>getComputedStyle(e).stroke')=='none','original label must not inherit icon stroke')
   verify(clock.locator('[data-gear-plane]').count()==41,'original 41 wheels')
   verify(all(clock.locator(f'#ring{i}').count()==1 for i in range(4)),'original four rings')
   verify(all(clock.locator('#'+id).count()==1 for id in ('arm','hourHand','minuteHand','secondHand')),'original lever and three hands')
   verify(clock.evaluate("e=>e.getBoundingClientRect().width>50"),'clock dimensions')
   verify(clock.locator('text.selected-label').count()==4,'four selected labels')
   verify(clock.locator('text.selected-label').evaluate_all("a=>a.every(e=>getComputedStyle(e).filter==='none'&&getComputedStyle(e).stroke==='none')"),'selected clock text must stay sharp with no filter/stroke')
   verify(clock.locator('#ring0 text.selected-label').text_content()=='Fisiologia','Fisiologia label')
   verify(clock.locator('#ring1 text.selected-label').text_content()=='Sala de Aula','Sala de Aula label')
   objects=p.locator('.hotspot')
   verify(objects.count()==14,'scene must preserve all 14 portals')
   verify_classroom_book(p)
   amp=p.locator('[data-object="ampulheta"]')
   verify(amp.evaluate("e=>parseFloat(e.style.left)>75 && parseFloat(e.style.left)<80"),'hourglass hotspot relocated to center of lower shelf')
   for h in objects.all():
    label=h.get_attribute('aria-label')
    verify(h.evaluate('e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e}'),'hotspot center obstructed: '+label)
    h.click();p.locator('#panelTitle').wait_for()
    verify(p.locator('#panelTitle').inner_text()==label,'wrong portal: '+label)
    verify(visible(p,'#signInGoogle'),'portal authorization: '+label)
    if label=='O Cofre':verify(p.locator('.cofre-shot img').count()==1,'original clock portrait')
    if label=='Computador · Central docente':verify(p.locator('.monitor-shot .monitor-tile').count()==4,'monitor project portrait')
    close(p)
   print(f'SCENE {width}x{height}: 14/14 hotspot centers and portals verified',flush=True)
  finally:ctx.close()

def verify_mobile_zoom_and_fullscreen(browser):
 ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',is_mobile=True,has_touch=True)
 route(ctx);p=ctx.new_page();p.set_default_timeout(8000)
 # Simulates WebKit/browser restrictions: never alter production code or browser permissions.
 p.add_init_script("Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined,configurable:true});")
 try:
  p.goto(BASE);p.locator('#zoomRoom').wait_for();p.wait_for_function("document.querySelector('#roomImage').naturalWidth>0")
  verify(p.locator('.hotspot').count()==14 and p.locator('[data-object="cofre"]').is_visible(),'mobile direct taps')
  p.locator('#zoomRoom').click();verify(p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'mobile zoom')
  verify(p.locator('#stageViewport').evaluate('e=>e.scrollWidth>e.clientWidth'),'mobile panorama must scroll')
  verify_classroom_book(p)
  p.locator('[data-object="sala-aula"]').tap()
  p.locator('#panelTitle').wait_for()
  verify(p.locator('#panelTitle').inner_text()=='Sala de Aula','tap enlarged classroom book')
  close(p)
  p.locator('[data-object="ampulheta"]').scroll_into_view_if_needed();p.locator('[data-object="ampulheta"]').tap();p.locator('#panelTitle').wait_for()
  verify(p.locator('#panelTitle').inner_text()=='DERIVA Fisiológico','tap enlarged object');close(p)
  p.locator('#zoomRoom').click();verify(not p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'full scene restored')
  p.locator('#fullscreen').click();verify(p.locator('#app').evaluate("e=>e.classList.contains('immersive')"),'fullscreen fallback layout')
  verify(p.locator('#fullscreen').get_attribute('aria-pressed')=='true','fullscreen icon pressed');verify(not p.locator('#catalogButton').is_visible(),'focus mode hides toolbar')
  verify(p.locator('#fullscreen [data-full-icon]').get_attribute('d').startswith('M4 9'),'exit fullscreen icon')
  verify(not p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'fullscreen must not enlarge room automatically')
  verify(p.locator('#stageViewport').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),'panorama must fit whole room')
  p.locator('#zoomRoom').click();verify(p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'explicit zoom while fullscreen')
  verify(p.locator('#stageViewport').evaluate('e=>e.scrollWidth>e.clientWidth'),'fullscreen zoom must scroll')
  p.locator('#objectsButton').click();p.locator('#panelTitle').wait_for();verify(p.locator('.object-group').count()==5,'subject groups')
  verify(p.locator('.object-choice').count()==14,'all objects available in menu')
  p.locator('#panelFullscreen').click();verify(not p.locator('#app').evaluate("e=>e.classList.contains('immersive')"),'exit full from panel');close(p)
  verify(p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'exit must preserve explicit zoom')
  p.locator('#zoomRoom').click()
  p.locator('#fullscreen').click();p.keyboard.press('Escape');verify(not p.locator('#app').evaluate("e=>e.classList.contains('immersive')"),'Escape releases non-native fullscreen')
  verify(p.locator('#fullscreen').get_attribute('aria-pressed')=='false','default fullscreen icon')
  print('MOBILE: direct taps, zoom/pan, fullscreen fallback, group palette verified',flush=True)
 finally:ctx.close()

def verify_fullscreen_geometry(browser):
 # Compare the native/fullscreen-fallback layout without forcing a panorama.
 for width,height in [(320,640),(390,844),(430,932),(768,1024),(844,300),(844,390),(915,412),(1024,768),(1366,768),(1920,1080)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
  route(ctx);p=ctx.new_page();p.set_default_timeout(8000)
  try:
   p.goto(BASE);p.locator('#fullscreen').click()
   p.wait_for_function("document.querySelector('#app').classList.contains('immersive')")
   geom=p.evaluate("""()=>{let r=id=>{let b=document.getElementById(id).getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right}};return {stage:r('stage'),viewport:r('stageViewport'),exit:r('fullscreen'),access:r('objectsButton'),zoom:document.querySelector('#scene').classList.contains('explore-zoom')}}""")
   stage=geom['stage'];viewport=geom['viewport']
   verify(not geom['zoom'],'fullscreen must preserve whole scene')
   def separate(a,b):
    return a['right']<=b['x']+1 or a['x']>=b['right']-1 or a['bottom']<=b['y']+1 or a['y']>=b['bottom']-1
   verify(separate(stage,geom['exit']),'exit must not cover art')
   verify(separate(stage,geom['access']),'access must not cover art')
   verify(separate(geom['exit'],geom['access']),'controls must not overlap')
   verify(abs(stage['w']-min(viewport['w'],viewport['h']*1673/940))<3,'art must fill maximum useful area')
   if width>height:
    verify(geom['exit']['x']>=viewport['right']-1 and geom['access']['x']>=viewport['right']-1,'landscape controls belong on side rail')
    verify(viewport['h']>=height-1,'landscape must not reserve a horizontal toolbar')
   for key in ('exit','access'):
    b=geom[key]
    verify(b['x']>=0 and b['y']>=0 and b['right']<=width+1 and b['bottom']<=height+1 and b['w']>=43.5 and b['h']>=43.5,key+' reachable')
   verify(p.locator('.hotspot').count()==14,'fourteen portals (13 original + Sala de Aula)')
   verify_classroom_book(p)
   verify(p.locator('.hotspot').evaluate_all("hs=>hs.every(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})"),'fullscreen hotspot centers unobstructed')
   verify(stage['x']>=viewport['x']-1 and stage['right']<=viewport['right']+1 and stage['bottom']<=viewport['bottom']+1,'whole art within useful area')
   verify(abs(stage['w']/stage['h']-1673/940)<.02,'native image aspect ratio')
   verify(no_horiz(p),'fullscreen document overflow')
   if width in (390,844,1366):p.screenshot(path=str(out/f'fullscreen-{width}x{height}.png'))
   p.locator('#objectsButton').click();p.locator('#panelTitle').wait_for();verify(p.locator('.object-choice').count()==14,'fullscreen menu preserves all accesses');close(p)
   p.locator('#fullscreen').click()
   p.wait_for_function("!document.querySelector('#app').classList.contains('immersive')")
   verify(p.locator('#fullscreen').get_attribute('aria-pressed')=='false','exit restores control')
  finally:ctx.close()
 ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
 route(ctx);p=ctx.new_page()
 p.add_init_script("Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined,configurable:true});")
 try:
  p.goto(BASE);p.locator('#fullscreen').click()
  for w,h in [(844,390),(390,844)]:
   p.set_viewport_size({'width':w,'height':h})
   p.wait_for_function("document.querySelector('#app').classList.contains('immersive')")
   verify(p.locator('#fullscreen').get_attribute('aria-pressed')=='true','rotation preserves fullscreen')
   verify(not p.locator('#scene').evaluate("e=>e.classList.contains('explore-zoom')"),'rotation does not force zoom')
   verify(no_horiz(p),'rotation has no document overflow')
   p.locator('#objectsButton').click();verify(p.locator('.object-choice').count()==14,'access list after rotation');close(p)
  p.locator('#fullscreen').click();verify(p.locator('#fullscreen').get_attribute('aria-pressed')=='false','exit after rotation')
 finally:ctx.close()
 print('FULLSCREEN: portrait, landscape and desktop; no forced zoom, proportional scene, controls clear; rotation verified',flush=True)


records=[]
def run_guest(browser,i,round):
 ctx,p,errors=setup(browser,i,deny=True);steps=[]
 try:
  verify(no_horiz(p),'page overflow');check_view(p);steps.append('layout')
  verify(p.locator('#roomImage').evaluate('e=>e.complete&&e.naturalWidth>0'),'image');steps.append('art')
  p.locator('#presentation').click();verify(p.locator('#app').evaluate("e=>e.classList.contains('presentation')"),'presentation');p.locator('#presentation').click();steps.append('presentation')
  open_catalog(p);verify(visible(p,'#signInGoogle'),'gate');verify(p.locator('[data-entry]').count()==0,'unauth entries');steps.append('gate')
  p.locator('#signInGoogle').click();p.get_by_text('Conta não autorizada (teste).').wait_for();verify(p.locator('[data-entry]').count()==0,'deny');steps.append('deny')
  check_view(p);steps.append('dialog sizes')
  close(p);click_object(p,['cofre','barco','ampulheta','microscopio','pulmoes','balanca','computador','cofre','barco','microscopio'][i]);verify(visible(p,'#signInGoogle'),'portal protected');steps.append('object')
  p.keyboard.press('Escape');verify(not p.locator('#panel').is_visible(),'escape');steps.append('escape')
  p.reload();p.locator('#catalogButton').wait_for();open_catalog(p);verify(visible(p,'#signInGoogle'),'reload gate');verify(p.locator('[data-entry]').count()==0,'reload exposed');steps.append('reload')
  verify(not errors,errors);steps.append('no errors')
  check_view(p)
  if i==1 and round=='diagnostic':p.screenshot(path=str(out/'guest-mobile.png'))
  if i==6 and round=='diagnostic':close(p);p.screenshot(path=str(out/'scene-desktop.png'))
  return dict(role='visitante/apresentação',round=round,profile=i+1,width=widths[i],height=heights[i],steps=steps,technical=len(steps),navigation=5,errors=[])
 except Exception as e:
  p.screenshot(path=str(out/f'guest-fail-{round}-{i}.png'));return dict(role='visitante/apresentação',round=round,profile=i+1,width=widths[i],height=heights[i],steps=steps,technical=len(steps),navigation=min(5,len(steps)/2),errors=[str(e)]+errors)
 finally:ctx.close()
def run_teacher(browser,i,round):
 ctx,p,errors=setup(browser,i);steps=[]
 try:
  open_catalog(p);enter(p);verify(visible(p,'#resultCount'),'teacher loaded');steps.append('teacher auth mock')
  check_view(p);verify(p.locator('.filter-group').count()==3,'semantic filter groups');verify(p.locator('.subject[data-tone]').count()>0,'thematic subject palettes');steps.append('viewport and target sizes')
  course=['ef','fisio','etica','fisio','ef','etica','ef','fisio','etica','ef'][i]
  choose_course(p,course);verify(p.locator('#courseSelect').input_value()==course,'course')
  expected=[x['id'] for x in catalog['courses'][course]]
  actual=p.locator('#subjectSelect option').evaluate_all("a=>a.map(x=>x.value)")
  verify(actual==['all']+expected,'order');steps.append('curriculum sorting')
  ids={'ef':'ion-race','fisio':'op-4','etica':'deriva-etica'}; id=ids[course]; e=entries[id];select_topic(p,e['topic']);search(p,e['title']);verify(entry(p,id).count()==1,'search');steps.append('topic + search')
  entry(p,id).locator('.star').click();verify(entry(p,id).locator('.star').get_attribute('aria-pressed')=='true','favorite');steps.append('favorite')
  check_open(p,id);steps.append('destination')
  p.reload();p.locator('#catalogButton').wait_for();open_catalog(p);p.locator('#courseSelect').wait_for();choose_course(p,course);filter_(p,'view','favorites');verify(entry(p,id).count()==1,'favorite reload');filter_(p,'view','recent');verify(entry(p,id).count()==1,'recent reload');steps.append('persistence')
  filter_(p,'view','all');filter_(p,'status','planned');verify(p.locator('[data-entry="sistemas"] .action').count()==0,'planned launch')
  if course!='etica':verify(entry(p,'sistemas').count()==1,'planned missing')
  filter_(p,'status','experimental');verify(p.locator('[data-entry] .status-ready').count()==0,'experimental mixing');steps.append('status separation')
  close(p);click_object(p,['cofre','barco','ampulheta','microscopio','pulmoes','balanca','computador','cofre','barco','microscopio'][i]);p.locator('#courseSelect').wait_for();verify(visible(p,'#resultCount'),'object catalog');check_view(p);steps.append('object routes')
  close(p);click_object(p,'sala-aula')
  p.locator('[data-entry="tr-lab-sala"]').wait_for(state='attached')
  for key,topic in [('ion-race','celular'),('chaveamento','muscular'),('tr-lab-sala','muscular'),('osteon','osteoarticular'),('var-coracao','cardiovascular'),('var-folego','respiratorio')]:
   verify(p.locator(f'.subject[data-topic="{topic}"] [data-entry="{key}"]').count()==1,'sala por assunto '+key)
   verify(entries[key]['url'].startswith('https://atividades-extras.drmarionascimento.com.br/fisiologia/'),'cópia local '+key)
  verify(entry(p,'tr-lab').count()==0 and entries['tr-lab']['mode']=='individual','solo independente')
  check_open(p,'tr-lab-sala')
  close(p);p.locator('#authButton').click();p.get_by_role('button',name='Sair da conta',exact=True).click();verify(visible(p,'#signInGoogle'),'logout');verify(p.locator('[data-entry]').count()==0,'leak');verify(not errors,errors);steps.append('isolation + logout')
  if i==1 and round=='diagnostic':p.screenshot(path=str(out/'teacher-mobile.png'))
  if i==6 and round=='diagnostic':
   close(p);open_catalog(p);enter(p);p.screenshot(path=str(out/'catalog-desktop.png'))
  return dict(role='docente',round=round,profile=i+1,width=widths[i],height=heights[i],steps=steps,technical=len(steps),navigation=5,errors=[])
 except Exception as e:
  p.screenshot(path=str(out/f'teacher-fail-{round}-{i}.png'));return dict(role='docente',round=round,profile=i+1,width=widths[i],height=heights[i],steps=steps,technical=len(steps),navigation=min(5,len(steps)/2),errors=[str(e)]+errors)
 finally:ctx.close()
if __name__=='__main__':
 round=sys.argv[1] if len(sys.argv)>1 else 'diagnostic'
 if round=='confirmation':
  widths[:]=[375,414,360,820,1024,1536,1600,1920,430,1280]
  heights[:]=[812,896,780,1180,600,864,900,1080,932,800]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  verify_scene_portals(browser)
  verify_mobile_zoom_and_fullscreen(browser)
  verify_fullscreen_geometry(browser)
  for i in range(10):
   for fn in [run_guest,run_teacher]:
    r=fn(browser,i,round);records.append(r);print(r['role'],i,r['technical'],r['errors'],flush=True)
  browser.close()
 (out/f'qa-{round}.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
 print('MEANS',[(role,sum(r['navigation'] for r in records if r['role']==role)/10,sum(r['technical'] for r in records if r['role']==role)/10) for role in ['docente','visitante/apresentação']])

 if any(r['errors'] for r in records):sys.exit(1)

