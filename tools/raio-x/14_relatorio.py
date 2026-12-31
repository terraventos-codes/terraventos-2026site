"""Kite Coast Land Report: página pública, em inglês, com os preços pedidos por vila.
Lê public/app/dados/precos.json, temporada.json e indices.json (gerados pelo 12_mercado.py) e grava
public/kite-coast-land-report/index.html. Os textos acompanham os números: rode de novo depois de cada coleta que mudar a base.
   python3 tools/raio-x/14_relatorio.py [numero_da_edicao]
Só entram medianas e contagens. Anúncio de terceiro nunca aparece com nome, link ou anunciante.
O estilo fica em report.css e o envio do formulário em report.js, na mesma pasta (não são gerados)."""
import json,math,os,sys,html
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..');DD=R+'/public/app/dados/';SAI=R+'/public/kite-coast-land-report/index.html'
ED=int(sys.argv[1]) if len(sys.argv)>1 else 1
CAMBIO='As a rough guide, in late December 2026 one euro bought about R$ 6.1 and one US dollar about R$ 5.75. Check the rate on the day.'   # atualize a cada edição
p=json.load(open(DD+'precos.json'));t=json.load(open(DD+'temporada.json'));ix={x['id']:x for x in json.load(open(DD+'indices.json'))['itens']}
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
e=html.escape;nf=lambda n:f'{round(n):,}';rs=lambda n:'R$ '+nf(n)
MES='January February March April May June July August September October November December'.split()
def data(d):a,m,dd=d.split('-');return f'{int(dd)} {MES[int(m)-1]} {a}'
NOME={'(sede ou sem vila)':'(town)','(sede e lagoas)':'(town and lagoons)','(sede e praias)':'(town and beaches)'}
def vila(v):
    for a,b in NOME.items():v=v.replace(a,b)
    return v
FAIXA={'frente mar (até 100 m)':'Beachfront, up to 100 m','100 a 500 m':'100 to 500 m','500 m a 1 km':'500 m to 1 km','1 a 3 km':'1 to 3 km','mais de 3 km':'More than 3 km'}
def barras(linhas,rotulo,un='/m²'):
    """Uma barra por linha: mediana (barra), metade central dos anúncios (traço) e os números por extenso."""
    topo=min(max(max(r['med'],r['q3'] or 0) for r in linhas),max(r['med'] for r in linhas)*1.6)
    o=[]
    for r in linhas:
        fx=f'<u style="left:{min(99,r["q1"]/topo*100):.1f}%;width:{max(.5,(min(r["q3"],topo)-min(r["q1"],topo))/topo*100):.1f}%"></u>' if r['q1'] is not None else ''
        dica=f'Half of the listings ask between {rs(r["q1"])} and {rs(r["q3"])}{un}' if r['q1'] is not None else 'Too few listings to give a range'
        o.append(f'<li tabindex="0" title="{e(dica)}"><span class="nm">{e(rotulo(r))}</span><span class="tr"><i style="width:{max(1,r["med"]/topo*100):.1f}%"></i>{fx}</span><span class="vl"><b>{rs(r["med"])}</b> <small>{nf(r["n"])} listings</small></span><span class="dica">{e(dica)}</span></li>')
    return '<ul class="bars">'+''.join(o)+'</ul>'
