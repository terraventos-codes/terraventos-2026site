"""Kite Coast Land Report: isca em inglês para compradores de fora, com os preços pedidos por vila em euro, dólar e real.
Grava em public/kite-coast-land-report/:
   index.html            página curta, feita para a pessoa deixar o e-mail (pouco texto, fotos, três números, mapa, formulário)
   issue-NN/index.html   o relatório completo, sem indexação, que vira o PDF e pode ser lido no navegador
   kite-coast-land-report-NN-eur.pdf e -usd.pdf   (com --pdf) o relatório completo, liberado depois do cadastro
Lê public/app/dados/precos.json, temporada.json e indices.json (do 12_mercado.py) e busca o câmbio oficial no Banco Central
(PTAX venda, séries SGS 1 e 21619); guarda em public/app/dados/cambio.json e usa essa cópia se estiver sem rede.
   python3 tools/raio-x/14_relatorio.py [numero_da_edicao] [--pdf]
   python3 tools/raio-x/14_relatorio.py [numero_da_edicao] --pt [--pdf]   a mesma edição em português: grava só issue-NN-pt/index.html e, com --pdf, kite-coast-land-report-NN-pt.pdf (em reais)
Os textos acompanham os números: rode de novo, com --pdf, depois de cada coleta. Só entram medianas e contagens;
anúncio de terceiro nunca aparece com nome, link ou anunciante. report.css, report.js e img/ não são gerados."""
import json,math,os,sys,html,datetime,urllib.request
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');DD=R+'/public/app/dados/';PASTA=R+'/public/kite-coast-land-report/'
ARGS=[a for a in sys.argv[1:] if not a.startswith('--')];ED=int(ARGS[0]) if ARGS else 1;NN=f'{ED:02d}'
PT='--pt' in sys.argv;tx=lambda en,pt:pt if PT else en   # --pt: os mesmos números, com os textos e o formato de número em português
p=json.load(open(DD+'precos.json'));t=json.load(open(DD+'temporada.json'));ix={x['id']:x for x in json.load(open(DD+'indices.json'))['itens']}

# ---------- câmbio oficial: média de cada mês dos últimos dez anos e a última cotação ----------
def cambio():
    try:
        hoje=datetime.date.today();ini=hoje.replace(year=hoje.year-10)+datetime.timedelta(days=2);S={}
        for nome,serie in (('usd',1),('eur',21619)):
            u=f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{serie}/dados?formato=json&dataInicial={ini:%d/%m/%Y}&dataFinal={hoje:%d/%m/%Y}'
            S[nome]=[(x['data'][6:]+'-'+x['data'][3:5]+'-'+x['data'][:2],float(x['valor'])) for x in json.load(urllib.request.urlopen(u,timeout=60))]
        meses={}
        for nome in S:
            for d,v in S[nome]:meses.setdefault(d[:7],{}).setdefault(nome,[]).append(v)
        c=dict(fonte='Banco Central do Brasil, PTAX venda, séries SGS 1 (dólar) e 21619 (euro)',ate=S['usd'][-1][0],usd=S['usd'][-1][1],eur=S['eur'][-1][1],
            pico={n:list(max(S[n],key=lambda x:x[1])) for n in S},
            meses=[[m,round(sum(v['usd'])/len(v['usd']),4),round(sum(v['eur'])/len(v['eur']),4)] for m,v in sorted(meses.items()) if 'usd' in v and 'eur' in v])
        json.dump(c,open(DD+'cambio.json','w'),ensure_ascii=False,separators=(',',':'));return c
    except Exception as x:
        print('câmbio: sem rede, usando a cópia de cambio.json (',x,')');return json.load(open(DD+'cambio.json'))
FX=cambio();eu,us=FX['eur'],FX['usd']

L=[dict(t='casa' if m[0] else 'terreno',v=p['vilas'][m[1]],p=m[2],a=m[3],m=m[4],f=p['faixas'][m[5]]) for m in p['mercado']]+p['tv']
def quantil(v,q):
    s=sorted(v);i=(len(s)-1)*q;a=math.floor(i);return s[a]+(s[min(a+1,len(s)-1)]-s[a])*(i-a)
def est(v):
    s=[x for x in v if x is not None]
    return dict(n=len(s),med=round(quantil(s,.5)) if s else None,q1=round(quantil(s,.25)) if len(s)>=4 else None,q3=round(quantil(s,.75)) if len(s)>=4 else None)
def grupo(linhas,chave,minimo=5):
    g={}
    for x in linhas:
        if x['m'] is not None:g.setdefault(x[chave],[]).append(x['m'])
    return [dict(k=k,**est(v)) for k,v in g.items() if len(v)>=minimo]
e=html.escape;nf=lambda n:f'{round(n):,}'.replace(',','.') if PT else f'{round(n):,}'
dc=lambda x,d=2:f'{x:.{d}f}'.replace('.',',') if PT else f'{x:.{d}f}'   # decimal com vírgula em português
rs=lambda n,s='':f'<span class="m" data-v="{round(n)}"{" data-s=" + chr(34) + s + chr(34) if s else ""}>R$ {nf(n)}{s}</span>'   # o report.js troca para euro ou dólar
MES=tx('January February March April May June July August September October November December','janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro').split()
def data(d):a,m,dd=d.split('-')[:3];return f'{int(dd)}{"º" if int(dd)==1 else ""} de {MES[int(m)-1]} de {a}' if PT else f'{int(dd)} {MES[int(m)-1]} {a}'
mesano=lambda d:f'{MES[int(d[5:7])-1]}{" de" if PT else ""} {d[:4]}'
NOME={'(sede ou sem vila)':'(town)','(sede e lagoas)':'(town and lagoons)','(sede e praias)':'(town and beaches)'}
def vila(v):
    if PT:return v
    for a,b in NOME.items():v=v.replace(a,b)
    return v
