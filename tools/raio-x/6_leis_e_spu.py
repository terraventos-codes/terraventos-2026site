import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
os.chdir('leis')
import json,re,glob,os,shutil,pymupdf as f
D=APP
W='web/'
def oc(p):return [open(x,encoding='utf8',errors='ignore').read() for x in sorted(glob.glob(p),key=lambda x:[int(n) for n in re.findall(r'\d+',os.path.basename(x))])]
def nat(x):return [p.get_text() for p in f.open(x+'.pdf')]
O=lambda b:oc(f'oc/{b}/*.txt');C=lambda b:oc(f'camo/cam_{b}*.txt')
A='https://www.acarau.ce.gov.br/'
L={'acarau':[
('Plano Diretor','Lei 1.410/2011','Plano diretor','acarau-lei-1410-2011',O('acarau1410_0')),
('Parcelamento, uso e ocupação do solo','Lei 1.412/2011','Uso do solo','acarau-lei-1412-2011-uso-e-ocupacao',oc('../ocr/acarau1412_0-*.txt')),
('Zonas especiais da sede (altera a 1.412)','Lei 1.687/2017','Uso do solo','acarau-lei-1687-2017',oc('oc/a1687*.txt')),
('Zonas urbanas e de expansão, com coordenadas','Lei 2.172/2026','Perímetro urbano','https://www.acarau.ce.gov.br/arquivos/2790/Lei_Municipal_2172_2026_0000001.pdf',nat('acarau2172')),
('Zoneamento ecológico-econômico da Barrinha (ZEEA)','Lei 2.018/2023','Ambiental','acarau-lei-2018-2023-zoneamento-ambiental',nat('acarau2018_0')),
('Política ambiental e licenciamento','Lei 1.571/2014','Ambiental','acarau-lei-1571-2014-politica-ambiental',O('acarau1571')),
('APA do Lagamar e Lagoa dos Espinhos, Aranaú','Lei 1.096/2005','Ambiental','acarau-lei-1096-2005-apa-lagamar',None),
('Regularização fundiária (Reurb)','Lei 2.176/2026','Reurb','acarau-lei-2176-2026-reurb',nat('acarau2176'))],
'cruz':[
('Plano Diretor','Lei 337/2008','Plano diretor','cruz-lei-337-2008-plano-diretor',O('cruz337')),
('Parcelamento, uso e ocupação do solo','Lei 338/2008','Uso do solo','cruz-lei-338-2008-uso-e-ocupacao',O('cruz338')),
('Zonas do Preá e de Caiçara (altera a 338)','Lei 761/2022','Uso do solo','cruz-lei-761-2022-uso-e-ocupacao',O('cruz761')),
('Ajustes nos índices (altera a 338)','Lei 776/2022','Uso do solo','cruz-lei-776-2022',O('cruz776')),
('Organização territorial','Lei 339/2008','Perímetro urbano','cruz-lei-339-2008-organizacao-territorial',O('cruz339')),
('Perímetro urbano e de expansão, com coordenadas','Lei 651/2019','Perímetro urbano','cruz-lei-651-2019-perimetro-urbano',nat('cruz651')),
('Zoneamento ambiental','Lei 782/2022','Ambiental','cruz-lei-782-2022-zoneamento-ambiental',O('cruz782')),
('Política ambiental e licenciamento','Lei 693/2020','Ambiental','cruz-lei-693-2020-meio-ambiente',nat('cruz693')),
('Ajustes na política ambiental','Lei 710/2021','Ambiental','cruz-lei-710-2021-meio-ambiente',O('cruz710')),
('Veículos na praia do Preá','Lei 691/2020','Ambiental','cruz-lei-691-2020-veiculos-na-praia',nat('cruz691')),
('Regularização fundiária (Reurb)','Lei 648/2019','Reurb','cruz-lei-648-2019-reurb',O('cruz648')),
('Ajustes na Reurb','Lei 650/2019','Reurb','cruz-lei-650-2019-reurb',O('cruz650'))],
'camocim':[
('Plano Diretor','Lei 1.162/2011','Plano diretor','camocim-lei-1162-2011-plano-diretor',C('LEI-1162')),
('Parcelamento, uso e ocupação do solo, parte 1','Lei 1.164/2011','Uso do solo','camocim-lei-1164-2011-uso-e-ocupacao-parte-1',C('LEI-1164.11-USO-E-OCUPACAO-DO-SOLO-PARTE-I-')),
('Parcelamento, uso e ocupação do solo, parte 2, com mapas e índices','Lei 1.164/2011','Uso do solo','camocim-lei-1164-2011-uso-e-ocupacao-parte-2',C('LEI-1164.11-USO-E-OCUPACAO-DO-SOLO-PARTE-II-')),
('Lotes e casas na zona turística (altera a 1.164)','Lei 1.541/2021','Uso do solo','camocim-lei-1541-2021',O('camocim1541')),
('Perímetro urbano','Lei 1.163/2011','Perímetro urbano','camocim-lei-1163-2011-perimetro-urbano',C('LEI-1163')),
('Distrito e área urbana de Tatajuba, com coordenadas','Lei 1.716/2025','Perímetro urbano','camocim-lei-1716-2025-tatajuba',nat('camocim1716')),
('Área urbana de Moréias','Lei 1.499/2020','Perímetro urbano','camocim-lei-1499-2020-moreias',O('camocim1499')),
('Área urbana de Lago Grande','Lei 1.589/2022','Perímetro urbano','camocim-lei-1589',nat('camocim1589_0')),
('Sistema viário','Lei de 2011','Uso do solo','camocim-lei-2011-sistema-viario',O('cam_LEI-1164.11-SISTEMA-VIARIO')),
('Código ambiental','Lei 1.167/2011','Ambiental','camocim-lei-1167-2011-codigo-ambiental',C('LEI-1167')),
('APA da Tatajuba','Lei 559/1994','Ambiental','camocim-lei-559-1994-apa-tatajuba',C('APA-DA')),
('Regularização fundiária (Reurb)','Lei 1.540/2021','Reurb','camocim-lei-1540-2021-reurb',O('camocim1540'))]}
shutil.copy('camocim1540.pdf',W+'camocim-lei-1540-2021-reurb.pdf');shutil.copy('cam_LEI-1164.11-SISTEMA-VIARIO.pdf',W+'camocim-lei-2011-sistema-viario.pdf')
def lim(t):
    t=re.sub(r'-\n(?=[a-zà-ú])','',t);o=[]
    for l in t.split('\n'):
        l=re.sub(r'\s+',' ',l).strip()
        if len(l)<4 or len(re.findall(r'[A-Za-zÀ-ú]',l))<.5*len(l.replace(' ','')):
            if not re.search(r'\d+ ?(m|%|pav)',l):continue
        if re.search(r'CNPJ|CNP[^a-z]|CEP:? ?\d|Fone|@|www\.|Praça Vicente|PREFEITURA MUNICIPAL DE|é do povo',l):continue
        o.append(l)
    return re.sub(r'\d{3}\.\d{3}\.\d{3}-\d{2}','[CPF omitido]',' '.join(o))
