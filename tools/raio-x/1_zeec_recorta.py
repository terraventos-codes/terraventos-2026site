import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
import json,os,shapefile
from shapely.geometry import shape,box
from shapely import make_valid,STRtree
from shapely.ops import unary_union,transform
from shapely.prepared import prep
from pyproj import Transformer
import numpy as np
D=APP+'dados/'
s=json.load(open(D+'strip.json'));S=unary_union([make_valid(shape(f['geometry'])) for f in s.get('features',[s])])
fw=Transformer.from_crs(4326,31984,always_xy=True);bk=Transformer.from_crs(31984,4326,always_xy=True)
SU=transform(lambda x,y:fw.transform(x,y),S);P=prep(SU);sb=SU.bounds
def polys(g): return [g] if g.geom_type=='Polygon' else [p for x in getattr(g,'geoms',[]) for p in polys(x)]
def ring(c):
    a=np.array(c)[:,:2];x,y=bk.transform(a[:,0],a[:,1]);return [[round(u,5),round(v,5)] for u,v in zip(x,y)]
out=[]
for n,tol in (('p25',1.5),('t50',4)):
    r=shapefile.Reader('zeec/'+n,encoding='utf-8')
    for sr in r.iterShapeRecords(bbox=sb):
        if sr.shape.shapeType==0:continue
        d={k.lower():v for k,v in sr.record.as_dict().items()}
        g=make_valid(shape(sr.shape.__geo_interface__))
        if not P.intersects(g):continue
        if not P.contains(g):g=g.intersection(SU)
        for q in polys(g):
            for z in polys(make_valid(q.simplify(tol))):
                if z.area<60:continue
                z=z.__class__(z.exterior,[h for h in z.interiors if shape({'type':'Polygon','coordinates':[list(h.coords)]}).area>60])
                k=d['letra_subz']; k=k if k and len(k)<12 else 'SZUSt'
                if k=='Hidrografia':k='H:'+(d['sub_zonas'] or '')
                out.append([k,n,[ring(z.exterior.coords)]+[ring(h.coords) for h in z.interiors],z])
from collections import Counter
A=Counter();[A.update({o[0]:o[3].area/1e4}) for o in out]
print(len(out),{k:round(v) for k,v in A.most_common()}, 'strip ha',SU.area/1e4,'sum',sum(A.values()))
json.dump({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'k':o[0],'e':o[1]},'geometry':{'type':'Polygon','coordinates':o[2]}} for o in out]},open('zeec.json','w'),separators=(',',':'))
print(os.path.getsize('zeec.json'))
import pickle;pickle.dump([(o[0],o[1],o[3]) for o in out],open('z.pkl','wb'))
