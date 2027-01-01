"""Dados de mercado do app: preços pedidos (página Preços), diárias de temporada e índices (Simulador).

Lê a coleta bruta de uma pasta DE FORA do repositório (variável RAIOX_MERCADO) e grava só o que pode ser público:
  public/app/dados/precos.json     anúncios de mercado SEM título, link, anunciante nem fonte; só os da Terra Ventos têm link
  public/app/dados/temporada.json  medianas de diária por vila e número de quartos, e a ocupação dos calendários (sem anúncio individual)
  public/app/dados/indices.json    índices de referência, cada um com data e link da fonte

A coleta bruta (anúncios de portais e imobiliárias, anúncios do Airbnb) nunca entra no repositório.
Uso: RAIOX_MERCADO=/caminho/da/coleta python3 tools/raio-x/12_mercado.py
Espera em RAIOX_MERCADO: base.json (saída do normaliza.py da coleta de preços) e airbnb/{linhas_baixa,alta,calendarios}.json
"""
import json, os, re, sys, math, statistics as st, datetime, collections

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
DADOS = os.path.join(RAIZ, 'public/app/dados')
ORIG = os.environ.get('RAIOX_MERCADO') or sys.exit('Defina RAIOX_MERCADO com a pasta da coleta (fora do repositório).')
le = lambda *p: json.load(open(os.path.join(ORIG, *p), encoding='utf8'))
def grava(nome, obj):
    with open(os.path.join(DADOS, nome), 'w', encoding='utf8') as f: json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print(nome, os.path.getsize(os.path.join(DADOS, nome)), 'bytes')
med = lambda v: round(st.median(v)) if v else None

# ---------------- preços pedidos ----------------
EM_BREVE = ['Tatajuba']   # vila em que os poucos anúncios públicos não mostram o mercado: o app e o relatório dizem "em breve" no lugar de número
B = [x for x in le('base.json') if x.get('canal') != 'captação']   # oferta recebida direto (WhatsApp) fica só na base privada: aqui entra apenas anúncio público
B = [x for x in B if x['vila'] not in EM_BREVE or x['fonte'] == 'Terra Ventos']   # dessas vilas só ficam os nossos anúncios, que têm página no site
COLETADO = max(x['coletado'] for x in B)
# As diárias do Airbnb e os índices têm data própria: a coleta de anúncios roda mais vezes do que eles.
try: AIRBNB_EM = open(os.path.join(ORIG, 'airbnb', '_data.txt')).read().strip()
except OSError: AIRBNB_EM = '2026-12-27'
INDICES_LIDO = '2026-12-27'   # atualizar junto com os valores dos índices, mais abaixo
FAIXAS = ['frente mar (até 100 m)', '100 a 500 m', '500 m a 1 km', '1 a 3 km', 'mais de 3 km', 'sem informação']
vale = lambda x: x['tipo'] in ('terreno', 'casa') and x['moeda'] == 'BRL' and x['preco']
def periodo(d):
    if not d: return ''
    a, m = int(d[:4]), int(d[5:7])
    return 'Até 2024' if a <= 2024 else '2025' if a == 2025 else ('1º' if m <= 6 else '2º') + f' semestre de {a}'
linhas = [x for x in B if vale(x)]
vilas = [v for v, _ in collections.Counter(x['vila'] for x in linhas).most_common()]
mercado, tv = [], []
for x in linhas:
    a = x['area'] if x['tipo'] == 'terreno' else x['construida']
    m2 = x['pm2'] if not x['conferir'] else None
    if x['fonte'] == 'Terra Ventos':   # anúncio público do nosso site: vai com nome e link
        tv.append({'t': x['tipo'], 'v': x['vila'], 'p': x['preco'], 'a': a, 'm': m2, 'f': x['faixa_mar'], 'd': x['dist_mar'], 'n': x['titulo'], 'u': x['url'], 'e': x['data'] or ''})
    else:                              # anúncio de terceiros: só os números
        mercado.append([0 if x['tipo'] == 'terreno' else 1, vilas.index(x['vila']), x['preco'], a, m2, FAIXAS.index(x['faixa_mar']), periodo(x['data'])])
