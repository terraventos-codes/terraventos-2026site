"""Segurança do Raio-X. Três partes, tudo em 127.0.0.1 e sem senha:
 1. Navegador: texto que vem de fora (link, arquivo, busca, conta, painel) nunca pode virar HTML nem script. Cada entrada recebe uma
    carga com <img onerror>, <svg onload> e aspas; falha se algo executar ou se um elemento estranho nascer.
 2. Política de conteúdo (CSP): as páginas são servidas com o mesmo cabeçalho do vercel.json e o app inteiro tem de funcionar
    sem nenhuma recusa (mapa, fontes, leitura de KMZ, de PDF e de foto, painel).
 3. Servidor (tools/raio-x/servidor_teste.mjs): sessão por aparelho, limite de aparelhos, aviso de aparelho novo, exportação por conta,
    limites por endereço de rede e por conta.
python3 tools/raio-x/teste_seguranca.py   -> a última linha precisa ser []"""
import os,sys,re,json,io,time,zipfile,subprocess,http.server,threading,functools,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public')
REPO=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..')
CAB=json.load(open(os.path.join(REPO,'vercel.json')))['headers']
CSP=[h['value'] for b in CAB if b['source']=='/app' for h in b['headers'] if h['key']=='Content-Security-Policy'][0]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s):   # o mesmo cabeçalho que o Vercel manda: nas páginas e scripts do app, não nos PDFs das leis nem nos dados
        if s.path.startswith('/app') and not re.match(r'/app/(leis|dados)/',s.path):s.send_header('Content-Security-Policy',CSP)
        super().end_headers()
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8131),functools.partial(H,directory=RAIZ));threading.Thread(target=sv.serve_forever,daemon=True).start()
B='http://127.0.0.1:8131';F=[]
X='"><img src=x onerror="window.__xss=1"><svg onload="window.__xss=1"></svg>\'<b id=xssb>x</b>'
def ok(c,m):
    print('ok   ' if c else 'FALHA',m)
    if not c:F.append(m)
LIMPO="""()=>!window.__xss&&!document.querySelector('#xssb,img[src="x"],svg[onload]')"""
EU={'id':'teste','nome':'Maria '+X,'email':'teste@exemplo.com','fone':X,'perfil':'comprador','status':'aprovado','admin':True,'exporta':True,'aparelhos':6,'cod':'TESTE1','ind':{'cad':0,'apr':0}}
U=lambda i:{'id':'%032x'%i,'nome':X,'email':'a%d@exemplo.com'%i,'fone':X,'busca':X,'sinais':[{'em':'2026-12-27T10:00:00Z','t':'analise','mun':X,'vila':X,'area':1000,'lat':-2.8,'lon':-40.4,'tit':X}],'rede':'https://www.instagram.com/x','perfil':X,'status':['pendente','aprovado','recusado'][i%3],'cod':'ABC234','ref':X,'ind':{'cad':0,'apr':0},'lang':'pt','criado':'2026-12-27T10:00:00Z','confirmado':None,'aprovado':None,'ultimo':None,'visitas':3,'admin':False}
REG={'em':'2026-12-27T10:00:00Z','tipo':'comprar','de':{'id':'x','nome':X,'email':'b@exemplo.com','fone':X,'perfil':'comprador','cod':'ABC234','ref':X},'terreno':{'mun':X,'vila':X,'area':1,'lat':-2.8,'lon':-40.4,'tit':X},'obs':X,'status':'novo','quem':{'nome':X,'fone':X},'onde':X,'valor':'ate500','doc':'posse'}
REC=[]
def conta(r):
    a=(r.request.post_data_json or {}).get('a')
    if a=='recado':REC.append(r.request.post_data_json);return r.fulfill(json={'ok':True})
    if a=='adm_lista':return r.fulfill(json={'recados':[{'id':'20261227100000-1','em':'2026-12-27T10:00:00Z','tipo':'erro','texto':X,'nota':None,'pg':X,'tela':X,'nav':X,'nome':X,'email':'d@exemplo.com'},{'id':'20261227100000-2','em':'2026-12-27T10:00:00Z','tipo':'nota','texto':'','nota':3}],'vigia':{'ultima':'2026-12-25T12:00:00Z','itens':[{'id':X,'n':X,'u':'https://exemplo.com','manual':False,'visto':None,'mudou':'2026-12-25T12:00:00Z','pendente':True,'falhas':3,'erro':X,'novo':[X]}]},'laudos':[{'em':'2026-12-27T10:00:00Z','nome':X,'email':'c@exemplo.com','fone':X,'obs':X,'terreno':{'nome':X,'mun':X,'area':1,'tit':X,'lat':-2.8,'lon':-40.4},'mapa':'https://www.google.com/maps'}],'contatos':[REG],'indicacoes':[{**REG,'tipo':'indica_cliente'}],'usuarios':[U(1),U(2),U(3)],'equipe':[{'email':X,'visitas':1,'ultimo':None}]})
    r.fulfill(json={'ok':True,'eu':EU})
