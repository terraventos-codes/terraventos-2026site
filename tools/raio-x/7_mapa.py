#!/usr/bin/env python3
"""Monta o que aparece no mapa da home: imóveis à venda, terrenos em análise e áreas de atenção.

Entrada
  /tmp/imoveis.json            saída do 7_imoveis.mts (anúncios do site)
  $RAIOX_PRIVADO/terrenos.json terrenos em análise (fica no Drive, NUNCA no repositório)
  $RAIOX_PORTA                 senha de acesso da equipe (só na linha de comando, nunca em arquivo)
Saída
  public/app/dados/venda.json    anúncios visíveis no site (público)
  public/app/dados/atencao.json  áreas com disputa de matrícula ou posse (público, fontes oficiais e imprensa)
  public/app/dados/porta.json    sal e número de voltas da senha (público, não é segredo)
  public/app/dados/privado.bin   vazio: só serve para o app conferir a senha (público)
  $RAIOX_SAIDA/interno.b64       terrenos em análise + anúncios ocultos, compactado e cifrado com AES-256-GCM
  $RAIOX_SAIDA/interno.v         conferidor que o servidor usa para saber se a senha está certa

A lista interna NUNCA entra no repositório. O interno.b64 e o interno.v vão para as variáveis RAIOX_INTERNO e
RAIOX_INTERNO_V do projeto no Vercel (Production); o app pede a lista a /api/raiox depois que a senha abre a porta.
RAIOX_SAIDA tem de ser uma pasta fora do repositório. Sem RAIOX_PORTA, só os arquivos públicos são refeitos.
pip install cryptography shapely
"""
import base64, gzip, hashlib, json, math, os, re, sys, unicodedata
from shapely.geometry import shape, mapping, Point
from shapely.ops import unary_union

AQUI = os.path.dirname(os.path.abspath(__file__))
DADOS = os.path.join(AQUI, '..', '..', 'public', 'app', 'dados')
HOJE = '24/12/2026'   # data em que os anúncios foram lidos do site: atualize ao rodar

# localidade -> ponto de referência, para anúncio que não traz coordenada
LOCAIS = [('taiba|taíba|chapeu|chapéu', 'Taíba', -3.5136, -38.8997), ('paracuru', 'Paracuru', -3.4144, -39.0300),
          ('bitupit', 'Bitupitá', -2.8915, -41.2733), ('curim', 'Curimãs', -2.893, -41.222), ('caraúbas|caraubas|moreias|moréias', 'Camocim', -2.8727, -40.9129),
          ('guri', 'Guriú', -2.846, -40.590), ('tatajuba', 'Tatajuba', -2.8545, -40.690), ('jericoacoara|serrote', 'Jericoacoara', -2.7958, -40.5126),
          ('barrinha', 'Barrinha', -2.813, -40.353), ('castelhano', 'Castelhano', -2.8245, -40.3585), ('guajiru|itapaj|farol', 'Ilha do Guajiru', -2.886, -39.915),
          ('icara', 'Icaraizinho', -3.022, -39.646), ('navidad|matanzas', 'Chile', -33.9607, -71.8733), ('pre[aá]|cavalo bravo|cruz|caiçara', 'Preá', -2.8165, -40.4125)]
MIN = set('de da do das dos e em na no com a o à ao para por'.split())