usd = sorted(x['preco'] for x in B if x['moeda'] == 'USD')
red = sorted((1 - x['preco'] / x['preco_anterior']) * 100 for x in B if x.get('preco_anterior') and x['preco_anterior'] > x['preco'])
grava('precos.json', {
    'coletado': COLETADO, 'fontes': len({x['fonte'] for x in B}), 'total': len(B), 'vilas': vilas, 'em_breve': EM_BREVE, 'faixas': FAIXAS,
    'mercado': mercado, 'tv': tv,
    'dolar': {'n': len(usd), 'mediana': med(usd), 'maior': usd[-1] if usd else None},
    'reducoes': {'n': len(red), 'mediana': med(red), 'maior': round(red[-1]) if red else None},
})

# ---------------- temporada (Airbnb) ----------------
# centro de cada vila, para dar nome ao anúncio pela coordenada aproximada que o Airbnb informa
CENTROS = [('Preá', -2.818, -40.413), ('Jericoacoara', -2.7955, -40.5125), ('Jijoca (sede e lagoas)', -2.8901, -40.4579), ('Barrinha', -2.813, -40.353), ('Castelhano', -2.8245, -40.3585),
           ('Tatajuba', -2.8545, -40.690), ('Guriú', -2.846, -40.590), ('Camocim (sede e praias)', -2.9022, -40.8411), ('Ilha do Guajiru', -2.886, -39.915), ('Icaraizinho', -3.022, -39.646),
           ('Bitupitá', -2.8915, -41.2733), ('Curimãs', -2.893, -41.222)]
def vila_de(lat, lon):
    if lat is None or lon is None: return None
    d = [(math.hypot((lat - a) * 111.3, (lon - o) * 111.3 * math.cos(math.radians(lat))), n) for n, a, o in CENTROS]
    km, n = min(d)
    return n if km <= 7 else None
def noite(x):
    for b in ((x.get('price') or {}).get('breakDown') or {}).get('basePriceBreakdown') or []:
        m = re.search(r'(\d+) noites? x R\$\s*([\d.]+(?:,\d+)?)', b.get('description', ''))
        if m: return float(m.group(2).replace('.', '').replace(',', '.'))
    return x['totalPrice'] / 5 if x.get('totalPrice') else None
baixa = le('airbnb', 'linhas_baixa.json')          # janela de baixa, com quartos e tipo
alta = {str(x['id']): noite(x) for x in le('airbnb', 'alta.json')}
cal = le('airbnb', 'calendarios.json')
def classe(r):
    """inteiro por número de quartos (1, 2, 3, 4 = quatro ou mais) ou 'q' = quarto em pousada ou casa"""
    if not (r['tipo'] or '').startswith('Espaço inteiro') and 'Microcasa' not in (r['tipo'] or ''): return 'q'
    q = r['q']
    return None if q is None else str(min(max(q, 1), 4))
linhas_t = []
for r in baixa:
    v, c = vila_de(r['lat'], r['lon']), classe(r)
    if v and c and r['n'] and 60 <= r['n'] <= 20000: linhas_t.append({'v': v, 'c': c, 'b': r['n'], 'a': alta.get(str(r['id'])), 'id': str(r['id'])})
HOJE = datetime.date.fromisoformat(AIRBNB_EM) + datetime.timedelta(1)
def tomadas(c, dias):
    ds = [d for d in c if HOJE <= datetime.date.fromisoformat(d['date']) < HOJE + datetime.timedelta(dias)]
    return sum(1 for d in ds if not d['available']) / len(ds) if ds else None
def resumo(g):
    return {'n': len(g), 'diaria': med([x['b'] for x in g])}   # diária pedida na janela de baixa; a de alta só entra na razão entre as duas, anúncio a anúncio
porv = collections.defaultdict(list)
for x in linhas_t: porv[x['v']].append(x)
vilas_t = []
for v, g in sorted(porv.items(), key=lambda kv: -len(kv[1])):
    por = {c: resumo([x for x in g if x['c'] == c]) for c in ('1', '2', '3', '4', 'q') if sum(1 for x in g if x['c'] == c) >= 3}
    oc = [tomadas(cal[x['id']], 30) for x in g if x['id'] in cal]
    vilas_t.append({'v': v, **resumo([x for x in g if x['c'] != 'q']), 'por': por, 'oc30': {'n': len(oc), 'mediana': round(st.median(oc), 2)} if len(oc) >= 5 else None})
