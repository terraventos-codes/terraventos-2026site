import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
import re,json
from shapely.geometry import Polygon,mapping
from shapely.ops import transform
from pyproj import Transformer
B=Transformer.from_crs(31984,4326,always_xy=True).transform
t=open('leis/cruz651.txt').read()  # pdftotext -layout cruz651.pdf cruz651.txt
# tipo, nome, área declarada na lei (m²); a sede de Cruz diverge 1,2% e fica de fora
P=[('urb','sede de Cruz',8481677.59),('exp','sede de Cruz',13019677.24),('urb','Caiçara e Preá',18935582.26),('exp','Caiçara',13004596.30)]
S=[m.start() for m in re.finditer(r'Inicia-se',t)];F=[]
n=lambda a:float(a.replace('.','').replace(',','.'))
for (k,nm,ar),i in zip(P,S):
    j=re.compile(r'in[íi]cio de\s+descri|C[áa]lculo Anal').search(t,i).start();s=re.sub(r'\s+','',t[i:j])
    v=[(n(a),n(b)) for a,b in re.findall(r'E=(3[\d.]{5,7},\d{3})m?eN=(9[\d.]{7,9},\d{3})',s)]
    if v[-1]!=v[0]:v.append(v[0])
    p=Polygon(v);print(k,nm,round(p.area),ar)
    if abs(p.area-ar)/ar<.01 and p.is_valid:
        g=mapping(transform(B,p));F.append({'type':'Feature','properties':{'k':k,'n':nm},'geometry':{'type':'Polygon','coordinates':[[[round(a,6),round(b,6)] for a,b in r] for r in g['coordinates']]}})
json.dump(F,open('cruz_urb.json','w'),ensure_ascii=False);print(len(F),'perímetros')