os.makedirs(D+'dados/leis',exist_ok=True)
for m,l in L.items():
    out=[];fora=[]
    for t,n,g,u,p in l:
        if u[0]!='h':
            s=D+'leis/'+u+'.pdf';shutil.copy(W+u+'.pdf',s);mb=round(os.path.getsize(s)/1048576,1);u='/app/leis/'+u+'.pdf'
        else:mb=125
        pg=[]
        for i,x in enumerate(p or []):
            c=len(re.findall(r'\d{3}[.,]\d{3}|\d+°\s?\d+',x))
            if c>25 and i>3:continue
            y=lim(x)
            w=re.findall(r'[A-Za-zÀ-ú]+',y);bom=sum(len(a) for a in w if len(a)>3)/max(1,sum(map(len,w)))
            if len(y)>60 and bom>.62:pg.append([i+1,y])
            elif len(y)>60:fora.append((n,i+1,round(bom,2)))
        QD='Quadro de índices urbanos, em tabela (abra o PDF para ver os números). Zona, uso, casa (residencial unifamiliar), multifamiliar, pousada e meios de hospedagem, comércio e serviço: taxa de ocupação, taxa de permeabilidade, índice de aproveitamento, recuo de frente, lateral e de fundo, lote mínimo (área mínima do lote) e altura máxima em pavimentos. '
        T={('Lei 761/2022','cruz'):{13:'Zona de Uso Turístico I (ZUT I), Preá e Caiçara.',14:'Zona de Uso Turístico I, continuação.',15:'Zona de Uso Turístico II (ZUT II), Preá e Caiçara.',16:'Zona Especial de Tratamento Paisagístico e Recreacional (ZETPR), beira-mar do Preá.',17:'ZETPR, continuação.',18:'Centro de Unidade de Vizinhança, Preá e Caiçara.',19:'Centro de Unidade de Vizinhança, continuação.',20:'Zona Natural (ZNAU) e outras, continuação.',21:'Zona de Uso Múltiplo (ZUM), Preá e Caiçara.',22:'Zona de Uso Múltiplo, continuação.',23:'Zona Residencial de Baixa Densidade (ZRBD), Preá e Caiçara.',24:'Zona Residencial, continuação.'},
           ('Lei 1.164/2011','camocim'):{24:'Baixa e média densidade (ZBD e ZMD), com regra própria para Tatajuba.',25:'Média densidade (ZMD), continuação.',26:'Zona Especial de Interesse Turístico (ZEIT), com regra própria para Guriú, Tatajuba e Maceió.',27:'Centro de Unidade de Vizinhança.'} if 'parte 2' in t else {}}.get((n,m),{})
        for k,v in T.items():
            pg=[x for x in pg if x[0]!=k]+[[k,v+' '+QD]]
        pg.sort()
        out.append({'t':t,'n':n,'g':g,'u':u,'mb':mb,'p':pg})
    json.dump(out,open(D+f'dados/leis/{m}.json','w'),ensure_ascii=False,separators=(',',':'))
    print(m,len(out),os.path.getsize(D+f'dados/leis/{m}.json')>>10,'KB',[(x['n'],len(x['p'])) for x in out],'FORA',fora)
