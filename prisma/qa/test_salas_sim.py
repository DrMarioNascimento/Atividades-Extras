"""Jogos de sala do Prisma no próprio simulador de aula de cada um (telão, painel do professor e turma simulada):
partida inteira com o piloto automático, medindo em todas as telas rolagem lateral, letra abaixo de 12 px,
controle abaixo de 44 px e erro de página. Uso: CHROME=... python test_salas_sim.py [jogo ...]
Não usa Firebase nem conta Google. Não mede som, câmera, aparelho físico nem latência real."""
import os,sys,time,json,subprocess,socket
from pathlib import Path
from playwright.sync_api import sync_playwright
RAIZ=Path(__file__).resolve().parents[2];CHROME=os.getenv('CHROME');PORTA=8791
MEDE="""()=>{const o={peq:{},baixo:{},larg:document.documentElement.scrollWidth<=innerWidth+1};for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('svg')||e.closest('[inert]')||e.closest('[hidden]')||e.closest('[aria-hidden=true]')||e.closest('.modal-overlay:not(.active)'))continue;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity<.05)continue;const r=e.getBoundingClientRect();if(r.width<1||r.bottom<0||r.top>innerHeight+2000)continue;if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim().length>1)){const s=parseFloat(cs.fontSize);if(s<11.95){const k=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.split(' ')[0]:'')+' '+s.toFixed(1)+'px';o.peq[k]=(o.peq[k]||0)+1}}if(['BUTTON','SELECT','A','SUMMARY'].includes(e.tagName)||(e.tagName==='INPUT'&&!['checkbox','radio','hidden','range'].includes(e.type))){if(r.height<43.5||r.width<43.5){const k=(e.id?'#'+e.id+' ':'')+'«'+(e.textContent.trim().replace(/\\s+/g,' ').slice(0,20)||e.type)+'» '+Math.round(r.width)+'×'+Math.round(r.height);o.baixo[k]=1}}}return o}"""
FIM=['PERCURSO CONCLUÍDO','Exportar relatório','TEMPO REGULAMENTAR','Exportar CSV','Nova partida','Campeã','Campeão','Classificação final','Resultado final','Partida encerrada','Baixar relatório','Osso concluído','Missão final concluída']
def var(nome,pasta):return dict(nome=nome,url=f'fisiologia/{pasta}/simulador/',passos=[('clica','Só o Professor tem'),('sel','#n','2'),('sel','#preset','Rápido'),('sel','#auto','Automático'),('clica','Criar sala'),('clica','Liberar entrada'),('turma',8,60),('espera',9000),('clica','Sortear times'),('fim',FIM,420)],durante=['Iniciar eleição','Iniciar encenação'])
JOGOS={
 'ion-race':dict(nome='Íon Race',url='fisiologia/ion-race/simulador/',passos=[('clica','Só o Professor tem a chave'),('sel','#count','8'),('sel','#auto','1'),('clica','Criar sala'),('clica','Liberar entrada'),('turma',8,60),('espera',9000),('clica','Sortear partículas'),('clica','Iniciar partida'),('fim',FIM,420)]),
 'var-coracao':var('VAR do Coração','var-coracao'),'var-folego':var('VAR do Fôlego','var-folego'),'var-musculo':var('VAR do Músculo','var-musculo'),
 'chaveamento':dict(nome='Chaveamento Muscular',url='fisiologia/chaveamento-muscular/simulador/',passos=[('clica','Só o Professor tem'),('clica','Criar sala'),('clica','Liberar entrada'),('turma',8,60),('espera',9000),('clica','Sortear equipes'),('clica','Iniciar campeonato'),('fim',FIM,150)],durante=['Sim, ir agora','Continuar','Encerrar esta fase','Próxim','Avançar','Revelar','Iniciar'],parcial='o campeonato dura até 25 min; aqui roda só o começo'),
 'osteon':dict(nome='OSTEON',url='fisiologia/construa-o-osso/simulador/',passos=[('clica','Criar sala'),('turma',6,60),('espera',9000),('clica','Sortear equipes'),('clica','Iniciar partida'),('fim',FIM,420)],durante=['Resolver rodada','Próxima','Continuar','Avançar','Seguir','Ver resultado','Confirmar','Iniciar'],parcial='percurso de 5 missões; o teste chega à quinta e para pelo tempo'),
}
LABS=['Operacao-Alveolo-Seguro-Lab','Operacao-Circuito-Fechado-Lab','Operacao-Fick-em-Campo-Lab','Operacao-Matriz-Ossea-Lab','Operacao-digestao-Lab','Operacao-eixos-Lab','Operacao-linfa-Lab','Operacao-pele-Lab','Operacao-repro-Lab','Operacao-rim-Lab','Operacao-snc-Lab','Operacao-snp-Lab','Operacao-temperatura-Lab','Operacao-Fisiologia-Celular-Fase-1','Operacao-Fisiologia-Celular-Fase-2','Operacao-Sistema-Muscular']
for _l in LABS:JOGOS['op-'+_l.replace('Operacao-','').replace('-Lab','').lower()]=dict(nome='Operação '+_l.replace('Operacao-','').replace('-Lab','').replace('-',' '),url='fisiologia/simulador/?lab='+_l,passos=[('talvez','Liberar entrada'),('turma',3,25),('talvez','Iniciar'),('fim',['MISSÃO CUMPRIDA','Sucesso Total','Missão Concluída'],40)],parcial='só o começo da missão; os robôs não resolvem os cadeados')
def serve():
    s=socket.socket()
    if s.connect_ex(('127.0.0.1',PORTA))!=0:subprocess.Popen([sys.executable,'-m','http.server',str(PORTA)],cwd=RAIZ,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
    s.close()
def roda(br,chave,J,detalhe=False):
    pg=br.new_context(viewport={'width':1366,'height':768}).new_page();erros=[];pg.on('pageerror',lambda e:erros.append(str(e)[:140]));avisos=[];pg.on('dialog',lambda d:(avisos.append(d.message[:80]),d.accept()))
    pg.goto(f'http://127.0.0.1:{PORTA}/'+J['url']);pg.wait_for_timeout(2500);pf=pg.frame(name='prof');ach={};vistas=0;log=[]
    def papel(f):
        if f==pg.main_frame:return 'simulador'
        return 'telão' if f.name=='telao' else 'professor' if f.name=='prof' else 'aluno'
    def mede(rot):
        nonlocal vistas
        for f in pg.frames:
            if f.url in('','about:blank'):continue
            try:m=f.evaluate(MEDE)
            except Exception:continue
            if papel(f)=='simulador':continue
            vistas+=1;pp=papel(f)
            if not m['larg']:ach.setdefault(f'{pp}: rolagem lateral',set()).add(rot)
            for k in m['peq']:ach.setdefault(f'{pp}: letra pequena {k}',set()).add(rot)
            for k in m['baixo']:ach.setdefault(f'{pp}: controle baixo {k}',set()).add(rot)
    def texto():return pf.evaluate("document.body.innerText.replace(/\\s+/g,' ')")
    mede('entrada');ok=True
    for p in J['passos']:
        try:
            if p[0]=='clica':
                alvo=pf.locator('button:visible,a:visible,summary:visible,label:visible').filter(has_text=p[1]).first if not p[1].startswith('#') else pf.locator(p[1]).first
                alvo.click(timeout=p[2]*1000 if len(p)>2 else 8000);pg.wait_for_timeout(900);mede('depois de «'+p[1]+'»')
            elif p[0]=='talvez':
                try:
                    pf.locator('button:visible,a:visible').filter(has_text=p[1]).first.click(timeout=2500);pg.wait_for_timeout(900);mede('depois de «'+p[1]+'»')
                except Exception:pass
            elif p[0]=='sel':pf.locator(p[1]).select_option(p[2]);pg.wait_for_timeout(200)
            elif p[0]=='espera':pg.wait_for_timeout(p[1]);mede('espera')
            elif p[0]=='turma':
                t=time.time()
                while pg.locator('#phones iframe').count()<p[1] and time.time()-t<p[2]:pg.wait_for_timeout(500)
                mede('turma entrou');log.append(f"turma: {pg.locator('#phones iframe').count()} celulares")
            elif p[0]=='fim':
                t=time.time();n=0;achou=False
                while time.time()-t<p[2]:
                    pg.wait_for_timeout(2500);n+=1
                    if n%4==0:mede('partida em curso')
                    for extra in J.get('durante',[]):
                        try:
                            b=pf.locator('button:visible,a:visible').filter(has_text=extra).first
                            if b.is_visible() and b.is_enabled():b.click(timeout=1500);pg.wait_for_timeout(500)
                        except Exception:pass
                    tx=texto()
                    if any(x in tx for x in p[1]):achou=True;break
                mede('fim da partida');log.append('painel no fim: '+texto()[:150]);log.append('fim da partida: '+('chegou' if achou else ('parcial, '+J['parcial']) if J.get('parcial') else 'NÃO chegou em %d s'%p[2]));ok=ok and (achou or bool(J.get('parcial')))
        except Exception as e:
            ok=False;log.append(f'passo {p[:2]} falhou: {str(e)[:110]} · painel: {texto()[:200]}');break
    pg.close();return dict(ok=ok,log=log,erros=erros,avisos=avisos,vistas=vistas,ach={k:sorted(v) for k,v in ach.items()})
if __name__=='__main__':
    serve();quais=sys.argv[1:] or list(JOGOS);ruim=0
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
        for k in quais:
            r=roda(br,k,JOGOS[k]);print(f"\n== {JOGOS[k]['nome']}: {('percurso parcial' if JOGOS[k].get('parcial') else 'partida completa') if r['ok'] else 'NÃO completou'} · {r['vistas']} telas medidas · erros de página: {r['erros'][:2] or 'nenhum'}")
            for l in r['log']:print('  ',l)
            for a,onde in sorted(r['ach'].items()):print('   ACHADO',a,'· em:',onde[0],f'(+{len(onde)-1})' if len(onde)>1 else '')
            if not r['ok'] or r['erros'] or r['ach']:ruim+=1
        br.close()
    print('\ntudo ok' if not ruim else f'\n{ruim} jogo(s) com achado');sys.exit(1 if ruim else 0)