def quartis(v): q = st.quantiles(v, n=4); return {'n': len(v), 'q1': round(q[0], 2), 'mediana': round(q[1], 2), 'q3': round(q[2], 2)}
o30 = [tomadas(c, 30) for c in cal.values()]; o90 = [tomadas(c, 90) for c in cal.values()]
pares = [x['a'] / x['b'] for x in linhas_t if x['a'] and x['b']]
todos = {c: resumo([x for x in linhas_t if x['c'] == c]) for c in ('1', '2', '3', '4', 'q')}
grava('temporada.json', {
    'coletado': AIRBNB_EM, 'fonte': 'Airbnb, busca pública para 2 hóspedes e 5 noites',
    'janelas': {'baixa': '22 a 27 de fevereiro de 2027', 'alta': '16 a 21 de agosto de 2027'},
    'n': len(linhas_t), 'altaSobreBaixa': {'n': len(pares), 'mediana': round(st.median(pares), 2)} if len(pares) >= 5 else None,
    'ocupacao': {'d30': quartis([x for x in o30 if x is not None]), 'd90': quartis([x for x in o90 if x is not None])},
    'todos': todos, 'vilas': vilas_t,
})

# ---------------- índices de referência ----------------
# Atualize à mão a cada coleta: valor, mês de referência e link da fonte. O app mostra a data e o link de cada um.
grava('indices.json', {'lido': INDICES_LIDO, 'itens': [
    {'id': 'ipca', 'nome': 'IPCA, inflação em 12 meses', 'valor': 4.22, 'un': '% a.a.', 'ref': 'até agosto de 2026', 'fonte': 'Banco Central, Relatório de Política Monetária', 'url': 'https://www.bcb.gov.br/content/ri/inflationreport/202609/rpm202609i.pdf'},
    {'id': 'fipezap_br', 'nome': 'FipeZap, venda residencial no Brasil, 12 meses', 'valor': 5.74, 'un': '% a.a.', 'ref': 'fevereiro de 2026', 'fonte': 'Fipe, Informe FipeZap', 'url': 'https://downloads.fipe.org.br/indices/fipezap/fipezap-202602-residencial-venda.pdf'},
    {'id': 'fipezap_for', 'nome': 'FipeZap, venda residencial em Fortaleza, 12 meses', 'valor': 12.27, 'un': '% a.a.', 'ref': 'fevereiro de 2026', 'fonte': 'Fipe, Informe FipeZap', 'url': 'https://downloads.fipe.org.br/indices/fipezap/fipezap-202602-residencial-venda.pdf'},
    {'id': 'ivgr', 'nome': 'IVG-R, imóveis residenciais financiados, 12 meses', 'valor': 5.70, 'un': '% a.a.', 'ref': 'fevereiro de 2026', 'fonte': 'Banco Central, série 21340', 'url': 'https://dadosabertos.bcb.gov.br/en/dataset/21340-indice-de-valores-de-garantia-de-imoveis-residenciais-financiados-ivg-r'},
    {'id': 'incc', 'nome': 'INCC-M, custo da construção, 12 meses', 'valor': 5.83, 'un': '% a.a.', 'ref': 'fevereiro de 2026', 'fonte': 'FGV, série mensal', 'url': 'https://indicadoreseconomicoshoje.com.br/en/compare/housing-prices-and-construction-costs/'},
    {'id': 'selic', 'nome': 'Selic, meta do Copom', 'valor': 13.75, 'un': '% a.a.', 'ref': 'desde 10 de dezembro de 2026', 'fonte': 'Banco Central', 'url': 'https://www.bcb.gov.br/controleinflacao/historicotaxasjuros'},
    {'id': 'cub_n', 'nome': 'CUB Ceará, casa de padrão normal (R1-N)', 'valor': 2942.32, 'un': 'R$/m²', 'ref': 'novembro de 2026', 'fonte': 'Sinduscon-CE', 'url': 'https://www.sindusconce.com.br/'},
    {'id': 'cub_a', 'nome': 'CUB Ceará, casa de padrão alto (R1-A)', 'valor': 3537.48, 'un': 'R$/m²', 'ref': 'novembro de 2026', 'fonte': 'Sinduscon-CE', 'url': 'https://www.sindusconce.com.br/'},
]})
