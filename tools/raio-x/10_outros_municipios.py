#!/usr/bin/env python3
"""Leis e imóveis da União de Itarema, Amontada, Barroquinha e Jijoca de Jericoacoara para a consulta por município.

Entrada (pasta em RAIOX_BRUTOS)
  leis/<nome>.pdf   PDFs baixados dos sites das prefeituras e câmaras (os nomes estão em DOCS, coluna "brutos")
  rip.json          SPU:qualificageo... do WFS da INDE, recortado na região (ver README, Fontes)
Saída
  public/app/leis/<nome>.pdf            cópia leve do PDF (os originais passam de 150 MB)
  public/app/dados/leis/<mun>.json      texto por página, para a busca
  public/app/dados/leis/spu-<mun>.json  imóveis cadastrados na União

O texto das leis escaneadas vem de OCR (tesseract, idioma por) e fica guardado em RAIOX_BRUTOS/ocr, para não refazer.
pip install pymupdf   # e tesseract com o idioma por
"""
import json, os, re, shutil, subprocess, sys
from multiprocessing import Pool
import pymupdf

AQUI = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(AQUI, '..', '..', 'public', 'app')
B = os.environ.get('RAIOX_BRUTOS') or sys.exit('Defina RAIOX_BRUTOS.')
os.makedirs(os.path.join(B, 'ocr'), exist_ok=True)

# município -> (título, número, grupo, nome do arquivo final, brutos ou None se o PDF já está em public/app/leis)
DOCS = {
 'itarema': [
  ('Plano Diretor Participativo (revisão de 2023)', 'Lei Complementar 891/2023', 'Plano diretor', 'itarema-lc-891-2023-plano-diretor', ['itarema-lc-891-2023-3']),
  ('Plano Diretor de 2023: mapas e quadro de índices', 'Lei Complementar 891/2023, anexos', 'Plano diretor', 'itarema-lc-891-2023-anexos', ['itarema-lc-891-2023-2']),
  ('Praia do Guajiru e arredores passam a ser zona urbana', 'Lei 717/2018', 'Perímetro urbano', 'itarema-lei-717-2018-perimetro-guajiru', ['itarema-lei-717-2018-perimetro-guajiru']),
  ('Plano Diretor de 2008, parte 2 (revisto em 2023)', 'Lei 373/2008', 'Plano diretor anterior', 'itarema-lei-373-2008-parte-2', None)],
 'amontada': [
  ('Plano Diretor Participativo', 'Lei 828/2009', 'Plano diretor', 'amontada-lei-828-2009-plano-diretor', ['amontada-lei-828-2009-plano-diretor']),
  ('Parcelamento, uso e ocupação do solo', 'Lei 830/2009', 'Uso do solo', 'amontada-lei-830-2009-uso-e-ocupacao', ['amontada-lei-830-2009-uso-e-ocupacao']),
  ('Mudanças na lei de uso e ocupação do solo', 'Lei 872/2010', 'Uso do solo', 'amontada-lei-872-2010', None),
  ('Organização territorial e limites urbanos da sede e dos distritos, com Icaraí de Amontada', 'Lei 829/2009', 'Perímetro urbano', 'amontada-lei-829-2009', None),
  ('Mudanças na lei de organização territorial', 'Lei 867/2010', 'Perímetro urbano', 'amontada-lei-867-2010', None)],
 'barroquinha': [
  ('Plano Diretor Participativo', 'Lei 343/2010', 'Plano diretor', 'barroquinha-lei-343', None),
  ('Parcelamento, uso e ocupação do solo', 'Lei 303/2009', 'Uso do solo', 'barroquinha-lei-303', None),
  ('Mudanças na lei de uso e ocupação do solo', 'Lei 345/2010', 'Uso do solo', 'barroquinha-lei-345', None),
  ('Organização territorial e limites urbanos da sede, de Araras e de Bitupitá', 'Lei 302/2009', 'Perímetro urbano', 'barroquinha-lei-302', None),
  ('Mudanças na lei de organização territorial', 'Lei 344/2010', 'Perímetro urbano', 'barroquinha-lei-344', None)],
 'jijoca': [
  ('Plano Diretor Participativo', 'Lei Complementar 101/2009', 'Plano diretor', 'jijoca-lc-101-2009-plano-diretor', ['jijoca-lc-101-2009-plano-diretor']),
  ('Mudanças no Plano Diretor', 'Lei Complementar 108/2017', 'Plano diretor', 'jijoca-lc-108-2017-altera-plano-diretor', ['jijoca-lc-108-2017-a', 'jijoca-lc-108-2017-b']),
  ('Parcelamento, uso e ocupação do solo', 'Lei Complementar 103/2009', 'Uso do solo', 'jijoca-lc-103-2009-uso-e-ocupacao', ['jijoca-lc-103-2009-uso-e-ocupacao']),
  ('Mudanças na lei de uso e ocupação do solo', 'Lei Complementar 109/2017', 'Uso do solo', 'jijoca-lc-109-2017-altera-uso-e-ocupacao', ['jijoca-lc-109-2017-1', 'jijoca-lc-109-2017-2', 'jijoca-lc-109-2017-3', 'jijoca-lc-109-2017-4']),
  ('Ajustes na Lei Complementar 109/2017', 'Lei Complementar 121/2017', 'Uso do solo', 'jijoca-lc-121-2017', ['jijoca-lc-121-2017']),
  ('Transição urbanística até o novo plano diretor', 'Lei Complementar 204/2025', 'Uso do solo', 'jijoca-lc-204-2025-transicao-urbanistica', ['jijoca-lc-204-2025-transicao-urbanistica']),
  ('Código Ambiental', 'Lei Complementar 106/2009', 'Meio ambiente', 'jijoca-lc-106-2009-codigo-ambiental', ['jijoca-lc-106-2009-codigo-ambiental'])],
}
RIP = {'itarema': 'ITAREMA', 'amontada': 'AMONTADA', 'barroquinha': 'BARROQUINHA', 'jijoca': 'JIJOCA DE JERICOACOARA'}


