import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
import json,os,re,math,shapefile,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import shape,Polygon,box,Point
from shapely import make_valid
from shapely.ops import unary_union,transform
from pyproj import Transformer
import numpy as np,pickle,shutil
D=APP+'dados/'
s=json.load(open(D+'strip.json'));S=unary_union([make_valid(shape(f['geometry'])) for f in s.get('features',[s])])
fw=Transformer.from_crs(4326,31984,always_xy=True);bk=Transformer.from_crs(31984,4326,always_xy=True)
SU=transform(lambda x,y:fw.transform(x,y),S)
def polys(g): return [g] if g.geom_type=='Polygon' else [p for x in getattr(g,'geoms',[]) for p in polys(x)]
def ring(c):
    a=np.array(c)[:,:2];x,y=bk.transform(a[:,0],a[:,1]);return [[round(u,5),round(v,5)] for u,v in zip(x,y)]
def fe(p,z):return {'type':'Feature','properties':p,'geometry':{'type':'Polygon','coordinates':[ring(z.exterior.coords)]+[ring(h.coords) for h in z.interiors]}}
out=[];chk={}
def add(m,k,n,g,tol=1.5):
    g=make_valid(g).intersection(SU)
    for q in polys(g):
        for z in polys(make_valid(q.simplify(tol))):
            if z.area>=60:out.append(fe({'m':m,'k':k,'n':n},z));chk.setdefault((m,k,n),[]).append(z)
# Cruz, Lei 782/2022
r=shapefile.Reader('cruz/shape_zamc/ZAM 2022',encoding='utf-8')
for x in r.iterShapeRecords():add('Cruz','amb',x.record.as_dict()['FEIÇÕES'],shape(x.shape.__geo_interface__),2)
# Barroquinha, minutas aprovadas
for f,c,k in (('mu','Microzonea','urb'),('sa','subzona','amb')):
    r=shapefile.Reader('bq/'+f,encoding='utf-8');zu=shapefile.Reader('bq/zu',encoding='utf-8')
    Z=[(z.record.as_dict()['Macrozona'][:4].replace('ZII','ZIT').strip(' -'),make_valid(shape(z.shape.__geo_interface__))) for z in zu.iterShapeRecords()] if k=='urb' else None
    for x in r.iterShapeRecords():
        n=x.record.as_dict()[c];g=make_valid(shape(x.shape.__geo_interface__))
        if g.area<1000:continue
        if k=='urb':
            if n.startswith('ZU'):n=n[:4].strip(' -')
            else:
                b=max(Z,key=lambda z:z[1].intersection(g).area)[0]; n=b+' '+re.match(r'SPDU - (\w+)',n).group(1)
        add('Barroquinha',k,n[0].upper()+n[1:].replace('ambeintal','ambiental').replace('planicies','planícies'),g,2)
# Acaraú, Lei 2.172/2026
for n,p in json.load(open('acarau_urb.json')):
    e='EXPANS' in n
    if n.startswith('I –') and not e or n.startswith('III –') and e: continue
    nm=re.sub(r'\bIi\b','II',re.sub(r'.*?(?:LOCALIDADES -|VIZINHANÇA DE|DISTRITO DE|DISTRITO DO|BAIRRO|SEDE DE)\s*','',re.sub(r'\s+',' ',n)).strip(' :').title()).replace(' Da ',' da ').replace(' Dos ',' dos ')
    add('Acaraú','exp' if e else 'urb',nm,Polygon(p),1)
# ZEEA Barrinha de Baixo, Lei 2.018/2023 (perímetro)
t=open('leis/acarau2018_0.txt').read();t=t[t.find('MEMORIAL DESCRITIVO'):t.find('fechando assim o per')]
c=[(float(a),float(b)) for a,b in re.findall(r'\(E=\s*(\d{6}\.\d+)\s*m e\s+N=\s*(\d{7}\.\d+)',t)];g=Polygon(c);print('ZEEA',len(c),g.area/1e4,g.is_valid);add('Acaraú','zeea','Barrinha de Baixo',g,.5)
# Tatajuba, Lei 1.716/2025
t=open('leis/camocim1716.txt').read();c=[(float(a.replace(',','.')),float(b.replace(',','.'))) for a,b in re.findall(r'E0?(\d{6},\d+)\s*[;e]+\s*S\s*(\d{7},\d+)',re.sub(r'\s+',' ',t))]
g=Polygon(c);print('Tatajuba',len(c),round(g.area/1e4),g.is_valid);print(re.findall(r'[^.]{0,80}(?:hectare| ha|m²|perímetro de)[^.]{0,60}',t)[:4]);add('Camocim','urb','Tatajuba',g,1)
for m,f in (('Cruz','cruz'),('Barroquinha','barroquinha'),('Acaraú','acarau'),('Camocim','camocim')):
    q=[{**o,'properties':{k:v for k,v in o['properties'].items() if k!='m'}} for o in out if o['properties']['m']==m]
    json.dump({'type':'FeatureCollection','features':q},open(D+f'mz_{f}.json','w'),separators=(',',':'),ensure_ascii=False);print(f,len(q),os.path.getsize(D+f'mz_{f}.json'))
for k,v in chk.items():print(k,round(sum(z.area for z in v)/1e4))
# ZEEC em blocos de 0,1 grau
P=pickle.load(open('z.pkl','rb'));shutil.rmtree(D+'zeec',ignore_errors=True);os.makedirs(D+'zeec')
T={}
for k,e,z in P:
    x0,_,x1,_=z.bounds;l0=bk.transform(x0,9.68e6)[0];l1=bk.transform(x1,9.68e6)[0]
    for i in range(math.floor(l0*10)-0,math.floor(l1*10)+1):
        a=fw.transform(i/10-.003,-3.0)[0];b=fw.transform(i/10+.103,-3.0)[0]
        q=z if x0>=a and x1<=b else z.intersection(box(a,9.6e6,b,9.8e6))
        for w in polys(q):
            if w.area>30:T.setdefault(i,[]).append(fe({'k':k,'e':e[0]},w))
for i,f in sorted(T.items()):json.dump({'type':'FeatureCollection','features':f},open(D+f'zeec/{-i}.json','w'),separators=(',',':'));print(i,len(f),os.path.getsize(D+f'zeec/{-i}.json'))
def at(lon,lat):
    p=Point(fw.transform(lon,lat));return [k for k,e,z in P if z.contains(p)],[k for k,v in chk.items() if any(z.contains(p) for z in v)]
for n,lo,la in (('Bitupita terreno',-41.26758,-2.88881),('Exemplo Prea',-40.40605,-2.8196),('Barrinha lote',-40.356128,-2.810398),('Tatajuba',-40.69,-2.8545),('Guajiru',-39.915,-2.886),('Icarai',-39.646,-3.022)):print(n,at(lo,la))