def kmz(nome):
    k=f'<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name><![CDATA[{X}]]></name><Placemark><name><![CDATA[{X}]]></name><description><![CDATA[{X}]]></description><Polygon><outerBoundaryIs><LinearRing><coordinates>-40.4063,-2.8198,0 -40.4059,-2.8198,0 -40.4059,-2.8194,0 -40.4063,-2.8194,0 -40.4063,-2.8198,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>'
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w') as z:z.writestr('doc.kml',k)
    return {'name':nome,'mimeType':'application/vnd.google-earth.kmz','buffer':b.getvalue()}
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1280,'height':800},locale='pt-BR');pg=c.new_page();csp=[]
    c.add_init_script("window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))")
    pg.on('console',lambda m:csp.append(m.text[:160]) if 'Content Security Policy' in m.text or 'Refused to' in m.text else None)
    pg.on('dialog',lambda d:(None if re.match(r'(Apagar|Recusar|Bloquear|Desconectar) ',d.message) else F.append('abriu um diálogo: '+d.message[:60]),d.dismiss()))
    pg.route('**/api/raiox**',lambda r:r.fulfill(json={'erro':'sem_lista'}) if r.request.method=='POST' else r.fulfill(json={'erro':'sem_coordenada'} if 'a=mapa' in r.request.url else {'car':[],'emb':[]}))
    pg.route('**/api/vigia**',lambda r:r.fulfill(json={'ultima':X,'fontes':X,'mudaram':X,'fora':X}))
    pg.route('**nominatim**',lambda r:r.fulfill(json=[{'display_name':X+', Cruz, Ceará','name':X,'lat':'-2.82','lon':'-40.40','type':X,'address':{'village':X,'city':X,'state':X}}]))
    pg.route('**/api/conta',conta)
    pg.goto(B+'/app/');pg.wait_for_selector('#ctEquipe');pg.evaluate("localStorage.setItem('tv-raiox-sessao','teste')");pg.reload();pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000)
    def abre(u,espera=None):
        pg.goto(B+u);pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000)
        if espera:pg.wait_for_selector(espera,timeout=45000)
        pg.wait_for_timeout(700)
    q=urllib.parse.quote(X,safe='')
    abre('/app/');pg.click('#btMenu');pg.wait_for_timeout(200);pg.click('#ctMenu');pg.wait_for_timeout(600);ok(pg.evaluate(LIMPO),'nome e telefone da conta no menu e em "Minha conta"')
    abre('/app/?ref='+q+'#p=-2.8196,-40.4061&n='+q,'#res .verd');ok(pg.evaluate(LIMPO) and 'onerror' in pg.inner_text('#res'),'nome do terreno vindo do link aparece como texto')
    abre('/app/');pg.set_input_files('#arquivo' if pg.locator('#arquivo').count() else 'input[type=file]',kmz(X.replace('/','')+'.kmz'));pg.wait_for_selector('#res .verd',timeout=45000);pg.wait_for_timeout(700);ok(pg.evaluate(LIMPO),'KMZ com nome de arquivo, nome do terreno e descrição maliciosos')
    abre('/app/');pg.fill('#q','castelhano praia');pg.wait_for_timeout(600);pg.press('#q','Enter');pg.wait_for_timeout(1500);ok(pg.evaluate(LIMPO),'resposta da busca de endereço')
    pg.fill('#q',X);pg.press('#q','Enter');pg.wait_for_timeout(1200);ok(pg.evaluate(LIMPO),'texto digitado na busca')
    abre('/app/precos/?t='+q+'&v='+q+'&p='+q+'&a='+q);ok(pg.evaluate(LIMPO),'parâmetros do endereço em Preços')
    abre('/app/simulador/?c='+q+'&v='+q+'&p='+q+'&a='+q);ok(pg.evaluate(LIMPO),'parâmetros do endereço no Simulador')
    abre('/app/consulta/#'+q);
    cx=pg.locator('input[type=search],input[type=text]').first
    if cx.count():cx.fill(X);pg.wait_for_timeout(900)
    ok(pg.evaluate(LIMPO),'endereço e busca nas Leis')
    pg.goto(B+'/app/admin/');pg.wait_for_timeout(2500);ok(pg.evaluate(LIMPO),'painel de acessos com nomes, recados e fontes maliciosos');ok('onerror' in pg.inner_text('body'),'painel mostrou os dados (como texto)')
    for bt in pg.locator('button:visible').all()[:40]:
        try:
            if bt.inner_text().strip().lower() in ('apagar','recusar','bloquear','aprovar','sair'):continue
            bt.click(timeout=500);pg.wait_for_timeout(60)
        except Exception:pass
    ok(pg.evaluate(LIMPO),'painel depois de abrir as abas e listas')
    # ---- ajuda e feedback
    abre('/app/#p=-2.8196,-40.4061&n=Teste%203','#res .verd')
    ok(pg.locator('#res .opina').count()==1,'depois do resultado o app pergunta se ajudou')
    pg.click('#res .opina [data-n="2"]');pg.wait_for_timeout(400);pg.fill('#opTx','Faltou dizer '+X);pg.click('#res .op-f [type=submit]');pg.wait_for_timeout(500)
    pg.click('[data-faz=ajuda]');pg.click('#ajuda [data-fb=erro]');pg.fill('#ajTx','O botão não respondeu '+X);pg.click('#ajuda .aj-f [type=submit]');pg.wait_for_timeout(600)
    ok(pg.evaluate(LIMPO) and 'Recebido' in pg.inner_text('#ajuda .aj-s'),'ajuda: relato de problema enviado e confirmado na tela')
    ok([(x['tipo'],x.get('nota'),bool(x.get('texto')),x.get('segue',False)) for x in REC]==[('nota',2,False,False),('nota',2,True,True),('erro',None,True,False)],'ajuda: vão a nota, o comentário da nota e o relato '+str([(x['tipo'],x.get('nota')) for x in REC]))
    ok(all(x['pg']=='/app/' and '-2.8196' not in json.dumps(x) for x in REC),'ajuda: vai só o caminho da página, nunca a localização do terreno')
    pg.keyboard.press('Escape');abre('/app/#p=-2.8196,-40.4061&n=Teste%204','#res .verd')
    ok(pg.locator('#res .opina').count()==0,'quem já respondeu não é perguntado de novo por 14 dias')
    ok(pg.locator('#menu #mnAjuda').count()==1,'menu tem "Ajuda e feedback"')
    # ---- 2. política de conteúdo: o app inteiro sem nenhuma recusa
    pg.unroute('**nominatim**')
    abre('/app/');pg.wait_for_selector('#topCar button',timeout=20000);pg.click('#btBase');pg.wait_for_timeout(2500);pg.click('#btBase');pg.click('#btCamadas');pg.wait_for_timeout(500)
    abre('/app/#p=-2.8196,-40.4061&n=Teste','#res .verd');    pg.evaluate("void(window.print=()=>{window.__imp=(window.__imp||0)+1})");pg.click('#pdf');pg.wait_for_timeout(1800)
    ok(pg.locator('#semExp[open]').count()==0 and pg.evaluate('window.__imp||0')==1,'conta com exportação liberada gera o PDF')
    EU['exporta']=False;abre('/app/');abre('/app/#p=-2.8196,-40.4061&n=Teste%202','#res .verd')
    pg.evaluate("void(window.print=()=>{window.__imp=(window.__imp||0)+1})");pg.click('#pdf');pg.wait_for_timeout(900)
    ok(pg.locator('#semExp[open]').count()==1 and pg.evaluate('window.__imp||0')==0,'conta sem exportação: PDF não sai e o app explica como pedir')
    pg.evaluate("document.querySelector('#semExp').close()");pg.click('#kml');pg.wait_for_timeout(400)
    ok(pg.locator('#semExp[open]').count()==1,'conta sem exportação: KML também não sai')
    ok(pg.evaluate("getComputedStyle(document.querySelector('#res'),'::after').backgroundImage").startswith('url(') and pg.evaluate("getComputedStyle(document.querySelector('#res')).userSelect")=='none','resultado leva a marca com o e-mail da conta e não deixa selecionar o texto')
    EU['exporta']=True
    lei=sorted([f for f in os.listdir(os.path.join(RAIZ,'app/leis')) if f.endswith('.pdf')],key=lambda f:os.path.getsize(os.path.join(RAIZ,'app/leis',f)))[0]
    abre('/app/');pg.set_input_files('#arq',os.path.join(RAIZ,'app/leis',lei));pg.wait_for_timeout(9000)
    abre('/app/');pg.set_input_files('#arq',os.path.join(RAIZ,'app/dados/mapa-prea-2022.jpg'));pg.wait_for_timeout(20000)
    for u in ('/app/precos/','/app/simulador/','/app/consulta/','/app/termos/','/app/admin/'):
        pg.goto(B+u);pg.wait_for_timeout(1800)
    # medição: sem código não faz nada; com código, só fala com o Google depois do aceite e sem levar a localização
    g=[];pg.on('request',lambda q:g.append(q.url) if 'google' in q.url and 'fonts.g' not in q.url else None)
    abre('/app/#p=-2.8196,-40.4061&n=Teste%205','#res .verd');ok(not g and pg.locator('#tvMedir').count()==0,'medição sem código: nenhum aviso e nenhum pedido ao Google')
    fonte=open(os.path.join(RAIZ,'medir.js')).read();assert fonte.count("const ID = '';")==1
    pg.route('**/medir.js',lambda r:r.fulfill(body=fonte.replace("const ID = '';","const ID = 'G-TESTE00000';"),content_type='text/javascript'))
    pg.route('**googletagmanager.com/**',lambda r:r.fulfill(body='',content_type='text/javascript'))
    abre('/app/precos/');abre('/app/#p=-2.8196,-40.4061&n=Teste%206','#res .verd');ok(pg.locator('#tvMedir').count()==1 and not g,'medição com código: pede antes e não chama o Google sem o aceite')
    pg.click('#tvMedir button >> nth=0');pg.wait_for_timeout(800)
    dl=json.dumps(pg.evaluate('JSON.parse(JSON.stringify(Array.from(window.dataLayer||[]).map(a=>Array.from(a))))'))
    ok(len(g)==1 and 'G-TESTE00000' in g[0] and '2.8196' not in dl and '/app/' in dl and '"app"' in dl,'medição aceita: carrega o Google e manda só o caminho da página, no grupo app')
    pg.unroute('**/medir.js')
    v=pg.evaluate('window.__csp||[]');ok(not csp and not v,'política de conteúdo: nenhuma recusa no app inteiro '+str((csp+v)[:4]))
    ok("'unsafe-inline'" not in CSP.split('script-src')[1].split(';')[0] and "'unsafe-eval'" not in CSP,'a política não aceita script embutido nem eval')
    b.close()
