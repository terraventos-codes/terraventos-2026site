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
B=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8123'
C=B+'/app/consulta/index.html' if '8123' in B else B+'/app/consulta/'
A=B+'/app/index.html' if '8123' in B else B+'/app'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':420,'height':900},locale='pt-BR');pg.route('**/api/raiox**',api);er=[];pg.on('pageerror',lambda e:er.append(str(e)));pg.on('response',lambda r:r.status>399 and er.append(f'{r.status} {r.url}'))
    for m in('acarau','cruz','camocim','jijoca','itarema','amontada','barroquinha'):
        pg.goto(C+'#'+m);pg.reload();entra(pg);pg.wait_for_selector('#lst li');pg.wait_for_selector('#rt table');print('##',m,pg.locator('#lst li').count(),pg.inner_text('#rip p'),'largura',pg.evaluate('document.documentElement.scrollWidth'))
        pg.screenshot(path=f'/tmp/k_{m}.png',full_page=True)
        for q in('altura','recuo','pousada','duna','lote mínimo','faixa de praia','condominio','Tatajuba'):
            t=time.time();pg.fill('#q',q);pg.press('#q','Enter');pg.wait_for_selector('#achados .n, #achados p:has-text("Nada sobre")');print(' ',q,'|',pg.inner_text('#achados').split('\n')[0],'|',(pg.inner_text('#achados .ac') if pg.locator('#achados .ac').count() else '').replace('\n',' ')[:170],round(time.time()-t,2))
        pg.screenshot(path=f'/tmp/kb_{m}.png')
    hs=pg.evaluate("[...document.querySelectorAll('#ficha a')].map(a=>a.href)");print(len(hs))
    d=b.new_page(viewport={'width':1200,'height':800},locale='pt-BR');d.on('pageerror',lambda e:er.append(str(e)));d.route('**/api/raiox**',api)
    d.goto(A+'?ver=-2.812,-40.350,14&camadas=mz');entra(d);d.wait_for_timeout(4000);d.screenshot(path='/tmp/k_map.png')
    print(er)
