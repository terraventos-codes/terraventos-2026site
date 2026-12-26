"""Contas do Raio-X: cadastro, código por e-mail, aprovação, convite e painel.
Sobe o tools/raio-x/servidor_teste.mjs (funções de verdade, Supabase e Brevo de mentira, tudo em 127.0.0.1) e confere
primeiro o servidor e depois as telas, no celular e no computador. Nada sai para a internet.
python3 tools/raio-x/teste_conta.py        A última linha precisa ser [].
Com RAIOX_PORTA=<senha da equipe> confere também a entrada da equipe e o registro das visitas dela."""
import os,sys,json,re,time,subprocess,urllib.request,concurrent.futures as cf
from playwright.sync_api import sync_playwright
AQUI=os.path.dirname(os.path.abspath(__file__));B='http://127.0.0.1:8140';falhas=[]
def sobe():
    p=subprocess.Popen(['node',os.path.join(AQUI,'servidor_teste.mjs'),'8140'],stdout=subprocess.PIPE,text=True);p.stdout.readline();return p
def api(a,ip='1.1.1.1',**d):
    r=urllib.request.Request(B+'/api/conta',json.dumps({'a':a,**d}).encode(),{'Content-Type':'application/json','x-forwarded-for':ip})
    try:
        with urllib.request.urlopen(r) as x:return x.status,json.load(x)
    except urllib.error.HTTPError as e:return e.code,json.load(e)
get=lambda p:json.load(urllib.request.urlopen(B+p))
cod=lambda para:[re.match(r'\d{6}',m['subject']).group() for m in get('/__emails') if m['to'][0]['email']==para and re.match(r'\d{6}',m['subject'])][-1]
def ok(c,m):
    print(('ok   ' if c else 'FALHA'),m)
    if not c:falhas.append(m)