def sem_acento(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()
def titulo(s):
    s = re.sub(r'\s+', ' ', s.replace('&#9;', ' ')).strip()
    if re.sub(r'm[²2]', '', s) != re.sub(r'm[²2]', '', s).upper(): return s
    p = s.lower().split(' ')
    return ' '.join(w if (i and w in MIN) else (w.upper() if re.fullmatch(r'm[²2]|ha|ckc|[ivx]+', w) and w not in ('m²', 'm2') else w[:1].upper() + w[1:]) for i, w in enumerate(p)).replace('M²', 'm²')
def num(s):
    m = re.search(r'R\$\s*([\d.]+)(?:,(\d+))?', s or '')
    return float(m[1].replace('.', '') + '.' + (m[2] or '0')) if m else None
def area(o, casa):
    lote = lambda x: re.search(r'terreno|lote|área total|area total', x, re.I) and not re.search(r'constru', x, re.I)
    for t in ([] if casa else [o['pt']]) + [x for x in (o.get('fac') or []) if lote(x) or not casa] + [x for x in (o.get('infra') or []) if lote(x)]:
        m = re.search(r'(\d[\d.]*(?:,\d+)?)\s*(ha|hectares|m²|m2|M²|M2)\b', t)
        if m:
            v = float(m[1].replace('.', '').replace(',', '.'))
            if re.match(r'ha|hect', m[2], re.I): v *= 1e4
            if v >= 60: return round(v)
    return None
def doc(o):
    t = sem_acento(' '.join([o['pt'], o.get('about') or '', o.get('sum') or ''] + (o.get('infra') or []) + (o.get('fac') or [])))
    if re.search(r'sem matricula|apenas posse|so posse', t): return 'pos'
    if re.search(r'matricula', t): return 'mat'
    if re.search(r'titulo (de dominio )?(do |no |pelo )?idace|titulad[oa] (pelo|no) idace', t): return 'tit'
    if re.search(r'\bposse\b', t): return 'pos'
    return 'ni'
def tipo(o):
    if o['cat'] == 'lancamento': return 'lancamento'
    return 'terreno' if re.match(r'\s*(terrenos?|lotes?|área|area|sítio|sitio|fazenda|gleba)\b', o['pt'], re.I) else 'casa'

def imoveis():
    L = json.load(open('/tmp/imoveis.json', encoding='utf8')); fila = {}; pub, ocu = [], []
    for o in L:
        if o['cat'] == 'temporada': continue
        txt = sem_acento(o['mapUrl'].replace('+', ' ').replace('%C3%A1', 'a') + ' ' + o['loc'] + ' ' + o['pt'])
        m = re.search(r'q=(-?\d+\.\d+),\s*(-?\d+\.\d+)', o['mapUrl'])
        pr = next(((n, la, lo) for k, n, la, lo in LOCAIS if re.search(sem_acento(k), txt)), None)
        if m: lat, lon, apx = float(m[1]), float(m[2]), False
        elif pr:
            i = fila[pr[0]] = fila.get(pr[0], 0) + 1          # espalha em espiral para os pinos não ficarem empilhados
            r, a = 0.0009 * math.sqrt(i), i * 2.4
            lat, lon, apx = pr[1] - abs(r * math.sin(a)) * .6, pr[2] + r * math.cos(a), True
        else: continue
        t = tipo(o); a, p = area(o, t != 'terreno'), num(o['price'])
        d = {'id': o['slug'], 'nome': titulo(o['pt']), 'praia': pr[0] if pr else '', 'loc': o['loc'], 'lat': round(lat, 6), 'lon': round(lon, 6), 'tipo': t, 'doc': doc(o),
             'url': 'https://www.terraventos.com/propriedade/' + o['slug'], 'img': o.get('image') or ''}
        if apx: d['aprox'] = True
        if a: d['area'] = a
        if p: d['preco'] = round(p); d['precoRot'] = 'a partir de' if re.search('partir', o.get('priceTag') or '', re.I) else ''
        else: d['precoTxt'] = re.sub(r'\s+', ' ', o['price'] or '').strip()[:40] or 'Sob consulta'
        if a and p and t == 'terreno' and not d.get('precoRot'): d['pm2'] = round(p / a)
        (ocu if o['unlisted'] else pub).append(d)
    return pub, ocu

def atencao():
    g = lambda n, f: next(shape(x['geometry']) for x in json.load(open(os.path.join(DADOS, n + '.json'), encoding='utf8'))['features'] if f(x['properties']))
    circ = lambda lat, lon, m: Point(lon, lat).buffer(m / 111320, 48)
    cruz = unary_union([g('mz_cruz', lambda p: p == {'k': 'urb', 'n': 'Caiçara e Preá'})])
    Z = [
     {'n': 'Tatajuba: antiga Fazenda Vitória Régia (matrícula 1508)', 'geo': g('mz_camocim', lambda p: p.get('n') == 'Tatajuba'),
      'r': 'Disputa de 22 anos encerrada por acordo. Desde 08/05/2026 a matrícula é do Idace, que está titulando os moradores.',
      'd': ['Em 1993 uma empresa registrou 5.275 ha que cobriam as quatro vilas (Tatajuba, Vila Nova, Vila São Francisco e Baixa Tatajuba). Os moradores pediram a anulação na Justiça (ação 0002390-82.2012.4.05.8103, Justiça Federal em Sobral).',
            'Pelo acordo de 29/09/2023, cerca de 2.460 ha passaram ao Idace, que entregou títulos a 136 famílias em 26/05/2026 e a mais 66 em 09/12/2026. Os trabalhos seguem até 15/02/2027.',
            'Antes de comprar: peça o título de domínio do Idace em nome do vendedor (código do imóvel com as letras TT, VN, SF ou BT) ou o protocolo do pedido. Contrato de posse sem cadastro no Idace é o maior risco. A Instrução Normativa 01/2026, alterada pela 02/2026, traz regras próprias para quem não é morador nativo.',
            'A parte que ficou com a empresa e a matrícula remanescente da Vila São Francisco não estão neste desenho.'],
      'f': [['Idace, 29/09/2023', 'https://www.idace.ce.gov.br/2023/09/29/vitoria-depois-de-22-anos-conflito-se-encerra-com-reconhecimento-da-posse-de-terra-em-tatajuba/'], ['Idace, 08/12/2026', 'https://www.idace.ce.gov.br/2026/12/08/idace-entrega-titulos-de-propriedade-rural-a-66-familias-de-tatajuba-em-camocim/'], ['DPU', 'https://direitoshumanos.dpu.def.br/dpu-faz-mediacao-extrajudicial-de-conflito-fundiario-no-ceara/'], ['O Povo, 2026', 'https://mais.opovo.com.br/jornal/reportagem/2026/03/18/invadir-cercar-e-vender-como-tatajuba-virou-terra-de-ninguem.html']],
      'lim': 'Limite aproximado: é o perímetro de Tatajuba do plano diretor de 2011. A matrícula 1508 não tem mapa público.'},
     {'n': 'Preá e Caiçara: terras da Diocese de Sobral (matrícula 26)', 'geo': cruz,
      'r': 'A Diocese tem matrícula de 1950 sobre terras do Preá e de Caiçara. Há ação na Justiça Federal sobre a titularidade dos terrenos do Preá.',
      'd': ['Matrícula 26, livro 2-A, do Cartório de Imóveis de Cruz. Em 2003 a Diocese vendeu 353 ha que pegavam quase todo o povoado do Preá; na época ficou acertada a doação de 147 ha, com títulos para 468 famílias cadastradas pelo Idace (Projeto Preá, 2002).',
            'A ação 0002857-17.2005.4.05.8100 (Ministério Público Federal contra a Diocese e outros) discute a titularidade de todos os terrenos do Preá. Em 2024 o conflito reapareceu em Caiçara, com venda de áreas pela Diocese e nota pública de 23/04/2024.',
            'Antes de comprar: peça a certidão da matrícula 26 com todas as averbações e confirme se o lote saiu dela por venda, doação ou título do Idace. Posse antiga dentro da área da Diocese não é propriedade. Consulte o andamento da ação.'],
      'f': [['Diário do Nordeste, 2003', 'https://diariodonordeste.verdesmares.com.br/regiao/venda-de-terra-gera-polemica-na-praia-do-prea-1.10921'], ['Diocese de Sobral, 23/04/2024', 'https://diocesedesobral.com.br/nota-de-esclarecimento-sobre-as-terras-de-propriedade-da-diocese-na-localidade-de-caicara-cruz/'], ['Plano da orla do Preá, 2023, página 151', '/app/leis/cruz-pgi-orla-do-prea-2023-preliminar.pdf']],
      'lim': 'Limite aproximado: é o perímetro urbano de Caiçara e Preá (Lei 651/2019). A matrícula 26 não tem mapa público.'},
     {'n': 'Vila de Jericoacoara: matrículas 542 e 543', 'geo': circ(-2.7958, -40.5126, 1300),
      'r': 'Uma empresária reivindica cerca de 80% da vila com matrículas de 1983. O acordo com o Estado foi contestado pelo Ministério Público.',
      'd': ['O Estado reconheceu as matrículas em 2023 e fez acordo que preservava as áreas ocupadas. Em 25/10/2024 o Ministério Público recomendou suspender o acordo, e um laudo apontou que a área registrada mais que dobrou ao mudar de cartório em 2007. Em 2025 as partes admitiam levar o caso à Justiça.',
            'Antes de comprar na vila: peça a matrícula individual do lote, a origem (regularização fundiária do Idace de 1995 a 2000) e o andamento do caso na Procuradoria do Estado.'],
      'f': [['Diário do Nordeste, 2024', 'https://diariodonordeste.verdesmares.com.br/ceara/jericoacoara-novo-laudo-contesta-tamanho-da-terra-de-empresaria-e-diz-que-registro-nao-abrange-vila-1.3580486'], ['O Povo, 05/06/2025', 'https://mais.opovo.com.br/jornal/reportagem/2025/06/05/disputa-pelas-terras-de-jeri-partes-admitem-judicializar-o-caso.html']],
      'lim': 'Limite aproximado: círculo de 1,3 km em volta da vila.'},
     {'n': 'Praia de Xavier (Camocim): território da comunidade', 'geo': circ(-2.8961, -41.0641, 1800),
      'r': 'Comunidade pesqueira com autorização de uso da União desde 2022, vizinha a parque eólico. Há relatos de grilagem no entorno.',
      'd': ['A SPU demarcou a faixa de praia do trecho e deu à comunidade o Termo de Autorização de Uso Sustentável em 2022. Terreno oferecido ali precisa da declaração de domínio da SPU e de consulta à comunidade.'],
      'f': [['Mongabay, 2024', 'https://brasil.mongabay.com/2024/03/como-uma-vila-de-pescadores-precisou-sumir-do-mapa-para-dar-lugar-a-parque-eolico-no-ceara/'], ['Sema, cartografia social, 2024', 'https://www.sema.ce.gov.br/wp-content/uploads/sites/36/2024/07/Cartografia-Social-FINAL-2024_compressed.pdf']],
      'lim': 'Limite aproximado: círculo de 1,8 km em volta da praia demarcada pela SPU.'}]
    fe = []
    for z in Z:
        gm = mapping(z.pop('geo').simplify(0.00005)); arr = lambda c: [[round(p[0], 5), round(p[1], 5)] for p in c]
        gm['coordinates'] = [arr(r) for r in gm['coordinates']] if gm['type'] == 'Polygon' else [[arr(r) for r in pol] for pol in gm['coordinates']]
        fe.append({'type': 'Feature', 'properties': z, 'geometry': gm})
    return {'type': 'FeatureCollection', 'features': fe}

def grava(n, o):
    json.dump(o, open(os.path.join(DADOS, n), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))

pub, ocu = imoveis()
grava('venda.json', {'lido': HOJE, 'itens': pub})
grava('atencao.json', atencao())
print('à venda no site:', len(pub), '| ocultos:', len(ocu), '| sem coordenada exata:', sum(1 for x in pub + ocu if x.get('aprox')))

senha, pasta = os.environ.get('RAIOX_PORTA'), os.environ.get('RAIOX_PRIVADO')
if not (senha and pasta): sys.exit('Sem RAIOX_PORTA e RAIOX_PRIVADO: privado.bin não foi refeito.')
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
pj = os.path.join(DADOS, 'porta.json')
porta = json.load(open(pj)) if os.path.exists(pj) else {'sal': base64.b64encode(os.urandom(16)).decode(), 'voltas': 600000}
grava('porta.json', porta)
chave = PBKDF2HMAC(hashes.SHA256(), 32, base64.b64decode(porta['sal']), porta['voltas']).derive(senha.encode())
terr = json.load(open(os.path.join(pasta, 'terrenos.json'), encoding='utf8'))
mini = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode()
cifra = lambda marca, claro: (lambda iv: marca + iv + AESGCM(chave).encrypt(iv, claro, b'raio-x'))(os.urandom(12))
pb = os.path.join(DADOS, 'privado.bin')
try: b = open(pb, 'rb').read(); AESGCM(chave).decrypt(b[3:15], b[15:], b'raio-x')   # a porta pública já abre com esta senha: não mexe
except Exception: open(pb, 'wb').write(cifra(b'TV1', mini({'atualizado': HOJE, 'terrenos': [], 'ocultos': [], 'pendente': True})))
saida = os.environ.get('RAIOX_SAIDA')
if not saida: sys.exit('Sem RAIOX_SAIDA: a lista interna não foi gerada.')
if os.path.realpath(saida).startswith(os.path.realpath(os.path.join(AQUI, '..', '..')) + os.sep): sys.exit('RAIOX_SAIDA tem de ficar fora do repositório.')
claro = mini({'atualizado': terr.get('atualizado', HOJE), 'terrenos': terr['terrenos'], 'ocultos': ocu})
b64 = base64.b64encode(cifra(b'TV2', gzip.compress(claro, 9))).decode()
prova = hashlib.sha256(chave + b'raio-x-porta').hexdigest()   # o que o app manda ao servidor; o servidor só guarda o resumo disto
os.makedirs(saida, exist_ok=True)
open(os.path.join(saida, 'interno.b64'), 'w').write(b64)
open(os.path.join(saida, 'interno.v'), 'w').write(hashlib.sha256(prova.encode()).hexdigest())
print('lista interna:', len(terr['terrenos']), 'terrenos em análise +', len(ocu), 'anúncios ocultos,', len(claro), 'bytes em claro,', len(b64), 'na variável RAIOX_INTERNO')