T=[x for x in L if x['t']=='terreno'];C=[x for x in L if x['t']=='casa']
tm=est([x['m'] for x in T]);tp=est([x['p'] for x in T]);cm=est([x['m'] for x in C]);cp=est([x['p'] for x in C])
tv=sorted(grupo(T,'v'),key=lambda r:-r['med']);cv=sorted(grupo(C,'v'),key=lambda r:-r['med'])
fx={r['k']:r for r in grupo(T,'f',3)};tf=[dict(fx[f],k=FAIXA[f]) for f in p['faixas'] if f in fx and f in FAIXA];ndist=sum(r['n'] for r in tf)
TA=[x for x in T if x['m'] is not None and x['a']]
pt=[dict(k=n,**est([x['m'] for x in TA if a<=x['a']<b])) for a,b,n in ((0,1000,'Up to 1,000 m²'),(1000,5000,'1,000 to 5,000 m²'),(5000,1e15,'Above 5,000 m²'))]
perto=[r for r in tf if r['k'] in ('Beachfront, up to 100 m','100 to 500 m')];longe=[r for r in tf if r['k'] in ('1 to 3 km','More than 3 km')]
QT=[('1','1 bedroom'),('2','2 bedrooms'),('3','3 bedrooms'),('4','4 or more bedrooms')]
diarias=''.join(f'<li><b>{rs(t["todos"][k]["diaria"])}</b><span>{n}</span><small>{t["todos"][k]["n"]} listings</small></li>' for k,n in QT if k in t['todos'])
oc=t['ocupacao'];top=tv[0]
pagina=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kite Coast Land Report: land prices in Preá, Jericoacoara and Ceará's west coast</title>
<meta name="description" content="Asking prices for land and houses on the west coast of Ceará, Brazil, village by village: {nf(p['total'])} listings from {p['fontes']} sources, collected on {data(p['coletado'])}. By Terra Ventos.">
<link rel="canonical" href="https://www.terraventos.com/kite-coast-land-report/">
<meta property="og:type" content="article">
<meta property="og:title" content="Kite Coast Land Report">
<meta property="og:description" content="What land and houses are listed for in Preá, Jericoacoara, Tatajuba and the rest of Ceará's west coast, village by village.">
<meta property="og:url" content="https://www.terraventos.com/kite-coast-land-report/">
<meta property="og:image" content="https://www.terraventos.com/og-propriedades.png">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=Poiret+One&display=swap" rel="stylesheet">
<link rel="stylesheet" href="report.css">
</head>
<body>
<header class="top"><a href="/" aria-label="Terra Ventos, home"><img src="/logo.avif" alt="Terra Ventos" width="132" height="44"></a><a class="bt claro" href="#invite">Request an invite</a></header>
<main>
<section class="capa">
  <div class="capa-t">
    <p class="ed">Issue {ED:02d}, data collected on {data(p['coletado'])}</p>
    <h1>Kite Coast Land Report</h1>
    <p class="lead">What land and houses are listed for on the west coast of Ceará, Brazil, village by village. These are asking prices from {nf(p['total'])} listings across {p['fontes']} sources, counted once each.</p>
    <p><a class="bt" href="#invite">Get the next issue</a> <a class="lk" href="#method">How we count</a></p>
  </div>
  <figure class="cartao">
    <figcaption><h2>Land: median asking price per m²</h2><p>Bar: the middle listing. Dark line: the middle half of the listings. Villages with five or more listings.</p></figcaption>
    {barras(tv,lambda r:vila(r['k']))}
  </figure>
</section>

<section class="tres">
  <h2>What the listings say</h2>
  <div class="cols">
    <p><b>{e(vila(top['k']))} asks the most for land.</b> The median there is {rs(top['med'])} per m² across {nf(top['n'])} listings, and half of them sit between {rs(top['q1'])} and {rs(top['q3'])}. Across the whole coast the median is {rs(tm['med'])}.</p>
    <p><b>Size moves the price more than the address.</b> Plots above 5,000 m² list at a median of {rs(pt[2]['med'])} per m². Plots up to 1,000 m² list at {rs(pt[0]['med'])}, and those in between at {rs(pt[1]['med'])}. Compare a plot only with others of its size.</p>
    <p><b>Near the sea, land lists for about {min(r['med'] for r in perto)/max(r['med'] for r in longe):.1f} times as much.</b> Within 500 m of the water the medians run from {rs(min(r['med'] for r in perto))} to {rs(max(r['med'] for r in perto))} per m². Beyond 1 km they run from {rs(min(r['med'] for r in longe))} to {rs(max(r['med'] for r in longe))}. Only {nf(ndist)} of the {nf(tm['n'])} land listings state a distance, so read this as an indication.</p>
  </div>
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Land by distance from the sea</h2><p>Median asking price per m².</p></figcaption>{barras(tf,lambda r:r['k'])}</figure>
  <figure class="cartao"><figcaption><h2>Land by plot size</h2><p>Median asking price per m².</p></figcaption>{barras(pt,lambda r:r['k'])}</figure>
</section>