FAIXA={'frente mar (até 100 m)':'Beachfront, up to 100 m','100 a 500 m':'100 to 500 m','500 m a 1 km':'500 m to 1 km','1 a 3 km':'1 to 3 km','mais de 3 km':'More than 3 km'}
if PT:FAIXA={'frente mar (até 100 m)':'Frente mar, até 100 m','100 a 500 m':'100 a 500 m','500 m a 1 km':'500 m a 1 km','1 a 3 km':'1 a 3 km','mais de 3 km':'Mais de 3 km'}
def barras(linhas,rotulo,un='/m²',topo=None):
    """Uma barra por linha: mediana (barra), metade central dos anúncios (traço) e os números por extenso."""
    topo=topo or min(max(max(r['med'],r['q3'] or 0) for r in linhas),max(r['med'] for r in linhas)*1.6);o=[]
    for r in linhas:
        fx=f'<u style="left:{min(99,r["q1"]/topo*100):.1f}%;width:{max(.5,(min(r["q3"],topo)-min(r["q1"],topo))/topo*100):.1f}%"></u>' if r['q1'] is not None else ''
        dica=(f'Metade dos anúncios pede entre {rs(r["q1"])} e {rs(r["q3"])}{un}' if PT else f'Half of the listings ask between {rs(r["q1"])} and {rs(r["q3"])}{un}') if r['q1'] is not None else tx('Too few listings to give a range','Poucos anúncios para dar uma faixa')
        o.append(f'<li tabindex="0"><span class="nm">{e(rotulo(r))}</span><span class="tr"><i style="width:{max(1,r["med"]/topo*100):.1f}%"></i>{fx}</span><span class="vl"><b>{rs(r["med"])}</b> <small>{nf(r["n"])} {tx("listings","anúncios")}</small></span><span class="dica">{dica}</span></li>')
    return '<ul class="bars">'+''.join(o)+'</ul>'
T=[x for x in L if x['t']=='terreno'];C=[x for x in L if x['t']=='casa']
tm=est([x['m'] for x in T]);cm=est([x['m'] for x in C]);cp=est([x['p'] for x in C])
MIN=20   # mesma régua da página Preços do app: vila com menos anúncios não ganha mediana
tv=sorted(grupo(T,'v',MIN),key=lambda r:-r['med']);cv=sorted(grupo(C,'v',MIN),key=lambda r:-r['med'])
NOMES3=[v for v in ('Preá','Jericoacoara','Tatajuba','Icaraizinho','Ilha do Guajiru','Barrinha') if any(r['k']==v for r in tv)][:3]   # a chamada só cita vila que está no ranking
fx={r['k']:r for r in grupo(T,'f',3)};tf=[dict(fx[f],k=FAIXA[f]) for f in p['faixas'] if f in fx and f in FAIXA];ndist=sum(r['n'] for r in tf)
TA=[x for x in T if x['m'] is not None and x['a']]
pt=[dict(k=n,**est([x['m'] for x in TA if a<=x['a']<b])) for a,b,n in ((0,1000,tx('Up to 1,000 m²','Até 1.000 m²')),(1000,5000,tx('1,000 to 5,000 m²','De 1.000 a 5.000 m²')),(5000,1e15,tx('Above 5,000 m²','Acima de 5.000 m²')))]
perto=[r for r in tf if r['k'] in (FAIXA['frente mar (até 100 m)'],FAIXA['100 a 500 m'])];longe=[r for r in tf if r['k'] in (FAIXA['1 a 3 km'],FAIXA['mais de 3 km'])]
vezes=min(r['med'] for r in perto)/max(r['med'] for r in longe)
QT=[('1',tx('1 bedroom','1 quarto')),('2',tx('2 bedrooms','2 quartos')),('3',tx('3 bedrooms','3 quartos')),('4',tx('4 or more bedrooms','4 quartos ou mais'))]
diarias=''.join(f'<li><b>{rs(t["todos"][k]["diaria"])}</b><span>{n}</span><small>{t["todos"][k]["n"]} {tx("listings","anúncios")}</small></li>' for k,n in QT if k in t['todos'])
oc=t['ocupacao'];top=tv[0]

# ---------- mapa do litoral: a linha de costa do app e a mediana de terreno em cada vila ----------
ONDE={'Bitupitá':(-41.268,-2.889),'Curimãs':(-41.222,-2.897),'Camocim (sede e praias)':(-40.84,-2.90),'Tatajuba':(-40.682,-2.862),'Guriú':(-40.59,-2.852),'Jericoacoara':(-40.513,-2.796),'Preá':(-40.406,-2.82),
  'Barrinha':(-40.356,-2.81),'Acaraú (sede ou sem vila)':(-40.12,-2.886),'Ilha do Guajiru':(-39.915,-2.888),'Icaraizinho':(-39.647,-3.026),'Moitas':(-39.71,-3.01),'Caetanos':(-39.57,-3.055)}
def mapa():
    W,H,x0,x1=1080,310,-41.34,-39.48;sx=W/(x1-x0);py=lambda la:120+(-2.78-la)*sx*.9;px=lambda lo:(lo-x0)*sx
    costa=[c for f in json.load(open(DD+'costa.json'))['features'] for c in ([f['geometry']['coordinates']] if f['geometry']['type']=='LineString' else f['geometry']['coordinates'])]
    linhas=''.join('<path d="M'+' L'.join(f'{px(lo):.1f} {py(la):.1f}' for lo,la in c[::3] if x0<=lo<=x1)+'"/>' for c in costa if sum(x0<=lo<=x1 for lo,la in c[::3])>1)
    pts=sorted([(px(ONDE[r['k']][0]),py(ONDE[r['k']][1]),r) for r in tv if r['k'] in ONDE]);o=[]
    for i,(x,y,r) in enumerate(pts):
        cima=i%2==0;ly=(36 if i%4==0 else 70) if cima else (H-58 if i%4==1 else H-22)
        o.append(f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x:.0f}" y2="{ly+(9 if cima else -31):.0f}"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{4+min(9,r["med"]/110):.1f}"/>'
          f'<text x="{x:.0f}" y="{ly-15:.0f}" class="mv">{e(vila(r["k"]).replace(" (town and beaches)","").replace(" (town)","").replace(" (sede e praias)","").replace(" (sede ou sem vila)","").replace(" (sede e lagoas)",""))}</text><text x="{x:.0f}" y="{ly+3:.0f}" class="mp m" data-v="{r["med"]}" data-s="/m²">R$ {nf(r["med"])}/m²</text>')
    return f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="{tx("Map of the coast with the median asking price for land in each village","Mapa do litoral com a mediana do preço pedido por terreno em cada vila")}"><text x="{tx(225,150)}" y="30" class="mar" text-anchor="middle">{tx("Atlantic Ocean","Oceano Atlântico")}</text><g class="costa">{linhas}</g><g class="pts">{"".join(o)}</g></svg>'

