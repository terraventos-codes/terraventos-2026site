"""Teste do menu do topo, da página Preços, do Simulador e dos Top picks. Sobe public/ em 127.0.0.1 e abre no navegador.
RAIOX_PORTA=<senha> python3 tools/raio-x/teste_mercado.py     A última linha precisa ser [].
RAIOX_FOTOS=/pasta guarda capturas de tela para conferir o visual."""
import json,http.server,threading,os,sys
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8127),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
B='http://127.0.0.1:8127';FOTOS=os.environ.get('RAIOX_FOTOS');falhas=[]
def confere(ok,msg):
    if not ok:falhas.append(msg)
def entra(pg):
    """A porta pede a senha da equipe. Ela vem da variável RAIOX_PORTA, nunca do código."""
    pg.wait_for_function("document.querySelector('#ctEquipe')&&!document.querySelector('#ctEntrar').hidden||!document.querySelector('#portaF').hidden||!document.documentElement.classList.contains('trancado')",timeout=20000)
    if pg.locator('#ctEquipe').is_visible():pg.click('#ctEquipe')
    if pg.evaluate("document.documentElement.classList.contains('trancado')"):
        s=os.environ.get('RAIOX_PORTA')
        if not s:   # sem a senha da equipe o teste entra como convidado: a conta é respondida aqui mesmo, nada sai para a internet (a lista interna fica de fora)
            pg.route('**/api/conta',lambda r:r.fulfill(json={'ok':True,'eu':{'id':'teste','nome':'Convidado de Teste','email':'teste@exemplo.com','status':'aprovado','admin':True,'cod':'TESTE1','ind':{'cad':0,'apr':0}}}))
            pg.evaluate("localStorage.setItem('tv-raiox-sessao','teste')");pg.reload();pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000);return
        pg.fill('#email','teste@terraventos.com');pg.fill('#senha',s);pg.press('#senha','Enter');pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000)
def foto(pg,nome):
    if FOTOS:pg.screenshot(path=os.path.join(FOTOS,nome+'.jpg'),full_page=True,type='jpeg',quality=78)