# ---------- 1. servidor ----------
sv=sobe()
ok(api('saude')[1]=={'cofre':True,'lista':True,'trava':True,'primeira':True,'email':True},'cofre grava, lê, lista e recusa arquivo repetido')
C=dict(nome='Maria da Silva',email='maria@exemplo.com',rede='@maria.silva',perfil='comprador',aceite=True)
ok(api('cadastro',**{**C,'nome':'M'})[1].get('erro')=='nome','nome curto')
ok(api('cadastro',**{**C,'rede':'https://golpe.com/x'})[1].get('erro')=='rede','rede de outro site recusada')
ok(api('cadastro',**{**C,'rede':'javascript:alert(1)'})[1].get('erro')=='rede','rede com script recusada')
ok(api('cadastro',**{**C,'aceite':False})[1].get('erro')=='aceite','sem aceite')
ok(api('cadastro',**{**C,'perfil':'equipe'})[1].get('erro')=='perfil','perfil equipe recusado')
ok(api('cadastro',**{**C,'site':'http://spam'})[1]=={'ok':True} and 'u/' not in ''.join(get('/__cofre')),'robô: finge que deu certo e não grava')
ok(api('codigo',email='maria@exemplo.com')[1].get('erro')=='sem_cadastro','código para e-mail sem cadastro')
ok(api('cadastro',**C)[1]=={'ok':True},'cadastro')
ok(api('cadastro',**C)[1].get('erro')=='espere','segundo pedido em menos de um minuto')
u=[v for k,v in get('/__cofre').items() if k.startswith('u/')][0]
ok(u['status']=='novo' and u['rede']=='https://www.instagram.com/maria.silva' and 'login' in u and len(u['cod'])==6,'ficha gravada: '+u['rede'])
c=cod('maria@exemplo.com');errado='000000' if c!='000000' else '111111'
with cf.ThreadPoolExecutor(30) as ex:r=list(ex.map(lambda i:api('entrar',email='maria@exemplo.com',codigo=errado)[1].get('erro'),range(30)))
ok(r.count('codigo')==5 and r.count('tentativas')==25,f'30 palpites ao mesmo tempo: {r.count("codigo")} conferidos, {r.count("tentativas")} barrados')
ok(api('entrar',email='maria@exemplo.com',codigo=c)[1].get('erro')=='tentativas','código certo depois de estourar as tentativas não entra')
# segunda pessoa, fluxo normal
D=dict(nome='João <b>Souza</b>',email='joao@exemplo.com',rede='linkedin.com/in/joao-souza?utm=x',perfil='advogado',aceite=True,ref=u['cod'])
ok(api('cadastro',ip='2.2.2.2',**D)[1]=={'ok':True},'cadastro com convite')
st,r=api('entrar',email='joao@exemplo.com',codigo=cod('joao@exemplo.com'));tj=r.get('t')
ok(bool(tj) and r['eu']['status']=='pendente' and '<' not in r['eu']['nome'],'entra e fica pendente; nome limpo: '+r['eu']['nome'])
ok(api('entrar',email='joao@exemplo.com',codigo=cod('joao@exemplo.com'))[1].get('erro')=='codigo','código não vale duas vezes')
ok(any(m['to'][0]['email']=='admin@teste.dev' and 'Novo pedido' in m['subject'] and '&lt;' not in m['subject'] for m in get('/__emails')),'administrador avisado por e-mail')
ok(api('eu',t=tj[:-2]+'ab')[0]==401 and api('eu',t='x.y')[0]==401,'sessão adulterada recusada')
ok(api('adm_lista',t=tj)[0]==403 and api('adm_muda',t=tj,id=u['id'],o='aprovar')[0]==403,'quem não é administrador não abre o painel')
ok(api('plano',t=tj)[0]==403 and api('adm_muda',t=tj,id=u['id'],o='pago')[0]==403,'as ações de plano e pagamento não existem mais')
ok(api('codigo',ip='3.3.3.3',email='admin@teste.dev')[1]=={'ok':True},'administrador pede código sem cadastro prévio')
st,r=api('entrar',email='admin@teste.dev',codigo=cod('admin@teste.dev'));ta=r['t'];ok(r['eu']['status']=='aprovado' and r['eu']['admin'],'administrador entra aprovado')
st,r=api('adm_lista',t=ta);ok(len(r['usuarios'])==3 and all('login' not in x and 'envios' not in x for x in r['usuarios']),'painel lista 3 cadastros sem dados de login')
jid=[x['id'] for x in r['usuarios'] if x['email']=='joao@exemplo.com'][0]
st,r=api('adm_muda',t=ta,id=jid,o='aprovar');ok(r['usuario']['status']=='aprovado','aprovar')
api('adm_muda',t=ta,id=jid,o='aprovar')
ok(sum('liberado' in m['subject'] for m in get('/__emails'))==1,'e-mail de liberação sai uma vez só')
ok(get('/__cofre')['u/'+u['id']+'.json']['ind']=={'cad':1,'apr':1},'convite contado para quem indicou')
st,r=api('eu',t=tj,v=1,pg='/app/',aceite='3|2026');ok(r['eu']['status']=='aprovado' and get('/__cofre')['u/'+jid+'.json']['visitas']==1,'visita contada')
ok(api('adm_muda',t=ta,id=jid,o='pago')[0]==400 and 'plano' not in api('eu',t=tj)[1]['eu'] and not any('plano' in m['subject'].lower() for m in get('/__emails')),'nem o administrador marca pagamento; a conta não fala de plano')
st,r=api('adm_muda',t=ta,id=jid,o='bloquear');ok(api('eu',t=tj)[1]['eu']['status']=='bloqueado','bloquear vale na hora')
st,r=api('adm_muda',t=ta,id=jid,o='apagar');ok(r.get('apagado')==jid and api('eu',t=tj)[0]==401 and not any(k.startswith('u/'+jid) for k in get('/__cofre')),'apagar cadastro encerra a sessão')
aid=[x['id'] for x in api('adm_lista',t=ta)[1]['usuarios'] if x['admin']][0]
ok(api('adm_muda',t=ta,id=aid,o='apagar')[0]==403 and api('adm_muda',t=ta,id=aid,o='bloquear')[0]==403,'administrador não é apagado nem bloqueado')
r=[api('cadastro',ip='9.9.9.9',**{**C,'email':f'x{i}@exemplo.com'})[0] for i in range(10)];ok(r.count(200)==8 and r.count(429)==2,'limite de 8 cadastros por dia no mesmo endereço')
# vigia das fontes: relê as páginas oficiais, compara com a leitura anterior e avisa
v=get('/api/vigia');ok(v.get('rodou') and v['lidas']==3 and v['mudou']==[] and len(v['fora_do_ar'])==1 and any(m['subject'].startswith('Vigia das fontes ligado: 3') for m in get('/__emails')),'vigia: primeira leitura guarda a referência e avisa que ligou')
v=get('/api/vigia');ok(v['mudou']==[] and get('/api/vigia?a=estado')['mudaram']==0,'vigia: página igual não vira alerta, mesmo com script diferente a cada carga')
get('/__lei-nova');v=get('/api/vigia');e=[m for m in get('/__emails') if m['subject'].startswith('Vigia das fontes: 1 mudou')]
ok(v['mudou']==['Leis de mentira'] and len(e)==1 and 'Lei 102/2026' in e[0]['htmlContent'] and 'Página fora do ar' in e[0]['htmlContent'],'vigia: lei nova na página vira alerta por e-mail, com o texto novo')
vg=api('adm_lista',t=ta)[1]['vigia'];p=[x for x in vg['itens'] if x['pendente']]
ok(len(p)==1 and p[0]['novo']==['Lei 102/2026 - Zoneamento ambiental novo'] and get('/api/vigia?a=estado')=={'ultima':vg['ultima'],'fontes':4,'mudaram':1,'fora':1},'vigia: painel e resumo público mostram a fonte que mudou')
ok(api('adm_vigia',t=tj,id='leis')[0]!=200 and api('adm_vigia',t=ta,id='leis')[1]=={'ok':True} and get('/api/vigia?a=estado')['mudaram']==0,'vigia: só o administrador marca a fonte como revisada')
# pedido de laudo ao advogado recomendado
L=dict(nome='Carla Mendes',email='carla@exemplo.com',fone='(85) 99999-0000 <x>',obs='Só tem posse. Dá para regularizar?',aceite=True,terreno=dict(nome='lote <b>',mun='Cruz',area=1250.4,tit='Atenção',lat=-2.8196,lon=-40.40605))
ok(api('laudo',**{**L,'aceite':False})[1].get('erro')=='aceite' and api('laudo',**{**L,'nome':'C'})[1].get('erro')=='nome' and api('laudo',**{**L,'email':'x'})[1].get('erro')=='email_invalido','laudo: valida nome, e-mail e autorização')
ok(api('laudo',**{**L,'terreno':{'lat':48.85,'lon':2.35}})[1].get('erro')=='terreno','laudo: terreno fora do Ceará é recusado')
ok(api('laudo',ip='7.7.7.7',**L)[1]=={'ok':True,'avisado':True},'laudo: pedido aceito sem precisar de conta')
pd=[v for k,v in get('/__cofre').items() if k.startswith('p/')];ml=[m for m in get('/__emails') if m['subject'].startswith('Pedido de laudo')]
ok(len(pd)==1 and pd[0]['terreno']['area']==1250 and '<' not in pd[0]['fone']+pd[0]['terreno']['nome'] and pd[0]['mapa'].endswith('query=-2.8196,-40.40605'),'laudo: fica salvo no cofre, com os campos limpos')
ok(len(ml)==1 and ml[0]['to'][0]['email']=='admin@teste.dev' and ml[0]['replyTo']['email']=='carla@exemplo.com' and 'Cruz' in ml[0]['subject'] and 'regularizar' in ml[0]['textContent'],'laudo: e-mail para a equipe, com resposta direto para quem pediu')
ok(api('adm_lista',t=ta)[1]['laudos'][0]['nome']=='Carla Mendes' and api('adm_lista',t=tj)[0]!=200,'laudo: aparece só no painel do administrador')
r=[api('laudo',ip='8.8.8.8',**L)[0] for i in range(12)];ok(r.count(200)==10 and r.count(429)==2,'laudo: limite de 10 pedidos por dia no mesmo endereço')
sv.kill();sv.wait()