# ---------- euro e dólar contra o real: uma linha por moeda, rótulo na ponta, tabela embaixo ----------
M=FX['meses'][:-1]+[[FX['ate'][:7],us,eu]];m0=M[0];   # o mês corrente entra com a última cotação, igual ao texto
var=lambda a,b:round((b/a-1)*100)
m26=[x for x in M if x[0][:4]==FX['ate'][:4]];mu=sum(x[1] for x in m26)/len(m26);me=sum(x[2] for x in m26)/len(m26)
def grafico(ident='fx'):
    W,H,l,r,tp,b=600,330,30,86,14,30;lo=math.floor(min(min(x[1],x[2]) for x in M));hi=math.ceil(max(max(x[1],x[2]) for x in M)*10)/10
    X=lambda i:l+i*(W-l-r)/(len(M)-1);Y=lambda v:tp+(hi-v)*(H-tp-b)/(hi-lo)
    g=''.join(f'<line class="gr" x1="{l}" x2="{W-r}" y1="{Y(v):.1f}" y2="{Y(v):.1f}"/><text class="ax" x="{l-8}" y="{Y(v)+4:.1f}" text-anchor="end">{v}</text>' for v in range(lo,math.floor(hi)+1))
    g+=''.join(f'<text class="ax" x="{X(i):.1f}" y="{H-8}" text-anchor="middle">{m[0][:4]}</text>' for i,m in enumerate(M) if m[0][5:]=='01' and int(m[0][:4])%2==1)
    caminho=lambda k:'M'+' L'.join(f'{X(i):.1f} {Y(m[k]):.1f}' for i,m in enumerate(M))
    fim=lambda k,cl,rot:f'<circle class="{cl}" cx="{X(len(M)-1):.1f}" cy="{Y(M[-1][k]):.1f}" r="4"/><text class="rt" x="{X(len(M)-1)+9:.1f}" y="{Y(M[-1][k])+4:.1f}">{rot} {dc(M[-1][k])}</text>'
    return (f'<svg viewBox="0 0 {W} {H}" class="fxs" role="img" aria-label="{tx("Monthly average of the euro and the US dollar in Brazilian reais over ten years","Média mensal do euro e do dólar em reais em dez anos")}" data-l="{l}" data-r="{r}" data-w="{W}">{g}'
      f'<path class="eur" d="{caminho(2)}"/><path class="usd" d="{caminho(1)}"/>{fim(2,"eur","€")}{fim(1,"usd","US$")}<line class="cr" y1="{tp}" y2="{H-b}" x1="-9" x2="-9"/></svg>')
def fxfig(tabela=True):
    anos=sorted({m[0][:4] for m in M});med=lambda a,k:sum(m[k] for m in M if m[0][:4]==a)/sum(1 for m in M if m[0][:4]==a)
    tab=''.join(f'<tr><th>{a}</th><td>{dc(med(a,2))}</td><td>{dc(med(a,1))}</td></tr>' for a in anos)
    if PT:return (f'<figure class="cartao graf"><figcaption><h2>Um euro e um dólar, em reais</h2><p>Média mensal da taxa de referência do Banco Central; o último ponto é {data(FX["ate"])}.</p><p class="leg"><span class="k eur"></span>Euro <span class="k usd"></span>Dólar</p></figcaption>'
      f'<div class="fxw">{grafico()}<div class="fxt" hidden></div></div><script type="application/json" class="fxd">{json.dumps(M,separators=(",",":"))}</script>'+(f'<details><summary>Ver as médias de cada ano</summary><table><thead><tr><th>Ano</th><th>€1 em R$</th><th>US$1 em R$</th></tr></thead><tbody>{tab}</tbody></table></details>' if tabela else '')+'</figure>')
    return (f'<figure class="cartao graf"><figcaption><h2>One euro and one dollar, in reais</h2><p>Monthly average of the Central Bank of Brazil\'s reference rate; the last point is {data(FX["ate"])}.</p><p class="leg"><span class="k eur"></span>Euro <span class="k usd"></span>US dollar</p></figcaption>'
      f'<div class="fxw">{grafico()}<div class="fxt" hidden></div></div><script type="application/json" class="fxd">{json.dumps(M,separators=(",",":"))}</script>'+(f'<details><summary>See the yearly averages</summary><table><thead><tr><th>Year</th><th>€1 in R$</th><th>US$1 in R$</th></tr></thead><tbody>{tab}</tbody></table></details>' if tabela else '')+'</figure>')
