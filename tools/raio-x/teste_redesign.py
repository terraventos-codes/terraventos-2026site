"""Visual novo ("Água clara") e caminhos que o teste de uso pediu: entrada, barra de ferramentas, início com mapa primeiro,
vitrine de Top picks, veredito do resultado, parceria e venda no menu, simulador e conferência de preço.
Entra como convidado aprovado no tools/raio-x/servidor_teste.mjs (tudo em 127.0.0.1, sem senha da equipe).
python3 tools/raio-x/teste_redesign.py        A última linha precisa ser []."""
import os,sys,json,re,subprocess,urllib.request,time
from playwright.sync_api import sync_playwright
GSK='tv-raiox-sessao';R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');P=8153;B=f'http://127.0.0.1:{P}';F=[]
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
try:
    C=dict(nome='Thiago Teste',email='thiago@exemplo.com',fone='(88) 98888-7777',rede='@thiago.teste',perfil='comprador',q=dict(onde=['prea'],tipo='terreno',valor='de500a1',doc='matricula'),aceite=True)
    ok(api('cadastro',**C)[1]=={'ok':True},'cadastro do convidado')
    tk=api('entrar',email='thiago@exemplo.com',codigo=cod('thiago@exemplo.com'))[1]['t']
    api('codigo',ip='3.3.3.3',email='admin@teste.dev');ta=api('entrar',email='admin@teste.dev',codigo=cod('admin@teste.dev'))[1]['t']
    uid=[v for k,v in get('/__cofre').items() if k.startswith('u/') and v.get('email')=='thiago@exemplo.com'][0]['id']
    ok(api('adm_muda',t=ta,id=uid,o='aprovar')[0]==200,'aprovado')
    er=[]
    def rx(r):
        if r.request.method=='POST':return r.fulfill(json={'erro':'sem_lista'})
        r.fulfill(json={'erro':'sem_coordenada'} if 'a=mapa' in r.request.url else {'car':[],'emb':[]})
    with sync_playwright() as p:
        b=p.chromium.launch();est=None
        for nome,w,h,cel in (('cel',390,780,True),('pc',1366,800,False)):
            c=b.new_context(viewport={'width':w,'height':h},has_touch=cel,is_mobile=cel,locale='pt-BR',storage_state=est) if est else b.new_context(viewport={'width':w,'height':h},has_touch=cel,is_mobile=cel,locale='pt-BR')
            pg=c.new_page();pg.on('pageerror',lambda e,n=nome:er.append(f'{n}: {e}'));pg.route('**/api/raiox**',rx);pg.route('**/api/vigia**',lambda r:r.fulfill(json={'ultima':'2026-12-25T12:00:00Z','fontes':14,'mudaram':0,'fora':0}));pg.route('**nominatim**',lambda r:r.fulfill(json=[]))
            pg.goto(B+'/app/')
            if not est:
                pg.wait_for_selector('#ctE');ok(pg.locator('#ctVender').is_visible() and 'wa.me/5585985572807' in pg.get_attribute('#ctVender','href'),'entrada tem o caminho de quem vende, pelo WhatsApp')
                ok(pg.locator('.porta-sub').is_visible() and 'documentos, zoneamento' in pg.inner_text('.porta-sub'),'entrada diz o que a pessoa ganha, também no celular')
                pg.evaluate("t=>localStorage.setItem(GSK,t)".replace('GSK',json.dumps(GSK)),tk);pg.reload()
                pg.wait_for_selector('#termo .te-ok',timeout=20000);pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000);est=c.storage_state()
            pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=20000);pg.wait_for_selector('#lista li',state='attached',timeout=30000);pg.wait_for_selector('#topCar button',timeout=20000);pg.wait_for_timeout(1500)
            T=nome+': '
            ok(pg.evaluate("innerWidth")==w,T+'página na largura da tela')
            ok(pg.locator('#topCar button').count()>=3 and pg.locator('#topCar img').first.evaluate("e=>e.complete&&e.naturalWidth>0"),T+'vitrine de Top picks com fotos')
            ok(pg.get_attribute('#q','placeholder')=='Cole um link, coordenada ou lugar',T+'campo diz que aceita link, coordenada ou lugar')
            if cel:
                ok(pg.evaluate("getComputedStyle(document.querySelector('.abas')).position")=='fixed' and pg.evaluate("document.querySelector('.abas').getBoundingClientRect().bottom")==h,T+'barra de ferramentas fixa embaixo')
                ok(pg.evaluate("(()=>{const m=document.querySelector('.mapa').getBoundingClientRect(),q=document.querySelector('#q').getBoundingClientRect();return q.top>=m.bottom-24&&m.top<120})()"),T+'mapa em cima e a busca na folha, logo abaixo dele')
                # sobre o mapa do celular ficam só os botões de camadas e de tela cheia (e o crédito da imagem)
                por_cima=pg.evaluate("""()=>{const m=document.querySelector('#map').getBoundingClientRect();return [...document.querySelectorAll('.mapa > *:not(#map), .mapa > *:not(#map) *, #busca, #praias, #btTop')].filter(e=>{const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||e.closest('[hidden]'))return false;const r=e.getBoundingClientRect();return r.width>8&&r.height>8&&r.top<m.bottom-24&&r.bottom>m.top&&e.matches('button,form,nav,p,#leg')}).map(e=>e.id||e.className)}""")
                ok(sorted(por_cima)==['btCamadas','btCheia'],T+'só camadas e tela cheia sobre o mapa '+str(por_cima))
                ok(pg.locator('#praias').evaluate("e=>!!e.closest('.painel')") and pg.locator('#praias button').first.is_visible(),T+'praias na folha')
                pg.click('#btCamadas');pg.wait_for_timeout(300);bx=pg.locator('#painelCamadas').bounding_box();ok(bx['height']>h*0.6 and bx['y']+bx['height']<=h-56 and pg.evaluate("(()=>{const r=document.querySelector('#painelCamadas').getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.bottom-30);return !!e&&!!e.closest('#painelCamadas')})()"),T+'lista de camadas abre inteira, por cima da folha');pg.click('#btCamadas')
            if cel:pg.click('#btCheia')   # no celular o botão do mapa claro só aparece na tela cheia
            pg.click('#btBase');ok(pg.evaluate("document.body.classList.contains('fundo-claro')") and pg.inner_text('#btBase')=='Satélite',T+'botão troca o satélite pelo mapa claro');pg.click('#btBase');ok(pg.inner_text('#btBase')=='Mapa',T+'e volta para o satélite')
            if cel:pg.click('#btCheia')
            pg.click('#btMenu');ok(pg.locator('#mnVender').is_visible() and pg.locator('#mnParceria').is_visible(),T+'menu tem vender e parceria');pg.click('#mnParceria');pg.wait_for_selector('#parceria[open]')
            ok('50/50' in pg.inner_text('#parceria'),T+'parceria mostra a regra da comissão');pg.click('#parceria [data-x]')
            pg.locator('#topCar button').first.click();pg.wait_for_selector('#sel:not([hidden])')
            ok(not re.search(r'\n\d{2}\n|^\d{2}$',pg.inner_text('#sel'),re.M),T+'cartão do anúncio sem número solto');pg.click('#sel .sel-x')
            pg.fill('#q','-2.8196, -40.4061');pg.press('#q','Enter');pg.locator('button:has-text("Rodar o Raio-X")').first.click(timeout=15000);pg.wait_for_selector('#res .verd',timeout=45000);pg.wait_for_timeout(800)
            t=pg.inner_text('.verd h2');ok('para conferir antes de fechar' in t or 'alerta' in t.lower(),T+'veredito: '+t.replace('\n',' '))
            ok(pg.locator('#envia').is_visible() and pg.locator('#pdfTopo').is_visible() and pg.locator('.verd-n a').count()==3,T+'enviar e PDF no topo, com as três contagens')
            ok('Só um ponto marcado' in pg.inner_text('.fatos') and 'Perímetro' not in pg.inner_text('.fatos'),T+'ponto solto não mostra área nem perímetro inventados')
            o=pg.evaluate("[...document.querySelectorAll('.bal>div')].filter(d=>getComputedStyle(d).display!=='none').sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(d=>d.id)")
            ok(o[-1]=='balOk' and 'balAt' in o and o.index('balAt')<o.index('balOk'),T+'balanço na ordem do risco '+str(o))
            if pg.locator('#consV').count():
                pg.click('#consV');pg.wait_for_timeout(600);ok(pg.evaluate("document.querySelector('#it'+document.querySelector('#consV').dataset.k).open"),T+'"o que dá para construir" abre a tabela da lei')
            else:ok(False,T+'cartão do que dá para construir')
            b0=pg.evaluate("(()=>{const v=document.querySelector('.volta-geral').getBoundingClientRect(),h=document.querySelector('.verd h2').getBoundingClientRect();return [v.top,v.bottom,h.top]})()")
            pg.click('#fazContorno');pg.wait_for_timeout(700);ok(pg.locator('#desenhoBar').is_visible(),T+'"desenhe o contorno" abre o desenho no mapa');pg.click('#dX')
            pg.goto(B+'/app/simulador/?c=airbnb&v=Pre%C3%A1');pg.wait_for_selector('[data-k=precoP]');pg.fill('[data-k=precoP]','1800000');pg.fill('[data-k=areaP]','150');pg.select_option('[data-k=quartos]','3');pg.wait_for_timeout(300)
            ok(pg.input_value('[data-k=precoP]')=='1800000' and pg.input_value('[data-k=areaP]')=='150',T+'trocar os quartos não apaga preço e área digitados')
            pg.goto(B+'/app/precos/');pg.wait_for_selector('#cPreco');pg.fill('#cPreco','600000');pg.fill('#cArea','800');pg.wait_for_selector('#cEnvia',timeout=8000);ok('por m²' in pg.inner_text('#cRes'),T+'conferência de preço com botão de enviar')
            pg.goto(B+'/app/?tour=1');pg.wait_for_selector('.tour',timeout=20000);pg.wait_for_timeout(500);tt=[]   # tour de boas-vindas: um passo por toque, e não volta sozinho
            while pg.locator('.tour').count() and len(tt)<9:tt.append(pg.inner_text('.tour-b h3'));pg.click('.tour [data-t=mais]');pg.wait_for_timeout(350)
            ok(len(tt)>=5 and tt[0]=='Comece por aqui' and 'Melhores escolhas' in tt and pg.evaluate("localStorage.getItem('tv-raiox-tour')")=='1',T+'tour de boas-vindas passa pelas funções principais e fica marcado como visto '+str(tt))
            if not cel:   # as praias cabem numa linha só quando há largura (o botão dourado não ocupa mais o canto de baixo)
                ys={round(x.bounding_box()['y']) for x in pg.locator('#praias button').all()};ok(len(ys)==1 and pg.locator('#praias').bounding_box()['x']<=pg.locator('#map').bounding_box()['x']+2,T+'praias numa linha só, começando na borda do mapa '+str(ys))
            if cel:ok(pg.inner_text('#btTop b').strip()=='Melhores escolhas' and 'brilho' in pg.evaluate("getComputedStyle(document.querySelector('#btTop')).animationName") and not pg.locator('#btTopMapa').is_visible(),T+'Melhores escolhas: botão dourado com brilho na folha, fora do mapa')
            else:ok(pg.inner_text('#btTopMapa').strip()=='Melhores escolhas' and 'brilho' in pg.evaluate("getComputedStyle(document.querySelector('#btTopMapa')).animationName") and pg.locator('#btTopMapa').bounding_box()['y']<h/2,T+'Melhores escolhas: botão dourado com brilho na parte de cima do mapa')
            pg.goto(B+'/app/precos/');pg.wait_for_function("!document.documentElement.classList.contains('trancado')")   # ao trocar de página, quem já entrou vê o cabeçalho e um ícone girando, não a tela de entrada
            pg.evaluate("void(document.documentElement.classList.add('trancado'),document.documentElement.classList.remove('porta-on'))")
            ok(not pg.locator('.porta-capa').is_visible() and not pg.locator('#conta').is_visible() and pg.locator('.top').is_visible() and 'gira' in pg.evaluate("getComputedStyle(document.querySelector('.porta'),'::after').animationName") and pg.evaluate("getComputedStyle(document.querySelector('main')).visibility")=='hidden',T+'carregando: só cabeçalho e ícone, sem a tela de entrada inteira e sem conteúdo')
            pg.evaluate("void document.documentElement.classList.add('porta-on')");ok(pg.locator('#conta').is_visible() and not pg.locator('.top').is_visible(),T+'tela de entrada inteira só quando é preciso entrar')
            pg.evaluate("void document.documentElement.classList.remove('trancado')")
            for u in ('/app/precos/','/app/simulador/','/app/consulta/'):   # páginas de leitura rolam inteiras, também no computador (o corpo de altura fixa é só do início com mapa)
                pg.goto(B+u);pg.wait_for_timeout(1200);pg.mouse.move(w/2,h/2)
                if cel:pg.evaluate('scrollTo(0,500)')
                else:pg.mouse.wheel(0,500)
                pg.wait_for_timeout(350);ok(pg.evaluate('scrollY')>=400,T+'a página '+u+' rola')
            c.close()
    ok(not er,'sem erro de script '+str(er[:3]))
finally:
    sv.terminate()
print(F)
