"""Vinte cenários de uso, no celular e no computador: vendedor, comprador, corretor, advogado e equipe.
É um roteiro automático, não gente de verdade: confere se cada caminho funciona e mede toques e sobras de tela.
RAIOX_PORTA=<senha> python3 tools/raio-x/teste_home.py     A última linha precisa ser []."""
import os,sys,json,io,zipfile,base64,http.server,threading
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8124),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
S=os.environ.get('RAIOX_PORTA')   # sem a senha da equipe o roteiro entra como convidado de teste (conta respondida aqui mesmo); as cenas da lista interna só valem com a senha
U='http://127.0.0.1:8124/app/index.html';C='http://127.0.0.1:8124/app/consulta/index.html'
anel=[(-40.40640,-2.81945),(-40.40585,-2.81945),(-40.40585,-2.81990),(-40.40640,-2.81990)]
kml='<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><name>Lote teste</name><Polygon><outerBoundaryIs><LinearRing><coordinates>'+' '.join(f'{x},{y},0' for x,y in anel+anel[:1])+'</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></kml>'
z=io.BytesIO();zipfile.ZipFile(z,'w').writestr('doc.kml',kml);open('/tmp/t.kmz','wb').write(z.getvalue());open('/tmp/t.kml','w').write(kml)
er=[];falhas=[];n=[0]
SAI=os.environ.get('RAIOX_SAIDA')   # pasta com interno.b64 e interno.v (fora do repositório): o teste faz o papel do servidor
def mapa_api(r):
    u=r.request.url
    if r.request.method=='POST':
        import hashlib;c=r.request.post_data_json or {}
        if c.get('a')!='interno' or not SAI:return r.fulfill(json={'erro':'sem_lista'})
        ok=hashlib.sha256(str(c.get('p')).encode()).hexdigest()==open(SAI+'/interno.v').read().strip()
        return r.fulfill(status=200 if ok else 401,json={'b':open(SAI+'/interno.b64').read()} if ok else {'erro':'senha'})
    if 'a=mapa' in u:r.fulfill(json={'lat':-2.8196,'lon':-40.4061,'nome':'Pino'} if 'goo.gl%2Fbom' in u or 'goo.gl/bom' in u else {'erro':'sem_coordenada'})
    else:r.fulfill(json={'car':[],'emb':[]})
