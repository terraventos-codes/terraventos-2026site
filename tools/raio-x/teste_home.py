"""Home do Raio-X: porta, mapa com os três grupos, filtros, busca, item escolhido e análise por ponto.
RAIOX_PORTA=<senha> python3 tools/raio-x/teste_home.py     A última linha precisa ser []."""
import os,sys,json,http.server,threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
S=os.environ.get('RAIOX_PORTA') or sys.exit('Defina RAIOX_PORTA com a senha da equipe.')
U='http://127.0.0.1:8124/app/index.html'
with sync_playwright() as p:
    b=p.chromium.launch();er=[]
    def nova(w,h):
        c=b.new_context(viewport={'width':w,'height':h});pg=c.new_page();pg.on('pageerror',lambda e:er.append(str(e)))
        pg.on('response',lambda r:r.status>399 and '127.0.0.1' in r.url and er.append(f'{r.status} {r.url}'))
        pg.route('**/api/raiox**',lambda r:r.fulfill(json={'car':[],'emb':[]}));pg.route('**nominatim**',lambda r:r.fulfill(json=[{'lat':'-2.8133','lon':'-40.3789','display_name':'Praia do Preá, Cruz, Ceará'}]));return pg
    d=nova(1440,900);d.goto(U);d.wait_for_selector('#senha');d.screenshot(path='/tmp/h_porta.png')
    assert d.evaluate("getComputedStyle(document.querySelector('main')).visibility")=='hidden','conteúdo visível antes da senha'
    d.fill('#senha','senha-errada');d.press('#senha','Enter');d.wait_for_function("document.querySelector('#portaErro').textContent.length>0",timeout=30000);print('errada:',d.inner_text('#portaErro'))
    d.fill('#senha',S);d.press('#senha','Enter');d.wait_for_selector('#lista button',timeout=30000);d.wait_for_timeout(2500)
    print('contagem:',d.inner_text('#nV'),d.inner_text('#nA'),d.inner_text('#nI'),'|',d.inner_text('#conta'));print('pinos:',d.locator('.leaflet-marker-icon .pin').count(),'| fontes:',d.locator('#fontes li').count())
    assert d.locator('#res').inner_text().strip()=='','a home não pode abrir com um terreno analisado'
    d.screenshot(path='/tmp/h_geral.png')
    d.click('#praias button:nth-child(5)');d.wait_for_timeout(1800);d.evaluate("window.__home.IT.find(x=>x.id==='castelhano-1-27ha').mk.openTooltip()");d.wait_for_timeout(700);d.screenshot(path='/tmp/h_prea.png')
    d.click('#filtros summary');d.select_option('#fDoc','mat');d.select_option('#fOrd','pm2');print('com matrícula:',d.inner_text('#conta'),'|',d.locator('#lista button').count(),'|',d.inner_text('#lista button >> nth=0').replace('\n',' / '))
    d.select_option('#fDoc','');d.select_option('#fPraia','Castelhano');print('castelhano:',d.locator('#lista button').count());d.click('#fLimpa')
    d.click('#tipos button[data-g=v]');print('sem à venda:',d.inner_text('#conta'));d.click('#tipos button[data-g=v]')
    d.fill('#q','-2.8236, -40.359592');d.wait_for_selector('#sug button');print('busca coord:',d.inner_text('#sug').replace('\n',' / '));d.press('#q','Enter');d.wait_for_selector('#selRx');d.wait_for_timeout(1500)
    d.click('#selRx');d.wait_for_selector('#res .verd',timeout=30000);d.wait_for_timeout(800);print('ponto:',d.inner_text('.verd h2'),'|',d.inner_text('.bal').replace('\n',' / ')[:420])
    assert d.locator('#home').is_hidden() and d.locator('#btVolta').is_visible();d.screenshot(path='/tmp/h_res.png')
    d.click('#btVolta');d.wait_for_timeout(1200);assert d.locator('#home').is_visible() and d.locator('#res').inner_text().strip()==''
    d.fill('#q','jc');d.wait_for_timeout(300);print('busca jc:',d.locator('#lista button').count());d.click('#lista button >> nth=0');d.wait_for_selector('#sel h3');print('escolhido:',d.inner_text('#sel').replace('\n',' / ')[:330]);d.wait_for_timeout(1500);d.screenshot(path='/tmp/h_sel.png')
    d.fill('#q','');d.dispatch_event('#q','input');d.fill('#q','rua das dunas pousada');d.wait_for_selector('#sug button');d.locator('#sug button').last.click();d.wait_for_selector('#sug button:has-text("Praia do Preá")');print('endereço: ok')
    # áreas de atenção e zona do Preá na análise
    for nome,(lat,lon) in {'Tatajuba':(-2.8545,-40.6936),'Preá ZUT II':(-2.8196,-40.40605)}.items():
        r=d.evaluate("async([lat,lon])=>{const q=.00014,R=await window.__raiox.analisa({nome:'t',anel:[[lon-q,lat-q],[lon+q,lat-q],[lon+q,lat+q],[lon-q,lat+q]]});return R.I.filter(i=>/disputa|Zona provável/.test(i.t)).map(i=>i.s+' '+i.t+' — '+i.r)}",[lat,lon]);print(nome,r)
    # chegar por link: contorno e ponto depois do # (atalho do iPhone, Claude)
    for h in ('#c=-40.4064,-2.81945;-40.40585,-2.81945;-40.40585,-2.8199;-40.4064,-2.8199&n=Lote%20do%20link','#p=-2.8545,-40.6936'):
        d.goto('about:blank');d.goto(U+h);d.wait_for_selector('#res .verd',timeout=40000);print('link',h[:3],'|',d.inner_text('.verd h2'),'| hash limpo:',d.evaluate('location.hash')=='')
    d.goto('about:blank');d.goto(U);d.wait_for_selector('#lista button',timeout=30000)
    # celular
    m=nova(390,844);m.goto(U);m.fill('#senha',S);m.press('#senha','Enter');m.wait_for_selector('#lista button',timeout=30000);m.wait_for_timeout(2000)
    print('celular largura',m.evaluate('document.documentElement.scrollWidth'));m.screenshot(path='/tmp/h_cel.png');m.locator('#tipos').scroll_into_view_if_needed();m.screenshot(path='/tmp/h_cel2.png')
    # depois de entrar uma vez, não pede a senha de novo; "Sair" volta a pedir
    d.reload();d.wait_for_selector('#lista button',timeout=30000);d.click('#btSair');d.wait_for_selector('#senha');assert d.evaluate("document.documentElement.classList.contains('trancado')")
    print(er)