cambio_txt=f'Prices are collected in Brazilian reais and converted at the Central Bank of Brazil\'s reference rates of {data(FX["ate"])}: €1 = R$ {eu:.2f} and US$1 = R$ {us:.2f}.'
if PT:cambio_txt=f'Os preços são coletados em reais. Para euro e dólar, a conversão usa as taxas de referência do Banco Central de {data(FX["ate"])}: €1 = R$ {dc(eu)} e US$1 = R$ {dc(us)}.'
MOEDA='<div class="moeda" role="group" aria-label="'+tx('Currency','Moeda')+'"><button type="button" data-c="eur" aria-pressed="false">€</button><button type="button" data-c="usd" aria-pressed="false">US$</button><button type="button" data-c="brl" aria-pressed="true">R$</button></div>'
def cabeca(titulo,desc,canon,extra=''):
    return f'''<!doctype html>
<html lang="{tx('en','pt-BR')}" data-eur="{eu}" data-usd="{us}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{desc}">
{extra}<link rel="canonical" href="https://www.terraventos.com{canon}">
<meta property="og:type" content="article">
<meta property="og:title" content="Kite Coast Land Report">
<meta property="og:description" content="What land lists for in Preá, Jericoacoara, Tatajuba and the rest of Ceará's west coast, in euros and dollars.">
<meta property="og:url" content="https://www.terraventos.com/kite-coast-land-report/">
<meta property="og:image" content="https://www.terraventos.com/kite-coast-land-report/img/og.jpg">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=Poiret+One&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/kite-coast-land-report/report.css">
</head>'''
RODAPE=f'''<footer>
  <p>Terra Ventos · CRECI/CE 31013 · Preá, Ceará, Brazil · <a href="mailto:info@terraventos.com">info@terraventos.com</a> · <a href="https://wa.me/5585985572807">WhatsApp</a></p>
  <p>Asking prices from public listings collected by Terra Ventos on {data(p['coletado'])}, not closed sales. {e(cambio_txt)} Informational only: not a valuation, a legal opinion or an investment recommendation.</p>
</footer>
<script src="/medir.js" defer></script>
<script src="/kite-coast-land-report/report.js" defer></script>
</body>
</html>
'''
if PT:RODAPE=f'''<footer>
  <p>Terra Ventos · CRECI/CE 31013 · Preá, Ceará · <a href="mailto:info@terraventos.com">info@terraventos.com</a> · <a href="https://wa.me/5585985572807">WhatsApp</a></p>
  <p>Preços pedidos em anúncios públicos coletados pela Terra Ventos em {data(p['coletado'])}, não vendas fechadas. {e(cambio_txt)} Material informativo: não é avaliação de imóvel, parecer jurídico nem recomendação de investimento.</p>
</footer>
<script src="/medir.js" defer></script>
<script src="/kite-coast-land-report/report.js" defer></script>
</body>
</html>
'''
FORM=f'''<form id="f" class="form" novalidate>
    <h2>Get the full report</h2>
    <p class="peq">Free PDF. Download it as soon as you sign up.</p>
    <label>Name<input name="name" autocomplete="name" required maxlength="120"></label>
    <label>Email<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
    <div class="duo"><label>Country<input name="paisEstado" autocomplete="country-name" maxlength="80"></label>
    <label>I am<select name="perfil"><option value="buyer">Looking to buy</option><option value="investor">An investor</option><option value="owner">An owner or seller</option><option value="broker">A broker or adviser</option><option value="other">Just curious</option></select></label></div>
    <input name="site" class="pote" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="bt ouro" type="submit">Get the free PDF</button>
    <p class="msg" id="msg" role="status"></p>
    <p class="baixa" id="baixa" hidden><a class="bt ouro" id="pdf" href="/kite-coast-land-report/kite-coast-land-report-{NN}-eur.pdf" data-eur="/kite-coast-land-report/kite-coast-land-report-{NN}-eur.pdf" data-usd="/kite-coast-land-report/kite-coast-land-report-{NN}-usd.pdf" download>Download the free report</a><span class="peq moeda-p">The report shows prices in <span id="pdf-m">euros</span>. <button type="button" class="troca" id="pdf-t">Show US dollars instead</button></span><a class="lk" href="/kite-coast-land-report/issue-{NN}/">Read it online</a></p>
    <p class="peq fim">We email each new issue and the plots that passed X-Ray. Leave the list at any time. <a href="/app/privacidade/">Privacy policy</a> (in Portuguese).</p>
  </form>'''

# =============== página curta: foto, três números, mapa e formulário ===============
curta=cabeca("Kite Coast Land Report: land prices in Preá, Jericoacoara and Ceará's west coast",
  f"Free report: asking prices for land on the west coast of Ceará, Brazil, village by village, in euros and dollars. {nf(p['total'])} listings from {p['fontes']} sources. By Terra Ventos.",'/kite-coast-land-report/')+f'''
<body class="lp">
<section class="heroi">
  <header class="top"><a href="/" aria-label="Terra Ventos, home"><img src="/kite-coast-land-report/img/logo-white.png" alt="Terra Ventos" class="logo"></a>{MOEDA}</header>
  <div class="heroi-c">
    <div class="heroi-t">
      <p class="ed">Issue {NN}, {mesano(p['coletado'])}</p>
      <h1>Kite Coast Land Report</h1>
      <p class="lead">What land really lists for in {', '.join(NOMES3[:-1])} and {len(tv)-len(NOMES3)+1} more villages of Brazil's kite coast. {nf(p['total'])} listings, in euros and dollars.</p>
    </div>
    {FORM}
  </div>
</section>
<main>
<section class="numeros">
  <div><b>{rs(top['med'])}</b><span>per m²: the median asking price for land in {e(vila(top['k']))}, the most expensive village</span></div>
  <div><b>{vezes:.1f}×</b><span>what land within 500 m of the sea lists for, against land beyond 1 km</span></div>
  <div><b>+{var(m0[2],eu)}%</b><span>{'more reais for each euro and each dollar than in '+mesano(m0[0]) if var(m0[2],eu)==var(m0[1],us) else 'more reais for each euro than in '+mesano(m0[0])+', and +'+str(var(m0[1],us))+'% for each dollar'}</span></div>
</section>

<section class="litoral">
  <h2>200 km of coast, one price map</h2>
  <p class="sub">Median asking price for land, village by village. Larger dots ask more.</p>
  <div class="rola">{mapa()}</div>
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>The five most expensive villages</h2><p>Median asking price for land per m². The PDF ranks all {len(tv)}.</p></figcaption>{barras(tv[:5],lambda r:vila(r['k']))}</figure>
  {fxfig(False)}
</section>

<section class="faixa">
  <div class="trio"><img src="/kite-coast-land-report/img/kite-beach.jpg" alt="Kites on the beach in Preá" width="900" height="900" loading="lazy"><img src="/kite-coast-land-report/img/house-pool.jpg" alt="Vila do Inglês, a Terra Ventos house in Preá, seen from the pool" width="1200" height="800" loading="lazy"><img src="/kite-coast-land-report/img/house-living.jpg" alt="Living room of Vila Conduru III, a Terra Ventos house in Preá" width="1200" height="800" loading="lazy"></div>
  <div>
    <h2>Also in the PDF</h2>
    <ul class="chips"><li>Every village, ranked</li><li>Distance from the sea</li><li>Plot size</li><li>Houses per built m²</li><li>Building costs</li><li>Airbnb nightly rates</li><li>Euro and dollar, ten years</li><li>How we count</li></ul>
    <p><a class="bt ouro" href="#f">Get the PDF</a></p>
  </div>
</section>

<section class="xray">
  <img src="/kite-coast-land-report/img/village.jpg" alt="Aerial view of a village and a river mouth on the coast" width="1400" height="788" loading="lazy">
  <div>
    <h2>Check a plot before you fall for the view</h2>
    <p>X-Ray is the tool behind this report. Paste a Google Maps link and it checks zoning, federal coastal land, protected areas, embargoes and title disputes, then compares the price with the market.</p>
    <p><a class="bt" href="/app/?lang=en">Request an invite to X-Ray</a></p>
  </div>
</section>
</main>
'''+RODAPE