def leve(brutos, destino):
    """Junta os brutos num PDF só e reduz as imagens. Mantém o texto quando o PDF já tem texto."""
    if os.path.exists(destino): return
    d = pymupdf.open()
    for b in brutos: d.insert_pdf(pymupdf.open(os.path.join(B, 'leis', b + '.pdf')))
    tem_texto = sum(len(p.get_text()) for p in d) / max(1, len(d)) > 300
    if tem_texto:
        try: d.rewrite_images(dpi_threshold=110, dpi_target=96, quality=45)
        except Exception as e: print('  rewrite_images falhou:', e); tem_texto = False
    if tem_texto: d.save(destino, garbage=4, deflate=True)
    else:   # escaneado: refaz cada página como imagem leve
        n = pymupdf.open()
        for p in d:
            cor = len(d) <= 12
            px = p.get_pixmap(dpi=100, colorspace=pymupdf.csRGB if cor else pymupdf.csGRAY)
            q = n.new_page(width=p.rect.width, height=p.rect.height)
            q.insert_image(q.rect, stream=px.tobytes('jpeg', jpg_quality=40))
        n.save(destino, garbage=4, deflate=True)
    print('  ', os.path.basename(destino), len(d), 'páginas,', round(os.path.getsize(destino) / 1e6, 1), 'MB')


def ocr(a):
    arq, i = a
    p = pymupdf.open(arq)[i]; t = p.get_text()
    ruim = len(t) < 200 or len(re.findall(r'[A-Za-zÀ-ú]{4,}', t)) < 25 or 'zyxwvu' in t
    if ruim:
        png = p.get_pixmap(dpi=200, colorspace=pymupdf.csGRAY).tobytes('png')
        t = subprocess.run(['tesseract', 'stdin', 'stdout', '-l', 'por', '--psm', '3'], input=png, capture_output=True).stdout.decode('utf8', 'ignore')
    return i, t


