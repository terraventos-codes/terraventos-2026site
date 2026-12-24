import os,sys
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/app'))+'/'
os.chdir(os.environ.get('RAIOX_BRUTOS','brutos'))
import re,glob,os,subprocess,pymupdf as f
from concurrent.futures import ThreadPoolExecutor
S={'acarau1412_0':'../ocr/acarau1412_0-*.txt','acarau1410_0':'oc/acarau1410_0/*.txt','acarau1571':'oc/acarau1571/*.txt','cruz761':'oc/cruz761/*.txt','cruz338':'oc/cruz338/*.txt','cruz337':'oc/cruz337/*.txt','cruz776':'oc/cruz776/*.txt','cruz782':'oc/cruz782/*.txt','cam_LEI-1164.11-USO-E-OCUPACAO-DO-SOLO-PARTE-II':'camo/cam_LEI-1164.11-USO-E-OCUPACAO-DO-SOLO-PARTE-II-*.txt','cam_LEI-1162.11-PLANO-DIRETOR':'camo/cam_LEI-1162*.txt','cam_LEI-1167.11-CODIGO-AMBIENTAL':'camo/cam_LEI-1167*.txt'}
os.chdir('leis')
W=re.compile(r'\b(de|da|do|para|que|uso|área|lote|zona|solo|municipal|taxa|máxima|mínima|residencial|art|com|dos|das|ou|em|no|na)\b',re.I)
q=lambda t:len(W.findall(t))
J=[]
for b,g in S.items():
    F=sorted(glob.glob(g),key=lambda x:[int(n) for n in re.findall(r'\d+',os.path.basename(x))]);d=f.open(b+'.pdf')
    for i,x in enumerate(F):
        t=open(x,errors='ignore').read()
        if q(t)<22:J.append((b,i,x,q(t)))
    print(b,len(F),len(d))
def go(j):
    b,i,x,n=j;d=f.open(b+'.pdf');best=(n,None,0)
    for r in(90,270):
        p='/tmp/r_%s_%d_%d.pgm'%(b,i,r);d[i].get_pixmap(matrix=f.Matrix(1,1).prescale(2.6,2.6).prerotate(r),colorspace=f.csGRAY).save(p)
        t=subprocess.run(['tesseract',p,'-','-l','por','--psm','6'],capture_output=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'}).stdout.decode('utf8','ignore');os.remove(p)
        if q(t)>best[0]:best=(q(t),t,r)
    if best[1] and best[0]>n+8:open(x,'w').write(best[1]);return b,i+1,n,best[0],best[2]
print(len(J))
with ThreadPoolExecutor(2) as e:
    for r in e.map(go,J):
        if r:print(r)