# =============== relatório completo: vira o PDF ===============
completo=cabeca(f'Kite Coast Land Report, issue {NN}','The full Kite Coast Land Report by Terra Ventos.','/kite-coast-land-report/','<meta name="robots" content="noindex">\n')+f'''
<body class="rel">
<section class="capa-pdf"><img src="/kite-coast-land-report/img/cover.jpg" alt=""><div><img src="/kite-coast-land-report/img/logo-white.png" alt="Terra Ventos" class="logo"><h1>Kite Coast Land Report</h1><p>Issue {NN} · data collected on {data(p['coletado'])}</p><p class="moeda-pdf"></p></div></section>
<header class="top"><a href="/kite-coast-land-report/" aria-label="Kite Coast Land Report"><img src="/logo.avif" alt="Terra Ventos" width="132" height="44"></a>{MOEDA}</header>
<main>
<section class="capa">
  <div class="capa-t">
    <p class="ed">Issue {NN}, data collected on {data(p['coletado'])}</p>
    <h1>Kite Coast Land Report</h1>
    <p class="lead">What land and houses are listed for on the west coast of Ceará, Brazil, village by village. These are asking prices from {nf(p['total'])} listings across {p['fontes']} sources, counted once each.</p>
    <img class="foto" src="/kite-coast-land-report/img/hero-kites.jpg" alt="Kites on the beach in Preá" width="1449" height="800">
  </div>
  <figure class="cartao">
    <figcaption><h2>Land: median asking price per m²</h2><p>Bar: the middle listing. Dark line: the middle half of the listings. Villages with 20 or more listings. Tatajuba: coming soon.</p></figcaption>
    {barras(tv,lambda r:vila(r['k']))}
  </figure>
</section>

<section class="litoral">
  <h2>The coast at a glance</h2>
  <p class="sub">The coast from Bitupitá in the west to Icaraizinho in the east, about 200 km, with the median asking price for land per m² where there are 20 or more listings. Larger dots ask more. Village positions are approximate.</p>
  <div class="rola">{mapa()}</div>
</section>

<section class="tres">
  <h2>What the listings say</h2>
  <div class="cols">
    <p><b>{e(vila(top['k']))} asks the most for land.</b> The median there is {rs(top['med'])} per m² across {nf(top['n'])} listings, and half of them sit between {rs(top['q1'])} and {rs(top['q3'])}. Across the whole coast the median is {rs(tm['med'])}.</p>
    <p><b>Size moves the price more than the address.</b> Plots above 5,000 m² list at a median of {rs(pt[2]['med'])} per m². Plots up to 1,000 m² list at {rs(pt[0]['med'])}, and those in between at {rs(pt[1]['med'])}. Compare a plot only with others of its size.</p>
    <p><b>Near the sea, land lists for about {vezes:.1f} times as much.</b> Within 500 m of the water the medians run from {rs(min(r['med'] for r in perto))} to {rs(max(r['med'] for r in perto))} per m². Beyond 1 km they run from {rs(min(r['med'] for r in longe))} to {rs(max(r['med'] for r in longe))}. Only {nf(ndist)} of the {nf(tm['n'])} land listings state a distance, so read this as an indication.</p>
  </div>
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Land by distance from the sea</h2><p>Median asking price per m².</p></figcaption>{barras(tf,lambda r:r['k'])}</figure>
  <figure class="cartao"><figcaption><h2>Land by plot size</h2><p>Median asking price per m².</p></figcaption>{barras(pt,lambda r:r['k'])}</figure>
</section>

<section class="par fx">
  <div class="texto">
    <h2 class="gd">Your euro and your dollar buy more reais than a decade ago</h2>
    <p>On {data(FX['ate'])} one euro bought R$ {eu:.2f} and one US dollar R$ {us:.2f}. In {mesano(m0[0])} they bought R$ {m0[2]:.2f} and R$ {m0[1]:.2f}. That is {var(m0[2],eu)}% more reais for each euro and {var(m0[1],us)}% more for each dollar.</p>
    <p>At these rates, the median plot in {e(vila(top['k']))} lists at about €{nf(top['med']/eu)} or US${nf(top['med']/us)} per m².</p>
    <p>The real has been weaker than this: the euro peaked at R$ {FX['pico']['eur'][1]:.2f} in {mesano(FX['pico']['eur'][0])} and the dollar at R$ {FX['pico']['usd'][1]:.2f} in {mesano(FX['pico']['usd'][0])}. This year's averages were R$ {me:.2f} and R$ {mu:.2f}. Prices in Brazil also rose over the decade, and nobody knows where the rate goes next, so take this as context and not as a discount.</p>
  </div>
  {fxfig()}
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Houses: median asking price per built m²</h2><p>{nf(len(C))} house listings. The median asking price for a house is {rs(cp['med'])}.</p></figcaption>{barras(cv,lambda r:vila(r['k']),' per built m²')}</figure>
  <div class="texto">
    <img class="foto mini" src="/kite-coast-land-report/img/house-pool.jpg" alt="Vila do Inglês, a Terra Ventos house in Preá, seen from the pool" width="1200" height="800">
    <h2>Building instead of buying</h2>
    <p>The state builders' union puts the cost of a high-standard house in Ceará at {rs(ix['cub_a']['valor'])} per m² ({e(ix['cub_a']['ref'].replace('novembro de','November'))}), before design, pool and outdoor areas. The median house on this coast is listed at {rs(cm['med'])} per built m², land included.</p>
    <h2>Price cuts and dollar listings</h2>
    <p>{p['reducoes']['n']} portal listings show a previous price. The median cut was {p['reducoes']['mediana']}% and the largest {p['reducoes']['maior']}%. On international portals, {p['dolar']['n']} properties in the region are listed in dollars, with a median of about US$ {p['dolar']['mediana']/1e6:.2f} million.</p>
    <h2>The wider market</h2>
    <p>Brazil's benchmark interest rate is {str(ix['selic']['valor'])}% a year and inflation ran at {str(ix['ipca']['valor'])}% over twelve months. Residential sale prices rose {str(ix['fipezap_br']['valor'])}% in Brazil and {str(ix['fipezap_for']['valor'])}% in Fortaleza over twelve months (FipeZap). No index exists for these villages.</p>
  </div>
</section>

<section class="aluguel">
  <img class="foto" src="/kite-coast-land-report/img/house-living.jpg" alt="Living room of Vila Conduru III, a Terra Ventos house in Preá" width="1200" height="800">
  <div>
    <h2>Holiday rental: what a night is listed for</h2>
    <p class="sub">Median asking rate on Airbnb across {nf(t['n'])} listings in the region, for two guests and five nights in late February 2027, before cleaning fees.</p>
    <ul class="noites">{diarias}</ul>
    <p>On the calendars of {oc['d30']['n']} of those listings, the median share of nights already taken was {round(oc['d30']['mediana']*100)}% for the next 30 days and {round(oc['d90']['mediana']*100)}% for the next 90. A taken night can be a booking or the owner blocking the date, so this is not an occupancy rate.</p>
  </div>
</section>

<section class="metodo" id="method">
  <h2>How we count</h2>
  <ul>
    <li>These are asking prices, not closed sales. Deals usually close lower, and this report does not measure that discount.</li>
    <li>Listings come from property portals, local agencies' websites, public Instagram posts by local brokers and our own site. A property that appears in more than one source counts once.</li>
    <li>A village needs 20 or more listings with price and area to get a median. Smaller villages are left out until there is enough data.</li>
    <li>Tatajuba: coming soon. The few public listings there do not show the local market, so we are collecting real values with residents and local brokers before publishing a number.</li>
    <li>Not listing data: residents and local brokers told us in January 2027 that beachfront plots in Icaraizinho start at about R$ 2,000 per m². Most beachfront listings we found there ask less, so treat it as local word of mouth, not as a measured price.</li>
    <li>Areas or prices per m² outside any plausible range are left out of the medians.</li>
    <li>The village comes from the neighbourhood or the listing text. On portals, subdivisions in Jijoca often appear as Vila de Jericoacoara, which widens the Jericoacoara range.</li>
    <li>{e(cambio_txt)} Amounts in euros and dollars are rounded.</li>
    <li>Sources for the indices: Banco Central do Brasil, Fipe and Sinduscon-CE. Airbnb rates collected on {data(t['coletado'])}.</li>
  </ul>
</section>

<section class="xray fim-rel">
  <img src="/kite-coast-land-report/img/village.jpg" alt="Aerial view of a village and a river mouth on the coast" width="1400" height="788">
  <div>
    <h2>Check a plot before you fall for the view</h2>
    <p>X-Ray is the tool behind this report. Paste a Google Maps link or upload the plot's document and it cross-checks zoning, federal coastal land, protected areas, environmental embargoes and known title disputes in seven municipalities, then compares the asking price with listings of the same size and simulates the return.</p>
    <p>Access is by invitation and free in this phase. Request yours at <b>terraventos.com/app</b></p>
    <p class="so-tela"><a class="bt" href="/app/?lang=en">Request an invite to X-Ray</a></p>
  </div>
</section>
</main>
'''+RODAPE
# =============== o mesmo relatório em português (--pt): só o completo, que vira o PDF em reais ===============
if PT:
    onde=lambda v:{'Preá':'no Preá','Barrinha':'na Barrinha','Ilha do Guajiru':'na Ilha do Guajiru'}.get(v,'em '+v);Onde=lambda v:onde(v)[0].upper()+onde(v)[1:]
    pc=lambda x:str(x).replace('.',',')
    completo=cabeca(f'Kite Coast Land Report, edição {NN}','O Kite Coast Land Report da Terra Ventos, em português.',f'/kite-coast-land-report/issue-{NN}-pt/','<meta name="robots" content="noindex">\n')+f'''
<body class="rel">
<section class="capa-pdf"><img src="/kite-coast-land-report/img/cover.jpg" alt=""><div><img src="/kite-coast-land-report/img/logo-white.png" alt="Terra Ventos" class="logo"><h1>Kite Coast Land Report</h1><p>Preços de terrenos e casas no litoral oeste do Ceará</p><p>Edição {NN} · dados coletados em {data(p['coletado'])}</p><p class="moeda-pdf"></p></div></section>
<header class="top"><a href="/kite-coast-land-report/" aria-label="Kite Coast Land Report"><img src="/logo.avif" alt="Terra Ventos" width="132" height="44"></a>{MOEDA}</header>
<main>
<section class="capa">
  <div class="capa-t">
    <p class="ed">Edição {NN}, dados coletados em {data(p['coletado'])}</p>
    <h1>Kite Coast Land Report</h1>
    <p class="lead">Quanto se pede por terrenos e casas no litoral oeste do Ceará, vila por vila. São preços pedidos em {nf(p['total'])} anúncios de {p['fontes']} fontes, cada imóvel contado uma vez.</p>
    <img class="foto" src="/kite-coast-land-report/img/hero-kites.jpg" alt="Kites na praia do Preá" width="1449" height="800">
  </div>
  <figure class="cartao">
    <figcaption><h2>Terrenos: mediana do preço pedido por m²</h2><p>Barra: o anúncio do meio. Traço escuro: a metade central dos anúncios. Vilas com 20 anúncios ou mais. Tatajuba: em breve.</p></figcaption>
    {barras(tv,lambda r:vila(r['k']))}
  </figure>
</section>

<section class="litoral">
  <h2>O litoral de relance</h2>
  <p class="sub">A costa de Bitupitá, a oeste, até Icaraizinho, a leste: cerca de 200 km, com a mediana do preço pedido por m² de terreno onde há 20 anúncios ou mais. Ponto maior pede mais. A posição das vilas é aproximada.</p>
  <div class="rola">{mapa()}</div>
</section>

<section class="tres">
  <h2>O que os anúncios dizem</h2>
  <div class="cols">
    <p><b>{Onde(top['k'])} se pede o maior preço por terreno.</b> A mediana lá é de {rs(top['med'])} por m² em {nf(top['n'])} anúncios, e metade deles fica entre {rs(top['q1'])} e {rs(top['q3'])}. No litoral inteiro, a mediana é de {rs(tm['med'])}.</p>
    <p><b>O tamanho mexe mais no preço do que o endereço.</b> Terrenos acima de 5.000 m² são anunciados por uma mediana de {rs(pt[2]['med'])} por m². Os de até 1.000 m² saem por {rs(pt[0]['med'])}, e os do meio por {rs(pt[1]['med'])}. Compare um terreno só com outros do mesmo porte.</p>
    <p><b>Perto do mar, o terreno é anunciado por cerca de {dc(vezes,1)} vezes mais.</b> A até 500 m da água, as medianas vão de {rs(min(r['med'] for r in perto))} a {rs(max(r['med'] for r in perto))} por m². A mais de 1 km, vão de {rs(min(r['med'] for r in longe))} a {rs(max(r['med'] for r in longe))}. Só {nf(ndist)} dos {nf(tm['n'])} anúncios de terreno informam a distância, então leia isso como indicação.</p>
  </div>
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Terrenos por distância do mar</h2><p>Mediana do preço pedido por m².</p></figcaption>{barras(tf,lambda r:r['k'])}</figure>
  <figure class="cartao"><figcaption><h2>Terrenos por tamanho</h2><p>Mediana do preço pedido por m².</p></figcaption>{barras(pt,lambda r:r['k'])}</figure>
</section>

<section class="par fx">
  <div class="texto">
    <h2 class="gd">O euro e o dólar compram mais reais do que há dez anos</h2>
    <p>Em {data(FX['ate'])}, um euro comprava R$ {dc(eu)} e um dólar, R$ {dc(us)}. Em {mesano(m0[0])}, compravam R$ {dc(m0[2])} e R$ {dc(m0[1])}. São {var(m0[2],eu)}% mais reais por euro e {var(m0[1],us)}% mais por dólar. É parte do que traz o comprador de fora para este litoral.</p>
    <p>Nessas cotações, o terreno mediano {onde(top['k'])} é anunciado por cerca de € {nf(top['med']/eu)} ou US$ {nf(top['med']/us)} por m².</p>
    <p>O real já esteve mais fraco: o euro chegou a R$ {dc(FX['pico']['eur'][1])} em {mesano(FX['pico']['eur'][0])} e o dólar, a R$ {dc(FX['pico']['usd'][1])} em {mesano(FX['pico']['usd'][0])}. As médias deste ano foram de R$ {dc(me)} e R$ {dc(mu)}. Os preços no Brasil também subiram nesses dez anos, e ninguém sabe para onde o câmbio vai; leia como contexto, não como desconto.</p>
  </div>
  {fxfig()}
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Casas: mediana do preço pedido por m² construído</h2><p>{nf(len(C))} anúncios de casa. A mediana do preço pedido por uma casa é de {rs(cp['med'])}.</p></figcaption>{barras(cv,lambda r:vila(r['k']),' por m² construído')}</figure>
  <div class="texto">
    <img class="foto mini" src="/kite-coast-land-report/img/house-pool.jpg" alt="Vila do Inglês, casa da Terra Ventos no Preá, vista da piscina" width="1200" height="800">
    <h2>Construir em vez de comprar pronto</h2>
    <p>O sindicato da construção do Ceará calcula o custo de uma casa de alto padrão em {rs(ix['cub_a']['valor'])} por m² ({e(ix['cub_a']['ref'])}), sem projeto, piscina nem área externa. A casa mediana deste litoral é anunciada por {rs(cm['med'])} por m² construído, com o terreno.</p>
    <h2>Reduções de preço e anúncios em dólar</h2>
    <p>{p['reducoes']['n']} anúncios de portal mostram um preço anterior. A redução mediana foi de {pc(p['reducoes']['mediana'])}% e a maior, de {pc(p['reducoes']['maior'])}%. Em portais internacionais, {p['dolar']['n']} imóveis da região são anunciados em dólar, com mediana de cerca de US$ {dc(p['dolar']['mediana']/1e6)} {'milhão' if p['dolar']['mediana']<2e6 else 'milhões'}.</p>
    <h2>O mercado em volta</h2>
    <p>A taxa básica de juros do Brasil está em {pc(ix['selic']['valor'])}% ao ano e a inflação foi de {pc(ix['ipca']['valor'])}% em doze meses. O preço de venda de imóveis residenciais subiu {pc(ix['fipezap_br']['valor'])}% no Brasil e {pc(ix['fipezap_for']['valor'])}% em Fortaleza em doze meses (FipeZap). Não existe índice para estas vilas.</p>
  </div>
</section>

<section class="aluguel">
  <img class="foto" src="/kite-coast-land-report/img/house-living.jpg" alt="Sala da Vila Conduru III, casa da Terra Ventos no Preá" width="1200" height="800">
  <div>
    <h2>Aluguel por temporada: quanto se pede por noite</h2>
    <p class="sub">Mediana da diária pedida no Airbnb em {nf(t['n'])} anúncios da região, para dois hóspedes e cinco noites no fim de fevereiro de 2027, sem a taxa de limpeza.</p>
    <ul class="noites">{diarias}</ul>
    <p>Nos calendários de {oc['d30']['n']} desses anúncios, a mediana de noites já tomadas era de {round(oc['d30']['mediana']*100)}% nos 30 dias seguintes e de {round(oc['d90']['mediana']*100)}% nos 90 dias. Noite tomada pode ser reserva ou bloqueio do dono, então isso não é taxa de ocupação.</p>
  </div>
</section>

<section class="metodo" id="method">
  <h2>Como contamos</h2>
  <ul>
    <li>São preços pedidos, não vendas fechadas. O negócio costuma fechar abaixo, e este relatório não mede esse desconto.</li>
    <li>Os anúncios vêm de portais imobiliários, sites de imobiliárias locais, posts públicos de corretores locais no Instagram e do nosso site. Imóvel que aparece em mais de uma fonte conta uma vez.</li>
    <li>Uma vila precisa de 20 anúncios ou mais, com preço e área, para ganhar mediana. Vilas menores ficam de fora até haver dado suficiente.</li>
    <li>Tatajuba: em breve. Os poucos anúncios públicos de lá não mostram o mercado local; estamos reunindo valores reais com moradores e corretores antes de publicar um número.</li>
    <li>Não é dado de anúncio: moradores e corretores locais nos disseram em janeiro de 2027 que terreno frente mar em Icaraizinho parte de cerca de R$ 2.000 por m². A maioria dos anúncios de frente mar que achamos lá pede menos; trate como informação de boca a boca, não como preço medido.</li>
    <li>Áreas ou preços por m² fora de qualquer faixa plausível ficam de fora das medianas.</li>
    <li>A vila vem do bairro ou do texto do anúncio. Nos portais, loteamentos de Jijoca aparecem muitas vezes como Vila de Jericoacoara, o que alarga a faixa de Jericoacoara.</li>
    <li>{e(cambio_txt)} Os valores em euro e dólar são arredondados.</li>
    <li>Fontes dos índices: Banco Central do Brasil, Fipe e Sinduscon-CE. Diárias do Airbnb coletadas em {data(t['coletado'])}.</li>
  </ul>
</section>

<section class="xray fim-rel">
  <img src="/kite-coast-land-report/img/village.jpg" alt="Vista aérea de uma vila e da foz de um rio no litoral" width="1400" height="788">
  <div>
    <h2>Confira o terreno antes de se apaixonar pela vista</h2>
    <p>O Raio-X é a ferramenta por trás deste relatório. Cole um link do Google Maps ou envie o documento do terreno: ele cruza zoneamento, terreno de marinha, áreas protegidas, embargos ambientais e conflitos de matrícula conhecidos em sete municípios, compara o preço pedido com anúncios do mesmo porte e simula o retorno.</p>
    <p>O acesso é por convite e gratuito nesta fase. Peça o seu em <b>terraventos.com/app</b></p>
    <p class="so-tela"><a class="bt" href="/app/">Pedir convite para o Raio-X</a></p>
  </div>
</section>
</main>
'''+RODAPE
    os.makedirs(PASTA+f'issue-{NN}-pt',exist_ok=True);open(PASTA+f'issue-{NN}-pt/index.html','w').write(completo)
    print('gravado',f'issue-{NN}-pt/index.html',len(completo),'bytes;',p['total'],'anúncios; câmbio de',FX['ate'])