api=lambda r:r.fulfill(json={'erro':'sem_lista'}) if r.request.method=='POST' else r.fulfill(json={})
num=lambda t:float(''.join(c for c in t.replace('.','').replace(',','.') if c.isdigit() or c=='.') or 'nan')
with sync_playwright() as p:
    b=p.chromium.launch();er=[]
    for larg in (390,1280):
        cx=b.new_context(viewport={'width':larg,'height':850},locale='pt-BR');pg=cx.new_page();pg.route('**/api/**',api)
        pg.on('pageerror',lambda e:er.append(str(e)));pg.on('response',lambda r:r.status>399 and 'api/' not in r.url and 'tile' not in r.url and er.append(f'{r.status} {r.url}'))
        # ---- Preços
        pg.goto(B+'/app/precos/index.html');entra(pg);pg.wait_for_selector('#nums .num b');pg.wait_for_selector('#gVila .barra')
        confere(pg.locator('.abas a').count()==4 and pg.locator('.abas a[aria-current=page]').inner_text().startswith('Preços'),f'{larg}: menu do topo na página Preços')
        confere(pg.locator('.abas a').first.is_visible(),f'{larg}: menu visível')
        m0=num(pg.locator('#nums .num b').first.inner_text());confere(m0>50,f'{larg}: mediana de terrenos {m0}')
        confere(pg.evaluate('document.documentElement.scrollWidth')<=larg+1,f'{larg}: Preços com rolagem lateral')
        # amostra pequena: vila com menos de 20 anúncios fica fora do gráfico e não mostra mediana; contexto com fonte em cada número
        confere(pg.evaluate("[...document.querySelectorAll('#gVila .vl')].every(e=>parseInt(e.textContent.split('·')[1])>=20)"),f'{larg}: por vila só com 20 anúncios ou mais')
        confere('menos de 20' in pg.inner_text('#gVilaFora'),f'{larg}: vilas de fora listadas')
        pg.wait_for_selector('#ctx .ctx-i a');confere(pg.locator('#ctx .ctx-i').count()>=10 and pg.evaluate("[...document.querySelectorAll('#ctx .ctx-i a')].every(a=>a.href.startsWith('https://'))"),f'{larg}: contexto com fonte em cada número')
        pg.select_option('#fVila','Acaraú (sede ou sem vila)');pg.wait_for_timeout(150)
        confere(pg.locator('#nums .aviso').count()==2 and '—' in pg.inner_text('#nums') and pg.locator('#nums .num.forte').count()==0,f'{larg}: vila com poucos anúncios não mostra mediana')
        confere('Ainda não achamos' in pg.inner_text('#ctxCorpo'),f'{larg}: vila sem dado de contexto avisa')
        pg.select_option('#fVila','Tatajuba');pg.wait_for_timeout(150);confere(pg.locator('#ctx .ctx-i.local').count()>=1 and 'em breve' in pg.locator('#ctx .ctx-i.local').first.inner_text().lower() and pg.locator('#ctx .ctx-i.local a').count()==0 and 'Em breve' in pg.inner_text('#nums') and 'R$' not in pg.inner_text('#nums .num.forte' if pg.locator('#nums .num.forte').count() else '#gVilaFora') and 'Em breve: Tatajuba' in pg.inner_text('#gVilaFora'),f'{larg}: Tatajuba aparece como em breve, sem número');pg.click('#fLimpa');pg.wait_for_timeout(150)
        pg.select_option('#fVila','Preá');pg.wait_for_timeout(150);confere(pg.locator('#ctx h3').first.inner_text().startswith('Jericoacoara'),f'{larg}: contexto da vila vem primeiro');pg.click('#fLimpa');pg.wait_for_timeout(150)
        pg.locator('#gVila button.barra').first.click();v=pg.input_value('#fVila');confere(v!='',f'{larg}: toque na barra filtra a vila')
        m1=num(pg.locator('#nums .num b').first.inner_text());pg.fill('#cPreco','900000');pg.fill('#cArea','1000');pg.wait_for_selector('#cRes .veredito')
        t=pg.inner_text('#cRes');confere('R$ 900' in t and 'mediana' in t,f'{larg}: conferir preço: {t[:90]}')
        confere(pg.locator('#cRes a.bt').first.get_attribute('href').startswith('/app/simulador/?c=terreno'),f'{larg}: atalho para simular')
        pg.check('input[name=tipo][value=casa]',force=True);pg.click('#fLimpa');pg.wait_for_timeout(150);m2=num(pg.locator('#nums .num b').first.inner_text());confere(m2>1500,f'{larg}: mediana de casas {m2}')
        confere(pg.locator('#gDisp circle').count()>20,f'{larg}: dispersão desenhada');confere(pg.locator('#tNossos tbody tr').count()>0,f'{larg}: nossos imóveis listados')
        confere('http' not in pg.evaluate("fetch('/app/dados/precos.json').then(r=>r.text()).then(t=>JSON.stringify(JSON.parse(t).mercado))"),f'{larg}: anúncios de terceiros sem link')
        foto(pg,f'precos_{larg}');print(larg,'preços: terrenos',m0,'| vila',v,m1,'| casas',m2)
        # ---- Simulador
        pg.goto(B+'/app/simulador/index.html?c=terreno&v=Pre%C3%A1&p=900000&a=1000');pg.wait_for_selector('#sNums .num b')
        confere(pg.input_value('[data-k=precoT]')=='900000' and pg.input_value('[data-k=areaT]')=='1000',f'{larg}: simulador recebe preço e área do link')
        pg.goto(B+'/app/simulador/index.html?c=terreno&v=Tatajuba');pg.wait_for_selector('#sNums .num b');tj=pg.inner_text('#sForm')
        confere('Valores de Tatajuba: em breve' in tj and 'Terrenos em Tatajuba' not in tj and pg.input_value('[data-k=vila]')=='Tatajuba' and 'Tatajuba (em breve)' in pg.inner_text('[data-k=vila]'),f'{larg}: simulador diz em breve para Tatajuba')
        for caso in ('terreno','casa','airbnb','bangalos','pousada'):
            pg.check(f'input[name=caso][value={caso}]',force=True);pg.wait_for_timeout(120)
            ns=[x.inner_text() for x in pg.locator('#sNums .num b').all()];ver=pg.inner_text('#sVer')
            confere(len(ns)>=3 and all('NaN' not in x and 'undefined' not in x and x.strip() not in ('','—') for x in ns),f'{larg}: {caso} números {ns}')
            confere('renda fixa' in ver and 'NaN' not in ver,f'{larg}: {caso} veredito')
            mt=float(pg.input_value('[data-k=manut]'));confere(mt>0 and pg.locator('[data-k=cond]').count()==1 and pg.locator('[data-k=iptu]').count()==1 and pg.locator('[data-k=outros]').count()==1,f'{larg}: {caso} custo de manter com manutenção ({mt}), condomínio, IPTU e outros')
            if caso in('terreno','casa'):
                cm=lambda:num(pg.locator('#sNums .num b').nth(1).inner_text());c0=cm();confere(abs(c0-mt)<=1,f'{larg}: {caso} custo de manter = manutenção ({c0} x {mt})')
                pg.fill('[data-k=cond]','500');pg.fill('[data-k=iptu]','1200');confere(abs(cm()-mt-600)<=1 and 'de condomínio' in pg.inner_text('#sNums') and 'de IPTU' in pg.inner_text('#sNums'),f'{larg}: {caso} condomínio e IPTU somam no custo ({cm()})')
                pg.fill('[data-k=cond]','');pg.fill('[data-k=iptu]','');confere(abs(cm()-mt)<=1,f'{larg}: {caso} custo volta sem condomínio e IPTU')
            confere(pg.locator('#sPdf').is_visible(),f'{larg}: {caso} botão de exportar em PDF')
            confere('Valorização do imóvel, por' in pg.inner_text('#sNums') and '% ao ano sobre' in pg.inner_text('#sNums'),f'{larg}: {caso} mostra a valorização em reais')
            pg.select_option('[data-k=anos]','5');pg.wait_for_timeout(80);confere(pg.input_value('[data-k=anos]')=='5' and 'Em 5 anos' in pg.inner_text('#sVer'),f'{larg}: {caso} prazo de 5 anos fica escolhido');pg.select_option('[data-k=anos]','10');pg.wait_for_timeout(80)
            confere(pg.locator('#sGraf path').count()==2 and pg.locator('#sCen tbody tr').count()==3,f'{larg}: {caso} gráfico e cenários')
            if caso in('casa','airbnb','pousada'):
                pg.click('[data-modo=construir]');confere(pg.locator('[data-k=obraM2]').count()==1,f'{larg}: {caso} modo construir');pg.click('[data-modo=pronto]')
            print(larg,caso,ns)
            if caso=='airbnb':
                a=pg.locator('#sNums .num b').nth(1).inner_text();pg.click('[data-chips=ocup] button[data-v="60"]');c=pg.locator('#sNums .num b').nth(1).inner_text();confere(num(c)>num(a),f'{larg}: ocupação maior rende mais ({a} → {c})')
                pg.click('[data-visao=ano]');d=pg.locator('#sNums .num b').nth(1).inner_text();confere(abs(num(d)-12*num(c))<=12,f'{larg}: visão anual = 12 × mensal ({c} → {d})');foto(pg,f'simulador_{larg}')
                sob=lambda:num(pg.locator('#sNums .num b').nth(1).inner_text());di=float(pg.input_value('[data-k=diaria]'));op=float(pg.input_value('[data-k=opex]'));base=sob()
                pg.fill('[data-k=revPac]','30000');e1=(30000-di*7*.6)*(1-op/100);confere(abs(sob()-base-e1)<=3 and 'Réveillon e dos feriados' in pg.inner_text('#sNums'),f'{larg}: pacote do Réveillon entra na conta ({base} → {sob()}, esperado +{e1:.0f})')
                pg.fill('[data-k=ferDiaria]','1500');e2=e1+(1500*12-di*12*.6)*(1-op/100);confere(abs(sob()-base-e2)<=3,f'{larg}: diária de feriado entra na conta ({sob()}, esperado +{e2:.0f})');foto(pg,f'simulador_feriados_{larg}')
                pg.fill('[data-k=revPac]','');pg.fill('[data-k=ferDiaria]','');confere(abs(sob()-base)<=1 and 'Réveillon e dos feriados' not in pg.inner_text('#sNums'),f'{larg}: campos de feriado vazios voltam à conta normal')
        pg.evaluate("()=>{window.print=()=>{window.__imp=(window.__imp||0)+1}}");pg.click('#sPdf');pg.wait_for_timeout(350)
        confere(pg.evaluate('window.__imp||0')==1 and 'Simulação feita em' in pg.inner_text('#sCabQ',timeout=2000) if not pg.locator('#semExp[open]').count() else True,f'{larg}: exportar em PDF chama a impressão ou avisa que a conta não tem exportação')
        if pg.locator('#semExp[open]').count():pg.click('#semExp [data-x]')
        confere(pg.evaluate('document.documentElement.scrollWidth')<=larg+1,f'{larg}: Simulador com rolagem lateral')
        confere(pg.locator('#sFontes li a').count()>=6,f'{larg}: fontes com link')
        # ---- gráfico de preços: só o anúncio da Terra Ventos abre ao clicar; os de terceiros ficam só em números
        pg.goto(B+'/app/precos/index.html');pg.wait_for_selector('svg circle[data-i]');pg.evaluate("void(window.__ab=[],window.open=u=>{window.__ab.push(u)})")
        def ponto(cor,quer):
            for c in pg.locator(f'svg circle[fill="{cor}"]').all()[:40]:
                c.scroll_into_view_if_needed();b=c.bounding_box();x,y=b['x']+b['width']/2,b['y']+b['height']/2;pg.mouse.move(x,y)
                if ('Anúncio da Terra Ventos' in pg.inner_text('.dica-g'))==quer and not pg.locator('.dica-g').is_hidden():pg.mouse.click(x,y);return True
            return False
        confere(ponto('#15242f',False) and pg.evaluate('window.__ab.length')==0,f'{larg}: ponto de terceiro no gráfico não abre nada')
        confere(ponto('#c4803d',True) and pg.evaluate("window.__ab.length==1&&window.__ab[0].startsWith('https://www.terraventos.com/propriedade/')"),f'{larg}: ponto da Terra Ventos no gráfico abre o anúncio '+str(pg.evaluate('window.__ab')))
        # ---- Top picks na página inicial
        BT='#btTop' if larg<960 else '#btTopMapa';NM='#btTop b' if larg<960 else '#btTopMapa'   # no celular o botão dourado fica na folha
        pg.goto(B+'/app/index.html');pg.wait_for_selector(BT+':not([hidden])',timeout=20000)
        confere(pg.locator('.abas a[aria-current=page]').inner_text().startswith('Mapa'),f'{larg}: menu na página inicial');foto(pg,f'home_{larg}')
        pg.click(BT);pg.wait_for_selector('#lista .tp');n=pg.locator('#lista li button').count();confere(1<=n<=8,f'{larg}: Top picks lista {n}')
        confere(pg.inner_text(NM).strip() in pg.inner_text('#conta') and pg.inner_text(NM).strip() in ('Melhores escolhas','Top picks','Mejores opciones','Meilleurs choix','Scelte migliori') and not pg.locator('#topNota').is_hidden(),f'{larg}: aviso dos Top picks')
        print(larg,'top picks:',[x.inner_text().replace('\n',' | ')[:110] for x in pg.locator('#lista li button').all()][:8]);foto(pg,f'top_{larg}')
        pg.click(BT);confere(pg.locator('#lista li button').count()>n,f'{larg}: desligar os Top picks devolve a lista')
        pg.goto(B+'/app/index.html#top');pg.reload();pg.wait_for_selector('#lista .tp');confere(pg.get_attribute('#btTop','aria-pressed')=='true',f'{larg}: /app#top liga os Top picks')
        pg.goto(B+'/app/consulta/index.html#cruz');pg.wait_for_selector('#lst li');confere(pg.locator('.abas a[aria-current=page]').inner_text().startswith('Leis'),f'{larg}: menu na consulta')
        cx.close()
    print('falhas:',falhas);print(er)
