#!/usr/bin/env python3
"""Rodovias, aeródromos e parques eólicos da região -> public/app/dados/infra.json

Entrada (pasta em RAIOX_BRUTOS), tudo recortado em -41.45,-3.35,-39.35,-2.65:
  DNIT_cide_2024_25.json    WFS da INDE, DNIT:cide_2024_25 (base rodoviária estadual unificada)
  DNIT_snv_202507a.json     WFS da INDE, DNIT:snv_202507a (rodovias federais)
  MPOR_cadastrodeaerodromoscivispublicos.json   WFS da INDE
  siga.csv                  ANEEL, SIGA: dadosabertos.aneel.gov.br, "siga-empreendimentos-geracao.csv"
Cada feição leva k: via (rodovia), aero (aeródromo) ou eol (parque eólico).   pip install shapely
"""
import csv, io, json, os, sys
B = os.environ.get('RAIOX_BRUTOS') or sys.exit('Defina RAIOX_BRUTOS.')
SAI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'app', 'dados', 'infra.json')
R = (-41.45, -3.35, -39.35, -2.65)
le = lambda n: json.load(open(os.path.join(B, n), encoding='utf8'))['features']
from shapely.geometry import LineString
arr = lambda c: [[round(x, 5), round(y, 5)] for x, y in LineString([q[:2] for q in c]).simplify(0.00003).coords]   # tira pontos a menos de 3 m da linha
F = []
SUP = {'PAV': 'pavimentada', 'DUP': 'pista dupla', 'EOD': 'em duplicação', 'EOP': 'em pavimentação', 'IMP': 'sem pavimento', 'LEN': 'leito natural', 'PLA': 'planejada'}
for f in le('DNIT_cide_2024_25.json'):
    p = f['properties']
    if p['jurisdicao'] != 'Estadual': continue
    v = p['via'] or ''; n = v if v.startswith('CE') else ('CE-' + v if v else 'Rodovia estadual')
    for l in f['geometry']['coordinates']:
        F.append({'type': 'Feature', 'properties': {'k': 'via', 'n': n, 'j': 'e', 's': p['superficie'], 'st': SUP.get(p['superficie'], ''), 'de': (p.get('local_i') or '').title(), 'ate': (p.get('local_f') or '').title()}, 'geometry': {'type': 'LineString', 'coordinates': arr(l)}})
for f in le('DNIT_snv_202507a.json'):
    p = f['properties']
    for l in f['geometry']['coordinates']:
        F.append({'type': 'Feature', 'properties': {'k': 'via', 'n': 'BR-' + str(p['vl_br']), 'j': 'f', 's': p['ds_sup_fed'], 'st': SUP.get(p['ds_sup_fed'], '')}, 'geometry': {'type': 'LineString', 'coordinates': arr(l)}})
NOME = {'SBJE': 'Aeroporto de Jericoacoara (Comandante Ariston Pessoa, em Cruz)', 'SNWC': 'Aeródromo de Camocim'}
for f in le('MPOR_cadastrodeaerodromoscivispublicos.json'):
    p = f['properties']; x, y = f['geometry']['coordinates'][0][:2]
    F.append({'type': 'Feature', 'properties': {'k': 'aero', 'n': NOME.get(p['oaci'], p['nome'].replace('_', ' ').title()), 'c': p['oaci']}, 'geometry': {'type': 'Point', 'coordinates': [round(x, 5), round(y, 5)]}})
num = lambda s: float(s.replace(',', '.')) if s else None
raw = open(os.path.join(B, 'siga.csv'), 'rb').read()
try: t = raw.decode('utf-8-sig')
except UnicodeDecodeError: t = raw.decode('latin1')
dia = ''
for x in csv.DictReader(io.StringIO(t), delimiter=';'):
    dia = x['DatGeracaoConjuntoDados']
    la, lo = num(x['NumCoordNEmpreendimento']), num(x['NumCoordEEmpreendimento'])
    if x['SigTipoGeracao'] != 'EOL' or la is None or not (R[1] <= la <= R[3] and R[0] <= lo <= R[2]): continue
    F.append({'type': 'Feature', 'properties': {'k': 'eol', 'n': x['NomEmpreendimento'], 'f': x['DscFaseUsina'], 'mw': round((num(x['MdaPotenciaOutorgadaKw']) or 0) / 1000, 1), 'm': x['DscMuninicpios']}, 'geometry': {'type': 'Point', 'coordinates': [round(lo, 5), round(la, 5)]}})
json.dump({'type': 'FeatureCollection', 'siga': dia, 'features': F}, open(SAI, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
import collections
print(collections.Counter(f['properties']['k'] for f in F), os.path.getsize(SAI) >> 10, 'KB | SIGA de', dia)