# ---------- 2. telas ----------
sv=sobe();er=[];S=os.environ.get('RAIOX_PORTA');FOTO=os.environ.get('RAIOX_FOTOS')
with sync_playwright() as p:
    b=p.chromium.launch()
    def nova(w,h,toque=False,lingua='pt-BR'):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=toque,is_mobile=toque,locale=lingua,permissions=['clipboard-read','clipboard-write']);pg=c.new_page();pg.on('pageerror',lambda e:er.append(str(e)))
        pg.on('dialog',lambda d:d.accept());pg.route('**nominatim**',lambda r:r.fulfill(json=[]));return pg
    foto=lambda pg,n:FOTO and pg.screenshot(path=f'{FOTO}/{n}.png')
    def entra(pg,email):
        pg.fill('#ctE',email);pg.click('#ctEntrar button:not(.ct-lk)');pg.wait_for_selector('#ctC');pg.fill('#ctC',cod(email));pg.click('#ctCod button:not(.ct-lk)')
    dentro=lambda pg:pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000)
    larg=lambda pg:pg.evaluate('document.documentElement.scrollWidth')
    # administrador entra pela primeira vez e pega o link de convite
    a=nova(1280,800);a.goto(B+'/app/');a.wait_for_selector('#ctE');foto(a,'1_entrada_pc')
    ok(a.locator('#senha').is_hidden() and a.locator('#ctEquipe').is_visible(),'entrada mostra o e-mail; a senha da equipe fica atrás de "Sou da equipe"')
    a.fill('#ctE','ninguem@exemplo.com');a.click('#ctEntrar button:not(.ct-lk)');a.wait_for_function("/Não encontramos/.test(document.querySelector('#ctEntrar .ct-erro').textContent)");ok(True,'e-mail sem cadastro: avisa e oferece pedir acesso')
    entra(a,'admin@teste.dev');a.click('#termo .te-ok');dentro(a);a.wait_for_selector('#lista li',state='attached',timeout=30000)
    a.click('#btMenu');ok(a.locator('#menu a[href="/app/admin/"]').is_visible(),'administrador vê o painel no menu');a.click('#ctMenu');a.wait_for_selector('#contaD[open]');link=a.input_value('#cdLink')
    ok(re.search(r'/app/\?ref=[A-Z0-9]{6}$',link) is not None,'minha conta mostra o link de convite');a.click('#cdCopia');a.wait_for_function("/copiado/.test(document.querySelector('#contaD .cd-e').textContent)")
    ok(a.evaluate('navigator.clipboard.readText()')==link,'Copiar põe o link na área de transferência')
    # convidada abre o link no celular e pede acesso
    m=nova(390,780,True);m.goto(link);m.wait_for_selector('#ctN');foto(m,'2_pedir_cel')
    ok('convite' in m.inner_text('#ctRef') and larg(m)<=390,'link de convite abre direto no pedido de acesso, sem sobra de tela')
    m.click('#ctPedir button:not(.ct-lk)');ok('nome' in m.inner_text('#ctPedir .ct-erro'),'formulário vazio: diz o que falta')
    m.fill('#ctN','Ana Beatriz Lima');m.fill('#ctM','ana@exemplo.com');m.fill('#ctR','site-qualquer.com/ana');m.select_option('#ctQ','advogado');m.check('#ctA');m.click('#ctPedir button:not(.ct-lk)')
    m.wait_for_function("/Instagram/.test(document.querySelector('#ctPedir .ct-erro').textContent)");ok(True,'rede que não é Instagram nem LinkedIn: explica')
    m.fill('#ctR','@anabeatriz.adv');m.click('#ctPedir button:not(.ct-lk)');m.wait_for_selector('#ctC');foto(m,'3_codigo_cel')
    c=cod('ana@exemplo.com');m.fill('#ctC','123456' if c!='123456' else '654321');m.click('#ctCod button:not(.ct-lk)');m.wait_for_function("/incorreto/.test(document.querySelector('#ctCod .ct-erro').textContent)");ok(True,'código errado: avisa')
    m.fill('#ctC',c);m.click('#ctCod button:not(.ct-lk)');m.wait_for_selector('#ctEspera:not([hidden])');foto(m,'4_espera_cel')
    ok('Ana' in m.inner_text('#ctEp') and m.evaluate("document.documentElement.classList.contains('trancado')"),'depois do código: pedido recebido, app continua fechado')
    m.click('#ctEspera button:not(.ct-lk)');m.wait_for_function("/conferência/.test(document.querySelector('#ctEspera .ct-erro').textContent)");ok(True,'verificar antes da aprovação: continua aguardando')
    # administrador aprova no painel
    a.goto(B+'/app/admin/');a.wait_for_selector('#lista .cd');foto(a,'5_painel_pc')
    ok(a.locator('#lista .cd').count()==1 and 'Ana Beatriz Lima' in a.inner_text('#lista') and 'instagram.com/anabeatriz.adv' in a.inner_text('#lista') and 'convite de Equipe' in a.inner_text('#lista'),'painel mostra o pedido, o perfil e quem convidou')
    a.click('#lista [data-o=aprovar]');a.wait_for_function("/aprovado/.test(document.querySelector('#aviso').textContent)")
    ok(any(x['to'][0]['email']=='ana@exemplo.com' and 'liberado' in x['subject'] for x in get('/__emails')),'aprovar envia o e-mail de liberação')
    # convidada entra e vê a conta: convite, sem plano nem pagamento
    m.click('#ctEspera button:not(.ct-lk)');m.wait_for_selector('#termo .te-ok');foto(m,'6_aviso_cel');m.click('#termo .te-ok');dentro(m);m.wait_for_selector('#lista li',state='attached',timeout=30000)
    ok(m.evaluate("getComputedStyle(document.querySelector('#tipos button[data-g=a]')).display=='none'&&getComputedStyle(document.querySelector('#tipos button[data-g=v]')).display!='none'"),'convidada não vê o grupo "Em análise"')
    m.click('#btMenu');ok(m.locator('#menu a[href="/app/admin/"]').count()==0,'convidada não vê o painel');m.click('#ctMenu');m.wait_for_selector('#cdLink');m.wait_for_timeout(600);foto(m,'7_conta_cel')
    ok(larg(m)<=390,'minha conta cabe na tela do celular');ok(not re.search('plano|pagamento|assinar',m.inner_text('#contaD'),re.I),'minha conta não fala de plano nem de pagamento')
    a.reload();a.wait_for_selector('#filtros');a.click('#filtros [data-f=aprovado]');ok(not re.search('plano|pago',a.inner_text('main'),re.I),'painel sem plano e sem pagamento')
    # convidada analisa um terreno: no fim do resultado vem a lista neutra de advogados, sem indicação nem formulário
    m.keyboard.press('Escape');open('/tmp/laudo.kml','w').write('<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>T</name><Polygon><outerBoundaryIs><LinearRing><coordinates>-40.40620,-2.81975,0 -40.40590,-2.81975,0 -40.40590,-2.81945,0 -40.40620,-2.81945,0 -40.40620,-2.81975,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>')
    m.locator('#arq').set_input_files('/tmp/laudo.kml');m.wait_for_selector('.adv .adv-v',timeout=40000);m.locator('.adv').scroll_into_view_if_needed();m.wait_for_timeout(400);foto(m,'9_advogados_cel')
    ok(m.locator('.pago').is_hidden(),'convidada não vê o bloco de consultas pagas da equipe')
    tx=m.inner_text('.adv');ok('Advogados que atuam na região' in tx and 'não indica, não intermedeia e não recebe comissão' in tx and not re.search('recomendad|laudo|Alexandre',tx,re.I) and larg(m)<=390,'resultado traz a lista neutra de advogados, sem "recomendado" e sem nome escolhido por nós')
    ok('Ainda não há advogados nesta lista' in tx and m.locator('#btLaudo,#laudoD,.adv button').count()==0 and m.get_attribute('.adv a[href^="https://cna"]','href')=='https://cna.oab.org.br/','lista vazia: explica como escolher e leva ao cadastro da OAB, sem formulário')
    # com nomes na lista: ordem alfabética, OAB obrigatória, contato direto e etiqueta só em quem anuncia
    q=m.context.new_page();q.on('pageerror',lambda e:er.append(str(e)));ped=[];q.on('request',lambda r:ped.append(r.post_data or '') if '/api/conta' in r.url else None)
    q.route('**/app/dados/advogados.json',lambda r:r.fulfill(json={'lista':[{'nome':'Zélia Prado','oab':'OAB/CE 11.111','cidade':'Fortaleza','areas':'Imobiliário e ambiental','whatsapp':'55 (85) 91111-2222','email':'zelia@exemplo.adv.br','site':'https://exemplo.adv.br','anuncio':True},{'nome':'Sem Inscrição','whatsapp':'5585900000000'},{'nome':'Ana <b>Lima</b>','oab':'OAB/CE 22.222','site':'javascript:alert(1)'}]}))
    q.goto(B+'/app/');dentro(q);q.wait_for_selector('#lista li',state='attached',timeout=30000);q.locator('#arq').set_input_files('/tmp/laudo.kml');q.wait_for_selector('.adv li',timeout=40000);q.locator('.adv').scroll_into_view_if_needed();q.wait_for_timeout(300);foto(q,'10_advogados_lista_cel')
    nm=q.locator('.adv li b').all_inner_texts();ok(nm==['Ana <b>Lima</b>','Zélia Prado'],'lista em ordem alfabética; quem não informa a OAB fica de fora e nome não vira HTML')
    z=q.locator('.adv li').nth(1);h=z.locator('a').first.get_attribute('href');ok(h.startswith('https://wa.me/5585911112222?text=') and 'Cruz' in urllib.parse.unquote(h) and 'query=-2.819600,-40.406050' in urllib.parse.unquote(h),'o WhatsApp abre direto com o advogado, já com o terreno na mensagem')
    ok('OAB/CE 11.111 · Fortaleza' in z.inner_text() and z.locator('a[href^="mailto:zelia@exemplo.adv.br"]').count()==1 and z.locator('a[href="https://exemplo.adv.br"]').count()==1,'cada nome traz a OAB, a cidade e os contatos do próprio advogado')
    ok(z.locator('.adv-a').inner_text()=='Anúncio' and q.locator('.adv li').nth(0).locator('.adv-a,a').count()==0,'etiqueta "Anúncio" só em quem paga para constar; endereço que não é https não vira link')
    ok(not any('"laudo"' in x for x in ped) and larg(q)<=390,'nada da lista de advogados passa pelo servidor');q.close()
    m.reload();dentro(m);ok(m.locator('#termo').count()==0,'na volta, entra direto: sem código e sem aceitar de novo');m.wait_for_selector('#lista li',state='attached',timeout=30000)
    m.goto(B+'/app/admin/');m.wait_for_function("/só para administradores/.test(document.querySelector('#sub').textContent)");ok(m.locator('#corpo').is_hidden(),'convidada não abre o painel')
    m.goto(B+'/app/consulta/');dentro(m);m.click('#btMenu');ok(m.locator('#ctMenu').is_visible(),'a consulta por município abre com a mesma conta')
    a.goto(B+'/app/');dentro(a);a.wait_for_selector('#lista li',state='attached',timeout=30000);a.click('#btMenu');a.click('#ctMenu');a.wait_for_function("/1 pessoa pediu acesso pelo seu link. 1 aprovada/.test(document.querySelector('#cdN').textContent)");ok(True,'quem convidou vê a contagem')
    # bloquear e sair
    a.goto(B+'/app/admin/');a.wait_for_selector('#filtros');a.click('#filtros [data-f=aprovado]');a.locator('#lista .cd',has_text='Ana Beatriz').locator('[data-o=bloquear]').click();a.wait_for_function("/bloqueado/.test(document.querySelector('#aviso').textContent)")
    m.goto(B+'/app/');m.wait_for_selector('#ctEspera:not([hidden])');ok('não está liberado' in m.inner_text('#ctEp') and m.locator('#ctEspera button:not(.ct-lk)').is_hidden(),'bloqueada: app fechado, com o contato da Terra Ventos')
    m.click('#ctSai');m.wait_for_selector('#ctE');ok(m.evaluate("localStorage.getItem('tv-raiox-sessao')") is None,'Sair apaga a sessão do aparelho')
    # equipe
    e=nova(390,780,True);e.goto(B+'/app/');e.wait_for_selector('#ctEquipe');e.click('#ctEquipe');e.wait_for_selector('#senha');foto(e,'8_equipe_cel');ok(e.evaluate("document.activeElement.id")=='email','"Sou da equipe" abre e-mail e senha')
    if S:
        e.fill('#email','teste@terraventos.com');e.fill('#senha',S);e.press('#senha','Enter');e.click('#termo .te-ok');dentro(e);e.wait_for_selector('#lista li',state='attached',timeout=30000)
        ok(e.evaluate("getComputedStyle(document.querySelector('#tipos button[data-g=a]')).display!='none'") and e.locator('#ctMenu').count()==0,'equipe entra com a senha como antes');e.wait_for_timeout(1500)
        ok(any(k.startswith('e/') and v.get('email')=='teste@terraventos.com' and v['visitas']>=1 for k,v in get('/__cofre').items()),'visita da equipe fica registrada mesmo sem a tabela')
        a.reload();a.wait_for_selector('#filtros');ok('teste@terraventos.com' in a.inner_html('#equipe'),'painel mostra as visitas da equipe')
        e.reload();dentro(e);ok(True,'equipe volta sem digitar a senha de novo')
    else:print('     (sem RAIOX_PORTA: entrada da equipe com senha não conferida)')
    # idiomas: o navegador decide, o seletor troca, o endereço ?lang= também; o e-mail do código acompanha
    g=nova(390,780,True,'en-US');g.goto(B+'/app/');g.wait_for_selector('#ctE');foto(g,'12_entrada_en_cel')
    ok(g.inner_text('.porta-frase')=='See beyond the view.' and 'No password to forget' in g.inner_text('#ctEntrar') and g.evaluate('document.documentElement.lang')=='en' and larg(g)<=390,'navegador em inglês abre a entrada em inglês')
    g.click('[data-idi=fr]');g.wait_for_selector('#ctE');ok(g.inner_text('.porta-frase')=='Voyez au-delà de la vue.' and 'Recevoir le code' in g.inner_text('#ctEntrar'),'o seletor troca para francês e o aparelho lembra')
    g.click('[data-vai=ctPedir]');g.fill('#ctN','Giulia Rossi');g.fill('#ctM','giulia@exemplo.com');g.fill('#ctR','@giulia.rossi');g.select_option('#ctQ','comprador');g.check('#ctA');foto(g,'13_pedir_fr_cel');g.click('#ctPedir button:not(.ct-lk)');g.wait_for_selector('#ctC')
    ok(any(x['to'][0]['email']=='giulia@exemplo.com' and 'est votre code Raio-X' in x['subject'] and 'valable 15 minutes' in x['htmlContent'] for x in get('/__emails')),'o e-mail do código sai em francês')
    for lg,frase in [('it','Guarda oltre la vista.'),('es','Mira más allá de la vista.'),('pt','Veja além da vista.')]:
        g.goto(B+'/app/?lang='+lg);g.wait_for_selector('#ctE');ok(g.inner_text('.porta-frase')==frase and larg(g)<=390,f'?lang={lg} abre em {lg}')
    e2=nova(1280,800);e2.goto(B+'/app/?equipe');e2.wait_for_selector('#senha');ok(e2.locator('#ctE').is_hidden(),'/app/?equipe abre direto na senha')
sv.kill()
print('falhas:',falhas);print(er)
