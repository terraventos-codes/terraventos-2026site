#!/usr/bin/env python3
"""Zonas do Preá e de Caiçara (Cruz), tiradas do mapa do Anexo V da Lei 761/2022.

O mapa oficial é uma imagem sem coordenadas. Este script separa as zonas pela cor
e encaixa a imagem nos vértices do perímetro urbano da Lei 651/2019 (que tem
coordenadas). Erro medido nos 8 pontos de controle: de 2 a 38 m. Por isso o app
trata a zona como "provável" e manda confirmar perto dos limites.

Lê:    public/app/leis/cruz-lei-761-2022-alta-resolucao.pdf (página 12)
       public/app/dados/mz_cruz.json (perímetro "Caiçara e Preá")
Grava: as feições k="zona" dentro de public/app/dados/mz_cruz.json
Rodar depois do 6_leis_e_spu.py.   pip install pymupdf opencv-python-headless numpy shapely pyproj
"""
import json, os, sys
import numpy as np, cv2, pymupdf
from pyproj import Transformer
from shapely.geometry import Polygon, mapping, shape
from shapely.ops import unary_union

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'app')
PDF = os.path.join(RAIZ, 'leis', 'cruz-lei-761-2022-alta-resolucao.pdf')
MZ = os.path.join(RAIZ, 'dados', 'mz_cruz.json')
NOMES = {'ZETPR': 'Zona Especial de Tratamento Paisagístico e Recreacional', 'ZNAU': 'Zona Natural de Admissível Uso',
         'ZUT II': 'Zona de Uso Turístico II', 'CV': 'Centro de Vizinhança', 'ZUM': 'Zona de Uso Múltiplo',
         'ZRBD': 'Zona Residencial de Baixa Densidade', 'ZUT I': 'Zona de Uso Turístico I'}
# pontos de controle: canto do mapa recortado (x, y em pixels) -> vértice do perímetro da Lei 651/2019
CONTROLE = [(633, 232, 0), (1592, 252, 5), (1630, 499, 6), (1111, 465, 7), (186, 700, 31), (294, 861, 28), (491, 862, 27), (770, 579, 32)]

doc = pymupdf.open(PDF)
pm = pymupdf.Pixmap(doc, doc[11].get_images(full=True)[0][0])
if pm.n > 3: pm = pymupdf.Pixmap(pymupdf.csRGB, pm)
im = cv2.cvtColor(np.frombuffer(pm.samples, np.uint8).reshape(pm.h, pm.w, pm.n)[..., :3], cv2.COLOR_RGB2BGR)
H, W = im.shape[:2]
im = im[int(H * .235):int(H * .695), int(W * .17):int(W * .88)]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
viva = (s > 110) & (v > 120)
COR = {'ZETPR': (h <= 2) | (h >= 174), 'ZNAU': (h >= 3) & (h <= 12), 'ZUT II': (h >= 24) & (h <= 33), 'CV': (h >= 40) & (h <= 80),
       'ZUM': (h >= 88) & (h <= 100), 'ZRBD': (h >= 103) & (h <= 122), 'ZUT I': (h >= 148) & (h <= 168)}
masc, uni = {}, np.zeros(h.shape, np.uint8)
for n, c in COR.items():
    m = (c & viva).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    cs = [c for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0] if cv2.contourArea(c) > 2500]
    masc[n] = cs
    cv2.drawContours(uni, cs, -1, 255, -1)
para_m = Transformer.from_crs(4326, 31984, always_xy=True); para_g = Transformer.from_crs(31984, 4326, always_xy=True)
mz = json.load(open(MZ, encoding='utf8'))
per = next(f for f in mz['features'] if f['properties'] == {'k': 'urb', 'n': 'Caiçara e Preá'})
P = np.array([para_m.transform(*q) for q in shape(per['geometry']).exterior.coords])
src = np.array([[x, y] for x, y, _ in CONTROLE], float); dst = P[[b for _, _, b in CONTROLE]]
A = np.linalg.lstsq(np.c_[src, np.ones(len(src))], dst, rcond=None)[0]
erro = np.hypot(*(np.c_[src, np.ones(len(src))] @ A - dst).T)
print('erro nos pontos de controle (m):', np.round(erro, 1), 'média', round(float(erro.mean()), 1))
if erro.max() > 60: sys.exit('Encaixe ruim: o PDF mudou? Confira os pontos de controle.')

fe = []
for n, cs in masc.items():
    ps = []
    for c in cs:
        q = cv2.approxPolyDP(c, 2.5, True)[:, 0, :].astype(float)
        if len(q) >= 3: ps.append(Polygon(np.c_[q, np.ones(len(q))] @ A).buffer(0))
    if not ps: continue
    g = unary_union(ps).simplify(4)
    gg = mapping(g); r = lambda co: [[round(v, 6) for v in para_g.transform(*p)] for p in co]
    gg['coordinates'] = [[r(a) for a in pol] for pol in gg['coordinates']] if gg['type'] == 'MultiPolygon' else [r(a) for a in gg['coordinates']]
    fe.append({'type': 'Feature', 'properties': {'k': 'zona', 'n': n, 't': NOMES[n]}, 'geometry': gg})
    print(f'{n:7s} {g.area / 1e4:8.1f} ha')
mz['features'] = [f for f in mz['features'] if f['properties'].get('k') != 'zona'] + fe
json.dump(mz, open(MZ, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('gravado', MZ, len(fe), 'zonas')