# SPU
R={'TAU':'Autorização de uso (TAUS)'}
for m,k in(('ACARAU','acarau'),('CRUZ','cruz'),('CAMOCIM','camocim')):
    o=[]
    def en(e):
        e=re.sub(r'\s+',' ',(e or '')).strip(' -').lower();e=re.sub(r'\b(\w+) \1\b',r'\1',e)
        for a,b in((r'^pr\b','praia'),(r'^ia\b','ilha'),(r'^prq\b','parque'),(r'^r\b','rua'),(r'^av\b','avenida'),(r'^tv\b','travessa'),(r'^sit\b','sítio'),(r'^faz\b\.?','fazenda'),(r'^est\b','estrada'),(r'\bs/n\b','s/n')):e=re.sub(a,b,e)
        e=re.sub(r'^(\w+) \1\b',r'\1',e);return ' '.join(w if w in('de','da','do','das','dos','e','ao','a','que','s/n') and i else w[:1].upper()+w[1:] for i,w in enumerate(e.split()))
    AC=lambda t:re.sub('Ocupacao','Ocupação',(t or '').capitalize()).replace('indigena','indígena').replace('Nacional interior','Área interior da União')
    for x in json.load(open(f'../spu/rip_{m}.json'))['features']:
        p=x['properties'];la,lo=float(p['latitude'] or 0),float(p['longitude'] or 0)
        ok={'acarau':(-3.2,-2.75,-40.4,-39.95),'cruz':(-3.1,-2.75,-40.6,-40.3),'camocim':(-3.2,-2.8,-41.15,-40.55)}[k]
        pos=ok[0]<la<ok[1] and ok[2]<lo<ok[3];n=lambda v:float(v) if v and v not in('-','0') else None
        o.append({'r':p['ripimovel'],'c':AC(p['conceituac']),'u':AC(p['regimeutil']),'b':en(p['bairro']),'e':en(p['endereco']),'a':n(p['areaterren']),'d':p['datacadast'],**({'x':[round(la,6),round(lo,6)]} if pos else {})})
    json.dump(o,open(D+f'dados/leis/spu-{k}.json','w'),ensure_ascii=False,separators=(',',':'));print(k,len(o),sum('x' in y for y in o))
# camadas municipais
c=json.load(open(D+'dados/mz_cruz.json'));c['features']=[x for x in c['features'] if x['properties']['k'] not in('urb','exp')]+json.load(open('../cruz_urb.json'));json.dump(c,open(D+'dados/mz_cruz.json','w'),ensure_ascii=False,separators=(',',':'))
from shapely.geometry import shape,mapping
a=json.load(open(D+'dados/mz_acarau.json'));a['features']=[x for x in a['features'] if x['properties']['k']!='sub'];P=[shape(x['geometry']) for x in a['features'] if x['properties']['k']=='zeea'][0]
for x in json.load(open('../zeea_sub.json'))['features']:
    g=shape(x['geometry']).buffer(0).intersection(P)
    for q in(g.geoms if hasattr(g,'geoms') else [g]):
        if q.geom_type=='Polygon' and q.area*1.23e10>30:a['features'].append({'type':'Feature','properties':x['properties'],'geometry':json.loads(json.dumps(mapping(q)),parse_float=lambda s:round(float(s),6))})
json.dump(a,open(D+'dados/mz_acarau.json','w'),ensure_ascii=False,separators=(',',':'));print(len(a['features']),os.path.getsize(D+'dados/mz_acarau.json')>>10)
for z in('acarau-lei-1414-2011',):
    if os.path.exists(D+'leis/'+z+'.pdf'):os.remove(D+'leis/'+z+'.pdf')
print(sum(os.path.getsize(x) for x in glob.glob(D+'leis/*'))>>20,'MB')
