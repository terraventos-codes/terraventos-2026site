"""Interior do Raio-X em inglês (public/app/traduz.js + public/app/dados/idi-en.json).
Entra como convidado aprovado no servidor_teste.mjs, com o navegador em inglês, passa pelo início, por vários terrenos,
por Preços, Simulador e Leis, e confere que as telas principais saem em inglês e que em português nada muda.
python3 tools/raio-x/teste_idioma.py                  A última linha precisa ser [].
python3 tools/raio-x/teste_idioma.py --lista f.json   Grava em f.json, por página, os textos que apareceram sem tradução.
python3 tools/raio-x/teste_idioma.py --fotos pasta    Guarda imagens do início, do resultado, de Preços e do Simulador em inglês."""
import os,sys,json,re,subprocess,urllib.request,time
from playwright.sync_api import sync_playwright
GSK='tv-raiox-sessao';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');P=8163;B=f'http://127.0.0.1:{P}';F=[]
LISTA=sys.argv[sys.argv.index('--lista')+1] if '--lista' in sys.argv else None
FOTO=sys.argv[sys.argv.index('--fotos')+1] if '--fotos' in sys.argv else None   # pasta para guardar imagens das telas em inglês
foto=lambda pg,n:FOTO and pg.screenshot(path=os.path.join(FOTO,n+'.png'))
sv=subprocess.Popen(['node',R+'/tools/raio-x/servidor_teste.mjs',str(P)],stdout=subprocess.PIPE,text=True);sv.stdout.readline()
get=lambda p:json.load(urllib.request.urlopen(B+p))
def api(a,ip='1.1.1.1',**d):
    r=urllib.request.Request(B+'/api/conta',json.dumps({'a':a,**d}).encode(),{'Content-Type':'application/json','x-forwarded-for':ip})
    try:
        with urllib.request.urlopen(r) as x:return x.status,json.load(x)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
def cod(para):
    for _ in range(20):
        c=[re.match(r'\d{6}',m['subject']).group() for m in get('/__emails') if m['to'][0]['email']==para and re.match(r'\d{6}',m['subject'])]
        if c:return c[-1]
        time.sleep(.3)
def ok(c,m):
    print('ok   ' if c else 'FALHA',m)
    if not c:F.append(m)
PONTOS={'Marinha':(-40.570112,-2.842230),'Xavier':(-41.065697,-2.896153),'Bitupita':(-41.26758,-2.88881),'Curimas':(-41.222,-2.897),'Tatajuba vila':(-40.682,-2.862),'Guriu':(-40.590,-2.852),'Prea':(-40.40605,-2.8196),'Barrinha lote':(-40.356128,-2.810398),'Castelhano':(-40.337,-2.811),'Prea praia':(-40.4115,-2.8135),'Carrapateiras':(-40.312,-2.818),'Guajiru':(-39.915,-2.888),'Icaraizinho':(-39.647,-3.026)}
def anel(lon,lat,m=30):
    d=m/111000/2;return ';'.join(f'{x:.6f},{y:.6f}' for x,y in ((lon-d,lat-d),(lon+d,lat-d),(lon+d,lat+d),(lon-d,lat+d)))
