import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
import pymupdf as f,json
from shapely.geometry import Polygon,shape,mapping,MultiPolygon,GeometryCollection
from shapely.ops import unary_union,transform
from shapely.validation import make_valid
from pyproj import Transformer
p=f.open('leis/acarau2018_0.pdf')[26]
g=[d for d in p.get_drawings() if d['type']=='s' and d['color'] and abs(d['color'][0]-.88)<.01]
gx=set();gy=set()
for d in g:
    a,b=d['items'][0][1],d['items'][0][2]
    (gx if abs(a.x-b.x)<.5 else gy).add(round(a.x if abs(a.x-b.x)<.5 else a.y,3))
gx,gy=sorted(gx),sorted(gy);print(gx,gy)
sx=6000/(gx[-1]-gx[0]);sy=2000/(gy[1]-gy[0]);print('m/pt',sx,sy)
E=lambda x,y,z=None:(348000+(x-gx[0])*sx,9690000-(y-gy[0])*sy)
N={(0.773,0,1):'SZUsde',(0.745,0.824,1):'H:alagado',(0.333,1,0):'SZPApfl',(0.592,0.859,0.949):'H:lagoa',(0,0.302,0.659):'SZURpfl',(1,1,0):'SZPAdm',(1,0.922,0.686):'SZURsda',(0.902,0.596,0):'SZPAdf',(1,0,0):'SZUSou',(0.478,0.961,0.792):'SZUSt',(0.659,0,0.518):'SZPAfp',(1,0.451,0.875):'SZPAria',(0.902,0.902,0):'SZURas',(0.451,0.698,1):'H:rio'}
def bez(a,b,c,d,n=6):return[((1-t)**3*a.x+3*(1-t)**2*t*b.x+3*(1-t)*t*t*c.x+t**3*d.x,(1-t)**3*a.y+3*(1-t)**2*t*b.y+3*(1-t)*t*t*c.y+t**3*d.y) for t in[i/n for i in range(1,n+1)]]
def poly(d):
    R=[];cur=[]
    def fim():
        if len(cur)>2:R.append(list(cur))
        cur.clear()
    for it in d['items']:
        if it[0]=='re':
            fim();r=it[1];R.append([(r.x0,r.y0),(r.x1,r.y0),(r.x1,r.y1),(r.x0,r.y1)]);continue
        if it[0]=='qu':
            fim();q=it[1];R.append([(q.ul.x,q.ul.y),(q.ur.x,q.ur.y),(q.lr.x,q.lr.y),(q.ll.x,q.ll.y)]);continue
        a=it[1]
        if cur and (abs(cur[-1][0]-a.x)>.01 or abs(cur[-1][1]-a.y)>.01):fim()
        if not cur:cur.append((a.x,a.y))
        cur.extend([(it[2].x,it[2].y)] if it[0]=='l' else bez(*it[1:5]))
    fim();o=Polygon()
    for r in R:
        q=make_valid(Polygon(r));o=o.symmetric_difference(q)
    return o
per=[x for x in json.load(open(APP+'dados/mz_acarau.json'))['features'] if x['properties']['k']=='zeea'][0]
F=Transformer.from_crs(4326,31984,always_xy=True).transform;B=Transformer.from_crs(31984,4326,always_xy=True).transform
P=transform(F,shape(per['geometry']))
Z=[]
for d in p.get_drawings():
    if not d['fill'] or 'f' not in d['type'] or d['rect'].y0>580 or d['rect'].x0>940:continue
    k=N.get(tuple(round(x,3) for x in d['fill']))
    if not k:
        if d['rect'].width>15:print('sem',d['fill'],d['rect'],d['type'])
        continue
    q=transform(E,poly(d))
    if q.area>0:Z.append([k,q])
print(len(Z))
out=[];top=Polygon()
for k,q in reversed(Z):
    v=q.difference(top);top=unary_union([top,q])
    v=v.intersection(P.buffer(150))
    if v.area>20:out.append((k,v))
D={}
for k,v in out:D.setdefault(k,[]).append(v)
D={k:unary_union(v) for k,v in D.items()}
U=unary_union([v for k,v in D.items()]);print('area ha zonas dentro do perimetro',U.intersection(P).area/1e4,'per',P.area/1e4)
for k,v in D.items():print(k,round(v.area/1e4,1))
# deslocamento contra o perimetro da lei: linha oeste
import math
print('hausdorff borda',P.boundary.hausdorff_distance(U.intersection(P.buffer(150)).buffer(5).buffer(-5).boundary))
feats=[]
for k,v in D.items():
    v=v.simplify(.8)
    for g in (v.geoms if hasattr(v,'geoms') else [v]):
        if g.geom_type!='Polygon' or g.area<20:continue
        w=mapping(transform(B,g));w={'type':'Polygon','coordinates':[[[round(a,6),round(b,6)] for a,b in r] for r in w['coordinates']]}
        feats.append({'type':'Feature','properties':{'k':'sub','n':k},'geometry':w})
json.dump({'type':'FeatureCollection','features':feats},open('zeea_sub.json','w'),separators=(',',':'))
import os;print(len(feats),os.path.getsize('zeea_sub.json'))