sv.shutdown()

# ---- 3. servidor: sessão por aparelho, exportação por conta e limites
P=8167;S=f'http://127.0.0.1:{P}'
nd=subprocess.Popen(['node',os.path.join(REPO,'tools/raio-x/servidor_teste.mjs'),str(P)],stdout=subprocess.PIPE,text=True);nd.stdout.readline()
get=lambda p:json.load(urllib.request.urlopen(S+p))
def api(a,ip='1.1.1.1',ua='Mozilla/5.0 (iPhone)',**d):
    r=urllib.request.Request(S+'/api/conta',json.dumps({'a':a,**d}).encode(),{'Content-Type':'application/json','x-forwarded-for':ip,'user-agent':ua})
    try:
        with urllib.request.urlopen(r) as x:return x.status,json.load(x)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
def cod(para):
    for _ in range(20):
        c=[re.match(r'\d{6}',m['subject']).group() for m in get('/__emails') if m['to'][0]['email']==para and re.match(r'\d{6}',m['subject'])]
        if c:return c[-1]
        time.sleep(.3)
def ficha(email):return [v for k,v in get('/__cofre').items() if k.startswith('u/') and v.get('email')==email][0]
def poe(email,**k):   # o servidor de teste deixa mexer no cofre: aqui só para pular a espera de um minuto entre códigos
    u=ficha(email);u.update(k);urllib.request.urlopen(urllib.request.Request(S+'/__cofre',json.dumps({'u/'+u['id']+'.json':u}).encode(),{'Content-Type':'application/json'},method='POST'))