try:
    C=dict(nome='Ingrid Teste',email='ingrid@exemplo.com',fone='+46 70 123 45 67',rede='@ingrid.teste',perfil='comprador',q=dict(onde=['prea'],tipo='terreno',valor='de500a1',doc='matricula'),aceite=True)
    ok(api('cadastro',**C)[1]=={'ok':True},'cadastro da convidada')
    tk=api('entrar',email=C['email'],codigo=cod(C['email']))[1]['t']
    api('codigo',ip='3.3.3.3',email='admin@teste.dev');ta=api('entrar',email='admin@teste.dev',codigo=cod('admin@teste.dev'))[1]['t']
    uid=[v for k,v in get('/__cofre').items() if k.startswith('u/') and v.get('email')==C['email']][0]['id']
    ok(api('adm_muda',t=ta,id=uid,o='aprovar')[0]==200,'aprovada')
    er=[];falta={}
    def rx(r):
        if r.request.method=='POST':return r.fulfill(json={'erro':'sem_lista'})
        r.fulfill(json={'erro':'sem_coordenada'} if 'a=mapa' in r.request.url else {'car':[],'emb':[]})
    def tenta(pg,*passos):
        for s in passos:
            try:
                if isinstance(s,str):pg.click(s,timeout=1500)
                else:s()
                pg.wait_for_timeout(250)
            except Exception:pass
    def colhe(pg,onde):
        falta.setdefault(onde,set()).update(pg.evaluate("window.Tradutor?Tradutor.faltam():[]"))
    def abre(pg,u,espera=1200):
        pg.goto(B+u);pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000);pg.wait_for_timeout(espera)
    with sync_playwright() as p:
        b=p.chromium.launch();est=None
        for lingua in ('en-US','pt-BR'):
            c=b.new_context(viewport={'width':1366,'height':850},locale=lingua,storage_state=est) if est else b.new_context(viewport={'width':1366,'height':850},locale=lingua)
            pg=c.new_page();pg.on('pageerror',lambda e,n=lingua:er.append(f'{n}: {e}'));pg.route('**/api/raiox**',rx);pg.route('**/api/vigia**',lambda r:r.fulfill(json={'ultima':'2026-12-25T12:00:00Z','fontes':14,'mudaram':0,'fora':0}));pg.route('**nominatim**',lambda r:r.fulfill(json=[]))
            pg.goto(B+'/app/')
            if not est:
                pg.wait_for_selector('#ctE');pg.evaluate("t=>localStorage.setItem(GSK,t)".replace('GSK',json.dumps(GSK)),tk);pg.reload()
                pg.wait_for_selector('#termo .te-ok',timeout=20000);pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000);est=c.storage_state()
            pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000);pg.wait_for_selector('#topCar button',timeout=20000);pg.wait_for_timeout(1500)
            if lingua=='pt-BR':
                ok(pg.get_attribute('#q','placeholder')=='Cole um link, coordenada ou lugar' and pg.evaluate("Tradutor.ativo")==False,'em português nada é trocado')
                abre(pg,'/app/precos/');ok('Preços' in pg.inner_text('.abas'),'menu em português')
                continue
            ok(pg.evaluate("Tradutor.ativo") and pg.evaluate("document.documentElement.style.visibility")=='','inglês: tradutor ligado e página visível')
            ok(pg.get_attribute('#q','placeholder')=='Paste a link, coordinates or a place','inglês: campo de busca')
            ok('Prices' in pg.inner_text('.abas') and 'Preços' not in pg.inner_text('.abas'),'inglês: menu do topo')
            ok(pg.inner_text('#btTopMapa').strip()=='Top picks','inglês: botão Top picks')
            tenta(pg,'#btCamadas','#btCamadas','#btMenu','#menu [data-faz=fontes]','#fontes .sel-x','#btMenu','#mnParceria','#parceria [data-x]','[data-faz=ajuda]','#ajuda .sel-x','#filtros summary','#btTopMapa',lambda:pg.fill('#q','castelhano'),lambda:pg.fill('#q',''))
            colhe(pg,'inicio');foto(pg,'inicio')
            abre(pg,'/app/?tour=1');tenta(pg,*['.tour [data-t=mais]']*7);ok(pg.evaluate("localStorage.getItem('tv-raiox-tour')")is not None,'inglês: tour vai até o fim');colhe(pg,'inicio')
            for nome,(lon,lat) in PONTOS.items():
                pg.goto('about:blank');pg.goto(B+'/app/#c='+anel(lon,lat)+'&n='+nome.replace(' ','%20'))
                try:pg.wait_for_selector('#res .veredito, #res h2, #res h3',timeout=25000)
                except Exception:er.append('sem resultado: '+nome)
                pg.wait_for_timeout(1500)
                if nome=='Prea':
                    foto(pg,'resultado');tx=pg.inner_text('#res');ok(not re.search(r'\b(pontos? para conferir|Nada crítico|Pontos positivos|O que pedir)\b',tx),'inglês: resultado sem os títulos em português')
                colhe(pg,'resultado')
            abre(pg,'/app/precos/');ok('asking price' in pg.inner_text('main').lower(),'inglês: Preços')
            tenta(pg,lambda:pg.fill('#cPreco','900000'),lambda:pg.fill('#cArea','1000'),'#consV',lambda:pg.select_option('#fVila',index=2),'#fLimpa');foto(pg,'precos');colhe(pg,'precos')
            for caso in ('terreno','airbnb','casa','bangalos','pousada'):
                abre(pg,f'/app/simulador/?c={caso}&v=Pre%C3%A1&p=900000&a=1000');tenta(pg,'[data-modo=pronto]','[data-modo=construir]','[data-visao=ano]','[data-visao=mes]');colhe(pg,'simulador')
            foto(pg,'simulador');ok('return' in pg.inner_text('main').lower(),'inglês: Simulador')
            for m in ('cruz','camocim','acarau','barroquinha','itarema','amontada','jijoca'):
                abre(pg,'/app/consulta/#'+m,800);colhe(pg,'leis')
            ok('Laws' in pg.inner_text('.abas'),'inglês: Leis')
        b.close()
    ok(not er,'sem erro de página '+str(er[:4]))
    tot=sorted(set().union(*falta.values())) if falta else []
    print('sem tradução:',{k:len(v) for k,v in falta.items()},'total',len(tot))
    if LISTA:json.dump({k:sorted(v) for k,v in falta.items()},open(LISTA,'w'),ensure_ascii=False,indent=0)
finally:
    sv.terminate()
print(F)
