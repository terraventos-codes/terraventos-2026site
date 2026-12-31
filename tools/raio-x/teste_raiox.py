import re,sys,time
import json,http.server,threading,functools,os
from playwright.sync_api import sync_playwright
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
def entra(pg):
    """A porta pede a senha da equipe. Ela vem da variável RAIOX_PORTA, nunca do código."""
    pg.wait_for_function("document.querySelector('#ctEquipe')&&!document.querySelector('#ctEntrar').hidden||!document.querySelector('#portaF').hidden||!document.documentElement.classList.contains('trancado')",timeout=20000)
    if pg.locator('#ctEquipe').is_visible():pg.click('#ctEquipe')   # a senha da equipe fica atrás de "Sou da equipe"; quem não é da equipe entra com conta própria
    if pg.evaluate("document.documentElement.classList.contains('trancado')"):
        s=os.environ.get('RAIOX_PORTA')
        if not s:   # sem a senha da equipe o teste entra como convidado: a conta é respondida aqui mesmo, nada sai para a internet (a lista interna fica de fora)
            pg.route('**/api/conta',lambda r:r.fulfill(json={'ok':True,'eu':{'id':'teste','nome':'Convidado de Teste','email':'teste@exemplo.com','status':'aprovado','admin':True,'cod':'TESTE1','ind':{'cad':0,'apr':0}}}))
            pg.evaluate("localStorage.setItem('tv-raiox-sessao','teste')");pg.reload();pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000);return
        pg.fill('#email','teste@terraventos.com');pg.fill('#senha',s);pg.press('#senha','Enter');pg.click('#termo .te-ok');pg.wait_for_function("!document.documentElement.classList.contains('trancado')",timeout=30000)
CAR='CE-2304251-'+'A'*32
calls=[]
def api(r):
    q=r.request
    if q.method=='GET':
        return r.fulfill(json={'car':[{'type':'Feature','geometry':{'type':'Polygon','coordinates':[[[-40.42,-2.83],[-40.39,-2.83],[-40.39,-2.80],[-40.42,-2.80],[-40.42,-2.83]]]},'properties':{'c':CAR,'s':'AT','a':50,'t':'IRU','k':''}}],'emb':[]})
    b=json.loads(q.post_data)
    if b.get('a') in('interno','visita'):return r.fulfill(json={'erro':'sem_lista'})   # lista interna e registro de visitas não entram neste teste
    calls.append(b['servico'])
    d={'rr_saldo':{'ok':True,'dados':{'balance':100}},'car_dados':{'ok':True,'dados':{'cadastrante':{'nome':'X'},'dados_basicos':{'nome_imovel':'Sítio Teste','area':50},'titulares':[{'nome':'Fulano <b>','cpfCnpj':'***.111'}],'matriculas':[{'numero':'123','livro':'2','area':50,'cod_imovel_incra':'950.123.456.789-0','municipioCartorio':{'nome':'Cruz'},'proprietarios':[{'nome':'Beltrano','cpf_cnpj':'222'}]}]}}}.get(b['servico'],{'ok':True,'vazio':True})
    r.fulfill(json=d)
def kml(lon,lat,m=30):
    d=m/111000/2;c=[(lon-d,lat-d),(lon+d,lat-d),(lon+d,lat+d),(lon-d,lat+d),(lon-d,lat-d)]
    open('/tmp/y.kml','w').write('<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>T</name><Polygon><outerBoundaryIs><LinearRing><coordinates>'+' '.join(f'{x},{y},0' for x,y in c)+'</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>')
P={'Marinha':(-40.570112,-2.842230),'Xavier':(-41.065697,-2.896153),'Bitupita':(-41.26758,-2.88881),'Curimas':(-41.222,-2.897),'Tatajuba vila':(-40.682,-2.862),'Guriu':(-40.590,-2.852),'Prea':(-40.40605,-2.8196),'Barrinha lote':(-40.356128,-2.810398),'Castelhano':(-40.337,-2.811),'Prea praia':(-40.4115,-2.8135),'Carrapateiras':(-40.312,-2.818),'Guajiru':(-39.915,-2.888),'Icaraizinho':(-39.647,-3.026)}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':420,'height':900},locale='pt-BR');er=[]
    pg.on('pageerror',lambda e:er.append(str(e)));pg.route('**/api/raiox**',api)
    pg.goto('http://127.0.0.1:8123/app/index.html');entra(pg);pg.wait_for_timeout(1500)
    for n,(x,y) in P.items():
        kml(x,y);pg.evaluate("window.__raiox.fecha()");pg.locator('#arq').set_input_files('/tmp/y.kml')
        try:pg.wait_for_selector('#res .verd',timeout=25000)
        except Exception:print('##',n,'FALHOU',pg.inner_text('#res')[:200],pg.inner_text('#erro'),er);continue
        r=pg.evaluate("[...document.querySelectorAll('#res .it')].map(i=>i.querySelector('i').className+' '+i.querySelector('b').innerText+' — '+i.querySelector('summary span').innerText)")
        print('\n##',n,'|',pg.inner_text('.verd h2'));print('\n'.join(r[:0]+[q for q in r if not re.search('SIGEF|cadastro amb|terra ind',q)])); print('QUADRO',pg.inner_text('.quad').replace('\n',' | '))
        if n in('Marinha','Tatajuba vila','Bitupita'):
            pg.evaluate("[...document.querySelectorAll('.it')].filter(i=>/permite|ZEEC|Linha da SPU|marinha/.test(i.innerText)).forEach(i=>i.open=true)");pg.screenshot(path=f'/tmp/s_{n[:4]}.png',full_page=True)
    pg2=b.new_page(viewport={'width':1200,'height':800},locale='pt-BR');pg2.on('pageerror',lambda e:er.append(str(e)));pg2.route('**/api/raiox**',api);pg2.goto('http://127.0.0.1:8123/app/index.html');entra(pg2);pg2.wait_for_timeout(1500);pg2.click('#praias button:nth-child(6)');pg2.click('#btCamadas');pg2.check('input[value=zeec]');pg2.wait_for_timeout(2500);pg2.check('input[value=praia]');pg2.check('input[value=mz]');pg2.wait_for_timeout(2500);pg2.screenshot(path='/tmp/s_map.png')
    print(er)