<section class="par">
  <figure class="cartao"><figcaption><h2>Houses: median asking price per built m²</h2><p>{nf(len(C))} house listings. The median asking price for a house is {rs(cp['med'])}.</p></figcaption>{barras(cv,lambda r:vila(r['k']),' per built m²')}</figure>
  <div class="texto">
    <h2>Building instead of buying</h2>
    <p>The state builders' union puts the cost of a high-standard house in Ceará at {rs(ix['cub_a']['valor'])} per m² ({e(ix['cub_a']['ref'].replace('novembro de','November'))}), before design, pool and outdoor areas. The median house on this coast is listed at {rs(cm['med'])} per built m², land included.</p>
    <h2>Price cuts and dollar listings</h2>
    <p>{p['reducoes']['n']} portal listings show a previous price. The median cut was {p['reducoes']['mediana']}% and the largest {p['reducoes']['maior']}%. On international portals, {p['dolar']['n']} properties in the region are listed in dollars, with a median of about US$ {p['dolar']['mediana']/1e6:.2f} million.</p>
    <h2>The wider market</h2>
    <p>Brazil's benchmark interest rate is {str(ix['selic']['valor'])}% a year and inflation ran at {str(ix['ipca']['valor'])}% over twelve months. Residential sale prices rose {str(ix['fipezap_br']['valor'])}% in Brazil and {str(ix['fipezap_for']['valor'])}% in Fortaleza over twelve months (FipeZap). No index exists for these villages.</p>
  </div>
</section>

<section class="aluguel">
  <h2>Holiday rental: what a night is listed for</h2>
  <p class="sub">Median asking rate on Airbnb across {nf(t['n'])} listings in the region, for two guests and five nights in late February 2027, before cleaning fees.</p>
  <ul class="noites">{diarias}</ul>
  <p>On the calendars of {oc['d30']['n']} of those listings, the median share of nights already taken was {round(oc['d30']['mediana']*100)}% for the next 30 days and {round(oc['d90']['mediana']*100)}% for the next 90. A taken night can be a booking or the owner blocking the date, so this is not an occupancy rate.</p>
</section>

<section class="metodo" id="method">
  <h2>How we count</h2>
  <ul>
    <li>These are asking prices, not closed sales. Deals usually close lower, and this report does not measure that discount.</li>
    <li>Listings come from property portals, local agencies' websites and our own site. A property that appears in more than one source counts once.</li>
    <li>Areas or prices per m² outside any plausible range are left out of the medians.</li>
    <li>The village comes from the neighbourhood or the listing text. On portals, subdivisions in Jijoca often appear as Vila de Jericoacoara, which widens the Jericoacoara range.</li>
    <li>Prices are in Brazilian reais. {e(CAMBIO)}</li>
    <li>This report is informational. It is not a valuation, a legal opinion or an investment recommendation.</li>
  </ul>
</section>

<section class="convite" id="invite">
  <div>
    <h2>Check a plot before you fall for the view</h2>
    <p>Raio-X is the tool behind this report. Paste a Google Maps link or upload the plot's document and it cross-checks zoning, federal coastal land, protected areas, environmental embargoes and known title disputes in seven municipalities, then compares the asking price with listings of the same size and simulates the return.</p>
    <p>Access is by invitation and free in this phase. We review each request by hand, as we do each plot.</p>
    <p><a class="bt ouro" href="/app/?lang=en">Request an invite to Raio-X</a></p>
  </div>
  <form id="f" novalidate>
    <h3>Get the next issue by email</h3>
    <label>Name<input name="name" autocomplete="name" required maxlength="120"></label>
    <label>Email<input name="email" type="email" autocomplete="email" required maxlength="120"></label>
    <label>Country<input name="paisEstado" autocomplete="country-name" maxlength="80"></label>
    <label>I am<select name="perfil"><option value="buyer">Looking to buy</option><option value="investor">An investor</option><option value="owner">An owner or seller</option><option value="broker">A broker or adviser</option><option value="other">Just curious</option></select></label>
    <input name="site" class="pote" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="bt" type="submit">Send me the report</button>
    <p class="peq">We email the report and the plots that passed Raio-X. You can leave the list at any time. <a href="/app/privacidade/">Privacy policy</a> (in Portuguese).</p>
    <p class="msg" id="msg" role="status"></p>
  </form>
</section>
</main>
<footer>
  <p>Terra Ventos · CRECI/CE 31013 · Preá, Ceará, Brazil · <a href="mailto:info@terraventos.com">info@terraventos.com</a> · <a href="https://wa.me/5585985572807">WhatsApp</a></p>
  <p>Data: public listings collected by Terra Ventos on {data(p['coletado'])}; Airbnb rates collected on {data(t['coletado'])}; Banco Central do Brasil, Fipe and Sinduscon-CE for the indices.</p>
</footer>
<script src="/medir.js" defer></script>
<script src="report.js" defer></script>
</body>
</html>
'''
os.makedirs(os.path.dirname(SAI),exist_ok=True);open(SAI,'w').write(pagina)
print('gravado',os.path.relpath(SAI,R),len(pagina),'bytes; terrenos',tm,'casas',cm)
