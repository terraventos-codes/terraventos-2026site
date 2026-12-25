#!/usr/bin/env python3
"""Documentos que não são lei (orla, apresentações, portarias) e a lista de fontes da home.

1. Acrescenta os PDFs abaixo à busca da consulta por município (dados/leis/*.json). Rodar depois do 6.
2. Grava dados/fontes.json: cada base, o órgão, a data do dado e a data do arquivo no repositório.
pip install pymupdf
"""
import datetime, json, os, re, subprocess, pymupdf
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
APP = os.path.join(RAIZ, 'public', 'app')
EXTRA = [  # município, arquivo, número, título, grupo
 ('cruz', 'cruz-lei-761-2022-alta-resolucao.pdf', 'Lei 761/2022, cópia nítida', 'Zonas do Preá e de Caiçara com o mapa do anexo V legível', 'Uso do solo'),
 ('cruz', 'cruz-pgi-orla-do-prea-2023-preliminar.pdf', 'Plano da orla do Preá (2023)', 'Projeto Orla: linha da SPU homologada em 2011, 67 imóveis em terreno de marinha, conflitos de terra. Versão preliminar', 'Orla e União'),
 ('cruz', 'cruz-diagnostico-orla-2022.pdf', 'Diagnóstico da orla (2022)', 'Projeto Orla: retrato da praia do Preá antes do plano', 'Orla e União'),
 ('cruz', 'icmbio-portaria-3180-2023-parque-de-jericoacoara.pdf', 'Portaria ICMBio 3.180/2023', 'Parque Nacional de Jericoacoara: plano de manejo e zona de amortecimento', 'Ambiental'),
 ('camocim', 'icmbio-portaria-3180-2023-parque-de-jericoacoara.pdf', 'Portaria ICMBio 3.180/2023', 'Parque Nacional de Jericoacoara: plano de manejo e zona de amortecimento', 'Ambiental'),
 ('acarau', 'acarau-zee-barrinha-de-baixo-apresentacao-2023.pdf', 'Apresentação do zoneamento (2023)', 'Barrinha de Baixo: como o zoneamento ambiental foi feito, áreas A1 a A9 e mapa das subzonas', 'Ambiental'),
]
for mun in sorted({e[0] for e in EXTRA}):
    arq = os.path.join(APP, 'dados', 'leis', mun + '.json'); L = json.load(open(arq, encoding='utf8'))
    for m, f, n, t, g in EXTRA:
        if m != mun: continue
        u = '/app/leis/' + f; cam = os.path.join(APP, 'leis', f); d = pymupdf.open(cam)
        pg = [[i + 1, re.sub(r'\b\d{3}\.\d{3}\.\d{3}-\d{2}\b', '[CPF omitido]', re.sub(r'\s+', ' ', p.get_text()).strip())] for i, p in enumerate(d)]
        pg = [x for x in pg if len(x[1]) > 40]   # mesmo formato do 6_leis_e_spu.py: [página, texto]
        L = [x for x in L if x['u'] != u] + [{'t': t, 'n': n, 'g': g, 'u': u, 'mb': round(os.path.getsize(cam) / 1e6, 1), 'p': pg}]
    json.dump(L, open(arq, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(mun, len(L), 'documentos')

def quando(rel):
    r = subprocess.run(['git', '-C', RAIZ, 'log', '-1', '--format=%ad', '--date=format:%d/%m/%Y', '--', rel], capture_output=True, text=True).stdout.strip()
    return r or datetime.date.today().strftime('%d/%m/%Y')
def conta(n):
    try:
        d = json.load(open(os.path.join(APP, 'dados', n + '.json'), encoding='utf8')); return len(d.get('features', d.get('itens', d)))
    except Exception: return None
F = [  # grupo, base, órgão, o que traz e de quando é o dado, arquivo, link
 ('Urbanístico', 'Leis municipais com texto pesquisável', 'Prefeituras e Câmaras de Acaraú, Cruz e Camocim', 'Planos diretores, uso do solo, perímetros, meio ambiente e Reurb. Camocim: plano de 2011. Cruz: de 2008, com mudanças até 2022. Acaraú: de 2011, com perímetros de 06/2026.', 'leis/cruz', '/app/consulta/'),
 ('Urbanístico', 'Leis de Jijoca, Itarema, Amontada e Barroquinha', 'Prefeituras e Câmaras', 'Planos diretores, uso do solo e perímetros, baixados em 25/12/2026. Itarema: plano revisto em 2023. Jijoca: de 2009, com mudanças de 2017 e lei de transição de 2025. Amontada: de 2009. Barroquinha: de 2010; o plano novo aguarda sanção.', 'leis/jijoca', '/app/consulta/#jijoca'),
 ('Urbanístico', 'Rodovias, aeroportos e parques eólicos', 'DNIT, cadastro de aeródromos e ANEEL', 'Eixo das rodovias estaduais e federais (bases de 2024 e 2025), dois aeródromos públicos e 51 parques eólicos do cadastro da ANEEL de 01/12/2026. Linhas de transmissão ainda não entram.', 'infra', 'https://dadosabertos.aneel.gov.br/dataset/siga-sistema-de-informacoes-de-geracao-da-aneel'),
 ('Urbanístico', 'Zonas do Preá e de Caiçara', 'Prefeitura de Cruz, Lei 761/2022', 'Sete zonas do anexo V. O mapa é imagem: encaixe com erro de 20 a 40 m.', 'mz_cruz', '/app/leis/cruz-lei-761-2022-alta-resolucao.pdf'),
 ('Urbanístico', 'Perímetros urbanos', 'Cruz (Lei 651/2019), Acaraú (Lei 2.172/2026), Camocim (plano de 2011)', 'Limites com coordenadas. Em Camocim, só Tatajuba.', 'mz_acarau', '/app/consulta/'),
 ('Urbanístico', 'Plano diretor novo de Barroquinha', 'Prefeitura de Barroquinha', 'Aprovado na Câmara em 04/12/2026, aguardando sanção.', 'mz_barroquinha', 'https://drive.google.com/drive/folders/1Vx5eLYpxifvbroDxW_PvZ4HoVj-5xcjn'),
 ('Ambiental', 'Zoneamento costeiro do Ceará (ZEEC)', 'Sema, Lei estadual 19.294/2025', 'Mapas 1:25.000 e 1:50.000, de Bitupitá a Icaraizinho.', 'zeec/404', 'https://drive.google.com/drive/folders/1qcQ1_eJ0DYaKsUL5wO0rBq6Mdz-5MFjI'),
 ('Ambiental', 'Zoneamento ambiental de Cruz', 'Prefeitura de Cruz, Lei 782/2022', 'Escala 1:120.000.', 'mz_cruz', 'https://prefeitura.cruz.ce.gov.br/leis/lei-782-2022-anexos/'),
 ('Ambiental', 'Zoneamento da Barrinha de Baixo', 'Prefeitura de Acaraú, Lei 2.018/2023', '405 subzonas em 1.458 ha, do Castelhano a Carrapateiras.', 'mz_acarau', '/app/leis/acarau-lei-2018-2023-zoneamento-ambiental.pdf'),
 ('Ambiental', 'Unidades de conservação', 'Cadastro nacional (MMA)', 'Inclui a APA Tatajuba-Guriú (Lei de Camocim 1.728, de 15/04/2026) e a reserva da Foz do Aracatiaçu (decreto de 22/12/2025).', 'uc', 'https://cnuc.mma.gov.br/'),
 ('Ambiental', 'Parque Nacional de Jericoacoara', 'ICMBio', 'Plano de manejo de 2011; a Portaria 3.180, de 15/09/2023, instituiu a zona de amortecimento.', None, '/app/leis/icmbio-portaria-3180-2023-parque-de-jericoacoara.pdf'),
 ('Ambiental', 'Embargos ambientais', 'Ibama, ICMBio e Semace', 'Polígonos embargados. Ibama baixado em 24/12/2026; em Tatajuba são 38, o mais recente de 28/05/2026. Embargo municipal não entra.', 'emb', 'https://pamgia.ibama.gov.br/'),
 ('Ambiental', 'Cadastro ambiental rural (CAR)', 'Sicar', 'Consulta ao vivo a cada análise, com cópia de reserva.', 'car', 'https://consultapublica.car.gov.br/publico/imoveis/index'),
 ('Ambiental', 'Dunas, áreas alagáveis, água e mata', 'ZEEC, ANA e Ibama', 'Usados para medir distância de duna, rio e lagoa.', 'geo', None),
 ('União (SPU)', 'Linha de 1831 e terreno de marinha', 'SPU, base de 12/11/2026', 'Só há linha aprovada da foz do Guriú à praia do Preá (17/01/2019). Tatajuba, a sede de Camocim e Acaraú não aparecem na base pública.', 'marinha', 'https://geoservicos.inde.gov.br/geoserver/SPU/ows'),
 ('União (SPU)', 'Praia federal demarcada', 'SPU, base de 04/11/2026', 'Um trecho: comunidade de Xavier, em Camocim (relatório de 16/08/2021).', 'praia', 'https://geoservicos.inde.gov.br/geoserver/SPU/ows'),
 ('União (SPU)', 'Imóveis cadastrados na União (RIP)', 'SPU, base de 26/11/2026', '70 em Acaraú, 3 em Cruz e 155 em Camocim.', 'rip', '/app/consulta/'),
 ('União (SPU)', 'Projeto Orla do Preá', 'Prefeitura de Cruz, 2022 e 2023', 'Linha homologada em 2011 (processo 04905.002619/2010-04); 67 imóveis em terreno de marinha. O termo de gestão de praias de Acaraú foi rescindido em 25/04/2024.', None, '/app/leis/cruz-pgi-orla-do-prea-2023-preliminar.pdf'),
 ('Posse e registro', 'Imóveis certificados com matrícula', 'Incra, SIGEF', 'Parcelas georreferenciadas, quase todas com número de matrícula. É a única base pública que liga mapa e cartório.', 'sigef', 'https://sigef.incra.gov.br/'),
 ('Posse e registro', 'Áreas com disputa de terra', 'Idace, Justiça Federal, Diocese e imprensa', 'Tatajuba (matrícula 1508), Preá e Caiçara (matrícula 26), vila de Jericoacoara e Xavier. Limites aproximados.', 'atencao', None),
 ('Posse e registro', 'Assentamentos, terras indígenas e quilombos', 'Incra e Funai', 'Dez assentamentos, duas terras indígenas e um território quilombola.', 'assent', None),
 ('Posse e registro', 'Mineração e sítios arqueológicos', 'ANM e Iphan', 'Processos minerários e sítios cadastrados.', 'anm', None),
 ('Imóveis', 'Anúncios da Terra Ventos', 'terraventos.com', 'Lidos do site em 24/12/2026. Onde o anúncio só diz a localidade, o pino é aproximado.', 'venda', 'https://www.terraventos.com/'),
 ('Imóveis', 'Terrenos em análise', 'Equipe Terra Ventos', 'Lista interna. Fica no servidor, fora do site, e só é entregue a quem entra com a senha.', None, None),
]
out = []
for g, n, o, t, arq, u in F:
    rel = f'public/app/dados/{arq}' + ('' if arq and '.' in arq else '.json') if arq else None
    out.append({'g': g, 'n': n, 'o': o, 't': t, 'u': u, 'q': conta(arq) if arq and '.' not in arq and '/' not in arq else None, 'em': quando(rel) if rel else None})
json.dump(out, open(os.path.join(APP, 'dados', 'fontes.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('fontes:', len(out))