else:
    os.makedirs(PASTA+f'issue-{NN}',exist_ok=True)
    open(PASTA+'index.html','w').write(curta);open(PASTA+f'issue-{NN}/index.html','w').write(completo)
    print('gravados index.html',len(curta),'e',f'issue-{NN}/index.html',len(completo),'bytes;',p['total'],'anúncios; câmbio de',FX['ate'],'euro',eu,'dólar',us)

if '--pdf' in sys.argv:   # serve public/ numa porta local e imprime o relatório completo em A4, uma vez em euro e outra em dólar
    import subprocess,time
    from playwright.sync_api import sync_playwright
    sv=subprocess.Popen([sys.executable,'-m','http.server','8179','--bind','127.0.0.1'],cwd=R+'/public',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch();pg=b.new_page(viewport={'width':1100,'height':1400});pg.route('**/medir.js',lambda r:r.abort())
            for c in (('brl',) if PT else ('eur','usd')):   # em português sai um PDF só, em reais
                pg.goto(f'http://127.0.0.1:8179/kite-coast-land-report/issue-{NN}{"-pt" if PT else ""}/?cur={c}');pg.wait_for_timeout(1800)
                f=f'{PASTA}kite-coast-land-report-{NN}-{"pt" if PT else c}.pdf';pg.pdf(path=f,format='A4',print_background=True,margin=dict(top='0',bottom='0',left='0',right='0'));print('gravado',os.path.basename(f),os.path.getsize(f)//1024,'KB')
            b.close()
    finally:sv.terminate()