def texto(nome, origens):
    c = os.path.join(B, 'ocr', nome + '.json')
    if os.path.exists(c): return json.load(open(c, encoding='utf8'))
    out = []
    for o in origens:
        n = len(pymupdf.open(o))
        with Pool(2) as po: out += [t for _, t in sorted(po.map(ocr, [(o, i) for i in range(n)]))]
    json.dump(out, open(c, 'w', encoding='utf8'), ensure_ascii=False)
    return out


def limpa(t):
    o = []
    for l in t.split('\n'):
        l = re.sub(r'\s+', ' ', l).strip()
        if len(l) < 4 or len(re.findall(r'[A-Za-zÀ-ú]', l)) < .5 * len(l.replace(' ', '')):
            if not re.search(r'\d+ ?(m|%|pav)', l): continue
        if re.search(r'CNPJ|CEP:? ?\d|Fone|@|www\.|PREFEITURA MUNICIPAL DE', l): continue
        o.append(l)
    return re.sub(r'\d{3}\.\d{3}\.\d{3}-\d{2}', '[CPF omitido]', ' '.join(o))


def endereco(e):
    e = re.sub(r'\s+', ' ', (e or '')).strip(' -').lower(); e = re.sub(r'\b(\w+) \1\b', r'\1', e)
    for a, b in ((r'^pr\b', 'praia'), (r'^r\b', 'rua'), (r'^av\b', 'avenida'), (r'^tv\b', 'travessa'), (r'^sit\b', 'sítio'), (r'^faz\b\.?', 'fazenda'), (r'^est\b', 'estrada')): e = re.sub(a, b, e)
    return ' '.join(w if w in ('de', 'da', 'do', 'das', 'dos', 'e', 's/n') and i else w[:1].upper() + w[1:] for i, w in enumerate(e.split()))


if __name__ == '__main__':
    so = sys.argv[1:]   # opcional: só estes municípios
    for m, docs in DOCS.items():
        if so and m not in so: continue
        out = []
        for t, n, g, nome, brutos in docs:
            final = os.path.join(APP, 'leis', nome + '.pdf')
            if brutos: leve(brutos, final)
            origens = [os.path.join(B, 'leis', b + '.pdf') for b in brutos] if brutos else [final]
            pg = []
            for i, x in enumerate(texto(nome, origens)):
                y = limpa(x); w = re.findall(r'[A-Za-zÀ-ú]+', y)
                bom = sum(len(a) for a in w if len(a) > 3) / max(1, sum(map(len, w)))
                if len(y) > 60 and bom > .62: pg.append([i + 1, y])
            out.append({'t': t, 'n': n, 'g': g, 'u': '/app/leis/' + nome + '.pdf', 'mb': round(os.path.getsize(final) / 1048576, 1), 'p': pg})
            print(m, n, len(pg), 'páginas com texto |', (pg[0][1][:110] if pg else ''))
        json.dump(out, open(os.path.join(APP, 'dados', 'leis', m + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        rp = os.path.join(B, 'rip.json'); o = []
        if os.path.exists(rp):
            cap = lambda s: (s or '').capitalize().replace('Ocupacao', 'Ocupação').replace('Nacional interior', 'Área interior da União')
            num = lambda v: float(v) if v and v not in ('-', '0') else None
            for x in json.load(open(rp, encoding='utf8'))['features']:
                p = x['properties']
                if p['municipio'] != RIP[m]: continue
                la, lo = float(p['latitude'] or 0), float(p['longitude'] or 0)
                o.append({'r': p['ripimovel'], 'c': cap(p['conceituac']), 'u': cap(p['regimeutil']), 'b': endereco(p['bairro']), 'e': endereco(p['endereco']), 'a': num(p['areaterren']), 'd': p['datacadast'],
                          **({'x': [round(la, 6), round(lo, 6)]} if -3.4 < la < -2.6 and -41.5 < lo < -39.3 else {})})
        json.dump(o, open(os.path.join(APP, 'dados', 'leis', 'spu-' + m + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        print(m, 'imóveis da União:', len(o))