with sync_playwright() as p:
    b=p.chromium.launch()
    def nova(w,h,toque=False):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=toque,is_mobile=toque,locale='pt-BR',permissions=['clipboard-read','clipboard-write']);pg=c.new_page();pg.on('pageerror',lambda e:er.append(str(e)))
        pg.on('response',lambda r:r.status>399 and '127.0.0.1' in r.url and er.append(f'{r.status} {r.url}'))
        pg.route('**/api/raiox**',mapa_api);pg.route('**/api/vigia**',lambda r:r.fulfill(json={'ultima':'2026-12-25T12:00:00Z','fontes':14,'mudaram':0,'fora':0}));pg.route('**nominatim**',lambda r:r.fulfill(json=[{'lat':'-2.8133','lon':'-40.3789','display_name':'Praia do Preá, Cruz, Ceará'}]))
        pg.goto(U)
        if S:pg.click('#ctEquipe');pg.wait_for_selector('#senha');pg.fill('#email','teste@terraventos.com');pg.fill('#senha',S);pg.press('#senha','Enter')
        else:pg.wait_for_selector('#ctEquipe');pg.route('**/api/conta',lambda r:r.fulfill(json={'ok':True,'eu':{'id':'teste','nome':'Convidado de Teste','email':'teste@exemplo.com','status':'aprovado','admin':True,'cod':'TESTE1','ind':{'cad':0,'apr':0}}}));pg.evaluate("localStorage.setItem('tv-raiox-sessao','teste')");pg.reload()
        pg.click('#termo .te-ok');pg.wait_for_selector('#lista li',state='attached',timeout=30000);pg.wait_for_timeout(1200);return pg
    def cena(quem,onde,o_que,f,pg):
        n[0]+=1
        try:
            if pg.url!=U or pg.evaluate("document.body.classList.contains('ver-res')||!document.querySelector('#sel').hidden"):pg.goto('about:blank');pg.goto(U);pg.wait_for_selector('#lista li',state='attached',timeout=30000);pg.wait_for_timeout(500)
            r=f(pg);print(f'{n[0]:2d} ok   {onde:8s} {quem:10s} {o_que} -> {r}')
        except Exception as e:
            falhas.append(n[0]);print(f'{n[0]:2d} FALHA {onde:8s} {quem:10s} {o_que} -> {str(e).splitlines()[0][:150]}');pg.screenshot(path=f'/tmp/falha{n[0]}.png')
    res=lambda pg:(pg.wait_for_selector('#res .verd',timeout=40000),pg.inner_text('.verd h2'))[1]
    toca=lambda pg,x=.5,y=.5:(pg.locator('#map').scroll_into_view_if_needed(),pg.wait_for_timeout(300),(lambda bb:pg.mouse.click(bb['x']+bb['width']*x,bb['y']+bb['height']*y))(pg.locator('#map').bounding_box()))
    def colar(pg,t):
        pg.evaluate("t=>navigator.clipboard.writeText(t)",t);pg.click('#btCola')
    m=nova(390,844,True);d=nova(1440,900)
    # --- celular
    def c1(pg):
        assert pg.locator('#q').is_visible() and pg.locator('#drop').is_visible(),'ações principais fora da primeira tela'
        assert pg.locator('#drop').bounding_box()['y']<520,'Enviar arquivo ficou abaixo da dobra';assert pg.evaluate('document.documentElement.scrollWidth')<=390,'página mais larga que a tela'
        pg.screenshot(path='/tmp/u_cel_inicio.png');return 'link e arquivo na primeira tela, sem rolar'
    cena('vendedor','celular','abre o app pela primeira vez',c1,m)
    def c2(pg):colar(pg,'https://maps.app.goo.gl/bom123');pg.wait_for_selector('#selRx',timeout=15000);t=pg.inner_text('#sel h3');pg.wait_for_timeout(900);pg.screenshot(path='/tmp/u_cel_link.png');pg.click('#selRx');return t+' | '+res(pg)
    cena('vendedor','celular','cola o link curto do Google Maps (2 toques)',c2,m)
    def c3(pg):colar(pg,'https://maps.app.goo.gl/semcoord');pg.wait_for_function("!document.querySelector('#aviso').hidden&&/pino/.test(document.querySelector('#aviso').textContent)",timeout=15000);return 'explica como copiar o pino'
    cena('comprador','celular','cola link de um lugar sem coordenada',c3,m)
    def c4(pg):colar(pg,'bom dia, segue o terreno');pg.wait_for_function("document.querySelector('#erro').textContent.length>10");return pg.inner_text('#erro')[:60]
    cena('comprador','celular','toca em Colar com outra coisa copiada',c4,m)
    def c5(pg):pg.locator('#arq').set_input_files('/tmp/t.kmz');r=res(pg);pg.wait_for_timeout(600);pg.screenshot(path='/tmp/u_cel_res.png');assert pg.locator('.bal').is_visible();return r
    cena('corretor','celular','envia o KMZ recebido no WhatsApp',c5,m)
    def c6(pg):
        pg.locator('#arq').set_input_files('/tmp/t.kml');res(pg);pg.click('#btVolta');pg.wait_for_timeout(700);assert pg.locator('#q').is_visible() and pg.inner_text('#res').strip()=='';return 'volta ao início limpo'
    cena('corretor','celular','vê o resultado e volta ao início',c6,m)
    def c7(pg):
        pg.evaluate("window.__raiox.map.setView([-2.8405,-40.4480],15,{animate:false})");pg.wait_for_timeout(900);toca(pg,.5,.45);pg.wait_for_selector('#aquiZ');pg.wait_for_function("!/Procurando/.test(document.querySelector('#aquiZ').textContent)",timeout=20000);t=pg.inner_text('#sel').replace('\n',' / ')[:230]
        y0=pg.evaluate('scrollY');pg.wait_for_timeout(300);assert abs(pg.evaluate('scrollY')-y0)<5,'a tela pulou';pg.screenshot(path='/tmp/u_cel_toque.png');return t
    cena('comprador','celular','toca num ponto do mapa',c7,m)
    def c8(pg):
        pg.evaluate("window.__raiox.map.setView([-2.8600,-40.6850],15,{animate:false})");pg.wait_for_timeout(900);toca(pg);pg.wait_for_selector('#sel [data-inf]');k=pg.locator('#sel [data-inf]').count();pg.locator('#sel [data-inf]').first.click();pg.wait_for_selector('#selVolta');t=pg.inner_text('#sel h3');pg.click('#selVolta');pg.wait_for_selector('#selRx');return f'{k} avisos; abre "{t[:44]}" e volta'
    cena('advogado','celular','toca em Tatajuba e pede a explicação',c8,m)
    def c9(pg):
        pg.locator('#btCamadas').scroll_into_view_if_needed();pg.click('#btCamadas');pg.click('[data-cam="1"]');pg.wait_for_timeout(1500);a=pg.locator('#painelCamadas input:checked').count();pg.screenshot(path='/tmp/u_cel_camadas.png');pg.click('[data-cam="0"]');pg.wait_for_timeout(500);z=pg.locator('#painelCamadas input:checked').count();pg.click('[data-cam="x"]');assert pg.locator('#painelCamadas').is_hidden();return f'marcar tudo: {a}; limpar: {z}; fechar ok'
    cena('advogado','celular','liga todas as camadas e limpa',c9,m)
    def c10(pg):
        pg.locator('#praias button',has_text='Castelhano').scroll_into_view_if_needed();pg.locator('#praias button',has_text='Castelhano').click();pg.wait_for_timeout(1200);assert pg.locator('#praias button.on').inner_text()=='Castelhano';return 'botão fica dourado'
    cena('comprador','celular','vai para o Castelhano',c10,m)
    def c11(pg):
        pg.click('#btCheia');pg.wait_for_timeout(500);bb=pg.locator('#map').bounding_box();assert bb['height']>=840 and pg.locator('.top').is_hidden();pg.screenshot(path='/tmp/u_cel_cheia.png');pg.click('#btCheia');pg.wait_for_timeout(400);assert pg.locator('.top').is_visible();return 'mapa ocupa a tela e volta'
    cena('equipe','celular','abre o mapa em tela cheia',c11,m)
    def c12(pg):
        pg.set_viewport_size({'width':844,'height':390});pg.wait_for_timeout(700);bb=pg.locator('#map').bounding_box();ok=bb['height']>=385 and bb['width']>=840;pg.screenshot(path='/tmp/u_cel_deitado.png');pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(700);assert ok,'mapa não ocupou a tela deitada';assert pg.locator('.top').is_visible();return 'deitado: mapa inteiro; em pé: volta'
    cena('equipe','celular','deita o celular',c12,m)
    def c13(pg):
        pg.click('#btMenu');pg.wait_for_selector('#menu a');pg.screenshot(path='/tmp/u_cel_menu.png');pg.click('#menu [data-faz=terrenos]');pg.wait_for_selector('#lista button');k=pg.locator('#lista button').count();pg.click('#filtros summary');pg.select_option('#fDoc','mat');pg.wait_for_timeout(300);return f'{k} na lista; com matrícula: {pg.locator("#lista button").count()}; {pg.inner_text("#nFiltros")}'
    cena('comprador','celular','procura terreno com matrícula pelo menu',c13,m)
    def c14(pg):
        pg.click('#btMenu');pg.click('#menu [data-faz=terrenos]');pg.wait_for_selector('#lista button');pg.locator('#lista button').first.click();pg.wait_for_selector('#selRx');t=pg.inner_text('#sel h3');pg.wait_for_timeout(1100);pg.screenshot(path='/tmp/u_cel_item.png');return t[:50]
    cena('comprador','celular','abre um terreno da lista',c14,m)
    def c15(pg):
        pg.click('[data-faz=ajuda]');pg.wait_for_selector('#ajuda[open]');pg.screenshot(path='/tmp/u_cel_ajuda.png');k=pg.locator('#ajuda details').count();pg.click('#ajuda .sel-x');pg.wait_for_timeout(200);assert not pg.evaluate("document.querySelector('#ajuda').open");return f'{k} blocos; fecha'
    cena('vendedor','celular','abre a ajuda no ?',c15,m)
    def c16(pg):
        pg.click('.brand');pg.wait_for_url('**/app**');u1=pg.url;pg.wait_for_selector('#lista li',state='attached');pg.click('#btMenu');pg.click('#menu a[href="/app/consulta/"]');pg.wait_for_url('**/consulta/**');pg.wait_for_selector('#btMenu');pg.click('[data-faz=ajuda]');pg.wait_for_selector('#ajuda[open]');pg.screenshot(path='/tmp/u_cel_leis.png');pg.click('#ajuda .sel-x');pg.click('.brand');pg.wait_for_url('**/app**');return 'logo leva ao início do app; leis têm ajuda própria'
    cena('advogado','celular','vai às leis e volta pelo logo',c16,m)
    def c17(pg):
        # o teclado abre e encolhe a tela: o campo tem de continuar com o cursor e o mapa não pode ir para tela cheia
        pg.goto(U);pg.wait_for_selector('#q');pg.wait_for_timeout(600);vp=pg.viewport_size;pg.click('#q');pg.set_viewport_size({'width':vp['width'],'height':int(vp['height']*.45)});pg.wait_for_timeout(800)
        e=pg.evaluate("[document.activeElement.id,document.body.className]");pg.set_viewport_size(vp);pg.wait_for_timeout(500)
        assert e[0]=='q' and 'cheia' not in e[1],f'campo perdeu o cursor ao abrir o teclado: {e}'
        # girar o aparelho de verdade (sem campo em foco) continua abrindo o mapa em tela cheia
        pg.evaluate("document.activeElement.blur()");pg.set_viewport_size({'width':vp['height'],'height':vp['width']});pg.wait_for_timeout(700);g=pg.evaluate("document.body.className");pg.set_viewport_size(vp);pg.wait_for_timeout(600)
        assert 'cheia' in g and 'cheia' not in pg.evaluate("document.body.className"),f'girar o aparelho deixou de abrir e fechar a tela cheia: {g}'
        return 'cursor fica no campo com o teclado aberto; girar ainda abre a tela cheia'
    cena('comprador','celular','toca no campo de busca e o teclado abre',c17,m)
    # --- computador
    def d1(pg):assert pg.locator('#q').is_visible() and pg.locator('#drop').is_visible();pg.screenshot(path='/tmp/u_desk_inicio.png');return 'link e arquivo no painel, mapa ao lado'
    cena('equipe','desktop','abre o app',d1,d)
    def d2(pg):pg.fill('#q','');pg.locator('#q').type('https://www.google.com/maps/place/x/@-2.81,-40.43,14z/data=!3d-2.8236!4d-40.359592');pg.press('#q','Enter');pg.wait_for_selector('#selRx');pg.wait_for_timeout(1200);pg.screenshot(path='/tmp/u_desk_link.png');pg.click('#selRx');return res(pg)
    cena('advogado','desktop','digita o link longo do Maps e dá Enter',d2,d)
    def d3(pg):pg.fill('#q','-2.8236, -40.359592');pg.press('#q','Enter');pg.wait_for_selector('#selRx');return pg.inner_text('#sel h3')
    cena('advogado','desktop','cola uma coordenada do memorial',d3,d)
    def d4(pg):pg.locator('#arq').set_input_files('/tmp/t.kmz');r=res(pg);pg.wait_for_timeout(500);pg.screenshot(path='/tmp/u_desk_res.png');return r
    cena('equipe','desktop','envia KMZ',d4,d)
    def d5(pg):toca(pg,.6,.5);pg.wait_for_selector('#selRx');bb=pg.locator('#sel').bounding_box();assert bb['x']>440,'folha cobriu o painel';pg.wait_for_timeout(800);pg.screenshot(path='/tmp/u_desk_toque.png');return 'folha sobre o mapa'
    cena('corretor','desktop','clica num ponto do mapa',d5,d)
    def d6(pg):pg.fill('#q','castelhano');pg.wait_for_selector('#sug button');t=pg.inner_text('#sug').replace('\n',' / ')[:110];pg.locator('#sug button').first.click();pg.wait_for_timeout(900);return t
    cena('comprador','desktop','digita o nome da praia',d6,d)
    def d7(pg):pg.click('#btMenu');pg.click('#menu [data-faz=fontes]');pg.wait_for_selector('#fontes details');pg.locator('#fontes summary').first.click();pg.wait_for_timeout(200);return f'{pg.locator("#fontes details").count()} grupos, {pg.locator("#fontes li").count()} bases'
    cena('advogado','desktop','confere de onde vêm os dados',d7,d)
    def d8(pg):pg.goto(U+'#c='+';'.join(f'{x},{y}' for x,y in anel)+'&n=Lote%20do%20link');return res(pg)
    cena('equipe','desktop','abre o link que o Claude devolveu',d8,d)
    print('falhas:',falhas);print(er)