try:
    E='ana@exemplo.com'
    api('cadastro',nome='Ana Teste',email=E,fone='(88) 98888-1111',rede='@ana.teste',perfil='comprador',q=dict(onde=['prea'],tipo='terreno'),aceite=True)
    st,r=api('entrar',email=E,codigo=cod(E),d='aparelho-celular-1');t1=r['t']
    ok(r['eu']['exporta'] is False and r['eu']['aparelhos']==2,'conta nova entra sem exportação e vale em 2 aparelhos')
    api('codigo',ip='3.3.3.3',email='admin@teste.dev');ta=api('entrar',email='admin@teste.dev',codigo=cod('admin@teste.dev'),d='aparelho-admin-01')[1]['t']
    uid=ficha(E)['id'];api('adm_muda',t=ta,id=uid,o='aprovar')
    ok(api('eu',t=t1)[1]['eu']['status']=='aprovado','sessão do primeiro aparelho vale')
    velha=t1.split('.')[0]
    def entra(d,ua='Mozilla/5.0 (Macintosh)'):
        poe(E,envios=[]);api('codigo',ip='4.4.4.4',email=E);return api('entrar',email=E,codigo=cod(E),d=d,ua=ua)[1]['t']
    n0=len([m for m in get('/__emails') if m['to'][0]['email']==E and 'Novo acesso' in m['subject']])
    t2=entra('aparelho-computador')
    n1=len([m for m in get('/__emails') if m['to'][0]['email']==E and 'Novo acesso' in m['subject']])
    ok(n1==n0+1,'aparelho novo: a dona da conta recebe o aviso por e-mail')
    ok(api('eu',t=t1)[0]==200 and api('eu',t=t2)[0]==200 and len(ficha(E)['sess'])==2,'dois aparelhos ao mesmo tempo')
    t1b=entra('aparelho-celular-1',ua='Mozilla/5.0 (iPhone)')
    ok(api('eu',t=t1)[0]==401 and api('eu',t=t1b)[0]==200 and api('eu',t=t2)[0]==200 and len(ficha(E)['sess'])==2,'o mesmo aparelho entrando de novo troca a sessão antiga, sem ocupar outra vaga')
    api('eu',t=t1b,v=1,pg='/app/');t3=entra('aparelho-do-amigo')
    st,r=api('eu',t=t2);ok(st==401 and r.get('motivo')=='outro_aparelho' and api('eu',t=t3)[0]==200 and api('eu',t=t1b)[0]==200,'terceiro aparelho desconecta o que estava parado há mais tempo')
    ok(api('sinal',t=t2,tipo='pesquisa')[0]==401,'sessão desconectada não faz mais nada')
    ok(api('sair',t=t3)[1]=={'ok':True} and api('eu',t=t3)[0]==401 and len(ficha(E)['sess'])==1,'sair apaga a sessão no servidor')
    ok(api('adm_muda',t=ta,id=uid,o='exporta_sim')[1]['usuario']['exporta'] is True and api('eu',t=t1b)[1]['eu']['exporta'] is True,'exportação liberada no painel vale para a conta')
    ok(api('adm_muda',t=t1b,id=uid,o='exporta_sim')[0]==403,'só administrador libera exportação')
    ok(api('adm_muda',t=ta,id=uid,o='encerrar')[0]==200 and api('eu',t=t1b)[0]==401,'administrador desconecta todos os aparelhos')
    p=ficha(E);ok(api('adm_lista',t=ta)[0]==200 and 'entradas30' in [x for x in api('adm_lista',t=ta)[1]['usuarios'] if x['email']==E][0],'painel mostra aparelhos e entradas')
    # entrada com Google (o servidor de teste assina credenciais com uma chave própria)
    gc=lambda email,**k:get('/__google?'+urllib.parse.urlencode({'email':email,**k}))['cred']
    G='gui@exemplo.com';ne=len(get('/__emails'))
    st,r=api('google',ip='2.2.2.2',cred=gc(G,nome='Gui Teste'),d='aparelho-gui-0001')
    ok(st==200 and r=={'erro':'sem_cadastro','email':G,'nome':'Gui Teste'},'Google sem cadastro: devolve e-mail e nome para completar o pedido')
    dados=dict(nome='Gui Teste',email=G,fone='(88) 97777-2222',rede='@gui.teste',perfil='comprador',q=dict(onde=['prea'],tipo='terreno'),aceite=True)
    st,r=api('cadastro',ip='2.2.2.2',g=gc(G),d='aparelho-gui-0001',**dados)
    ok(bool(r.get('t')) and r['eu']['status']=='pendente' and not [m for m in get('/__emails')[ne:] if m['to'][0]['email']==G],'cadastro com Google: entra direto, fica pendente e não manda código')
    st,r2=api('google',ip='2.2.2.2',cred=gc(G),d='aparelho-gui-0002')
    ok(bool(r2.get('t')) and api('eu',t=r2['t'])[0]==200 and len(ficha(G)['sess'])==2,'Google com cadastro: abre sessão, dentro do limite de aparelhos')
    ruins={'chave falsa':gc(G,falsa=1),'outro destinatário':gc(G,aud='outro.apps.googleusercontent.com'),'vencida':gc(G,vale=-120),'e-mail não verificado':gc(G,verificado=0),'outro emissor':gc(G,iss='https://exemplo.com'),'lixo':'a.b.c'}
    rr={k:api('google',ip='2.2.2.%d'%(3+i),cred=v) for i,(k,v) in enumerate(ruins.items())}
    ok(all(v[0]==401 and v[1]=={'erro':'google'} for v in rr.values()),'credencial do Google recusada: '+', '.join(k for k,v in rr.items() if v[0]==401))
    st,r=api('cadastro',ip='2.2.2.2',g=gc('outra@exemplo.com'),**{**dados,'email':'lia@exemplo.com','nome':'Lia Teste'})
    ok(r=={'ok':True},'cadastro com credencial de outro e-mail cai no código por e-mail')
    fx=re.search(r"ID_FIXO = '([^']*)'",open(os.path.join(REPO,'api/_google.js')).read()).group(1);fc=re.search(r"const GOOGLE_ID='([^']*)'",open(os.path.join(REPO,'public/app/conta.js')).read()).group(1)
    ok(fx==fc,'o ID do Google é o mesmo no servidor e no app')
    with sync_playwright() as p2:   # o mesmo caminho na tela de entrada, contra as funções de verdade
        b2=p2.chromium.launch();pg=b2.new_context(viewport={'width':390,'height':844},locale='pt-BR').new_page();gs=[];pg.route('**accounts.google.com/**',lambda r:(gs.append(r.request.url),r.abort()));pg.goto(S+'/app/');pg.wait_for_function('!!window.PortaGoogle',timeout=20000);pg.wait_for_selector('#ctEntrar:not([hidden])',timeout=15000);pg.wait_for_timeout(500)
        ok(len(gs)==1 and gs[0]=='https://accounts.google.com/gsi/client' and pg.locator('#ctG').get_attribute('hidden') is not None,'tela de entrada pede o botão ao Google; se o Google não responde, o botão fica escondido e o código por e-mail segue valendo')
        pg.evaluate('c=>{window.PortaGoogle(c)}',gc('nina@exemplo.com',nome='Nina Teste'));pg.wait_for_selector('#ctPedir:not([hidden])',timeout=15000)
        ok(pg.input_value('#ctM')=='nina@exemplo.com' and pg.input_value('#ctN')=='Nina Teste' and pg.evaluate("document.querySelector('#ctM').readOnly") and 'Google' in pg.inner_text('#ctPedir .ct-erro'),'tela: Google sem cadastro abre o pedido com e-mail e nome preenchidos')
        pg.fill('#ctF','(88) 96666-3333');pg.fill('#ctR','@nina.teste');pg.select_option('#ctQ','comprador');pg.wait_for_selector('#ctOnde input');pg.check('#ctOnde input >> nth=0');pg.select_option('#ctT',index=1);pg.check('#ctA');pg.click('#ctPedir button:not(.ct-lk)')
        pg.wait_for_function("!!localStorage.getItem('tv-raiox-sessao')",timeout=15000);pg.wait_for_timeout(600)
        ok(ficha('nina@exemplo.com')['status']=='pendente' and pg.locator('#ctEspera:not([hidden])').count()==1,'tela: pedido enviado com Google entra sem código e fica aguardando aprovação')
        b2.close()
    # ajuda e feedback no servidor
    ok(api('recado',tipo='erro',texto='oi')[0]==400 and api('recado',tipo='nota')[0]==400,'recado sem texto (ou nota sem valor) é recusado')
    ok(api('recado',tipo='ideia',texto='texto de robô',site='x')[1]=={'ok':True} and not [k for k in get('/__cofre') if k.startswith('fb/')],'recado de robô: finge que deu certo e não grava')
    poe(E,envios=[]);api('codigo',ip='6.6.6.6',email=E);tr=api('entrar',ip='6.6.6.6',email=E,codigo=cod(E),d='aparelho-celular-1')[1]['t']
    n0=len(get('/__emails'))
    ok(api('recado',t=tr,tipo='erro',texto='O mapa <b>não</b> abriu\nno celular',pg='/app/#p=-2.8,-40.4',tela='390x844')[1]=={'ok':True},'recado com conta é aceito')
    ok(api('recado',tipo='nota',nota=3)[1]=={'ok':True} and len(get('/__emails'))==n0+1,'nota sem texto é guardada sem e-mail; relato com texto avisa a equipe')
    fb=[v for k,v in get('/__cofre').items() if k.startswith('fb/')];rc=[x for x in fb if x['tipo']=='erro'][0]
    ok(len(fb)==2 and rc['email']==E and rc['pg']=='/app/' and '-40.4' not in json.dumps(rc),'recado guarda a conta e joga fora a localização que vier no endereço')
    ok('<' not in rc['texto'] and '\n' in rc['texto'],'recado guarda o texto sem marcação e com as quebras de linha')
    ok(api('adm_recado',t=tr,id=rc['id'])[0]==403 and len(api('adm_lista',t=ta)[1]['recados'])==2,'só administrador vê e resolve recados')
    ok(api('adm_recado',t=ta,id=rc['id'])[1]['recado']['feito']['por']=='admin@teste.dev' and api('adm_recado',t=ta,id=rc['id'],feito=False)[1]['recado']['feito'] is None and api('adm_recado',t=ta,id='../u/x')[0]==400,'administrador marca como resolvido e reabre')
    r=[api('recado',ip='9.9.9.9',tipo='ideia',texto='ideia número %d'%i)[0] for i in range(17)]
    ok(r.count(429)==2,'recados em série param no limite por endereço de rede')
    r=[api('codigo',ip='8.8.8.8',email='ninguem%d@exemplo.com'%i)[0] for i in range(33)]
    ok(r.count(429)>=2 and r[:30].count(429)==0,'pedidos de código em série param no limite por endereço de rede')
    poe(E,envios=[]);api('codigo',ip='5.5.5.5',email=E);c=cod(E);poe(E,erros={'d':time.strftime('%Y-%m-%d',time.gmtime()),'n':20})
    ok(api('entrar',ip='5.5.5.5',email=E,codigo=c)[1].get('erro')=='tentativas','conta com 20 códigos errados no dia só entra no dia seguinte')
finally:
    nd.terminate()
print(F)
