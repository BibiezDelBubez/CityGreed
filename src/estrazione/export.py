import pickle,json,glob,collections,UnityPy
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
B,bg,vpos=pickle.load(open('shapes.pkl','rb')); ref,_,_=pickle.load(open('ref.pkl','rb')); zones=pickle.load(open('zones.pkl','rb')); labels=pickle.load(open('labels.pkl','rb'))
it=json.load(open(base+'/StreamingAssets/locale/it.json',encoding='utf-8-sig'))
streets={}
for o in UnityPy.load(glob.glob(base+'/StreamingAssets/aa/**/streetdata*',recursive=True)[0]).objects:
    if o.type.name=='MonoBehaviour':
        t=o.read_typetree()
        if 'streetName' in t: streets[t['streetName']]=t['streetLocalization']
# Hamptons: curved roads cannot be drawn from bounding boxes -> plain land
def keep(ring): 
    xs=[p[0] for p in ring]; return not (min(xs)<-2560 or (max(xs)<-2400))
for c in bg: bg[c]=[p for p in bg[c] if keep(p[0])]
def rings(geom):
    parts=list(geom.geoms) if hasattr(geom,'geoms') else [geom]
    return [[[(round(x),round(y)) for x,y in r.coords] for r in [p.exterior,*p.interiors]] for p in parts]
hp=[Point(pt).buffer(95,8) for k,(s,pt) in B.items() if ref[k]['Neighbourhood'].endswith('thehamptons') and pt[0]<-2400]
land=unary_union(hp).buffer(120).buffer(-90).simplify(6)
bg['hland']=rings(land)
bg['base']=[[[(-640,-355),(450,-355),(450,530),(-640,530)]],[[(-1875,-1545),(-1360,-1545),(-1360,-890),(-1875,-890)]]]
short=lambda s:s.split('_',1)[1] if '_' in s else s
from shapely.ops import polylabel
B[('ba:street_pier',5)]=([[(-199,-486),(-187,-486),(-187,-474),(-199,-474),(-199,-486)]],(-193,-480))
bl=[]
for k,t in ref.items():
    if k in B: shape,pt=B[k]
    else: shape,pt=[],None
    ps=[Polygon(r[0] if isinstance(r[0][0],(list,tuple)) else r).buffer(0) for r in shape]
    ps=[g for p in ps for g in (p.geoms if hasattr(p,'geoms') else [p]) if g.area>1]
    inner=None
    if ps and pt:
        near=min(ps,key=lambda g:g.distance(Point(pt))); m=polylabel(near,0.5); inner=[round(m.x,1),round(m.y,1)]
    bl.append(dict(s=k[0],n=k[1],bt=t['BuildingType'],nb=t['Neighbourhood'],q=t['totalSqm'],tr=t['trafficIndex'],
        c=[round(pt[0],1),round(pt[1],1)] if pt else None,m=inner,p=[[[round(a,1),round(b,1)] for a,b in r] for r in shape]))
names={k:v for k,v in it.items() if k.startswith(('ba:businesstype_','ba:buildingtype_','ba:neighborhood_'))}
zc={}
for o in UnityPy.load(glob.glob(base+'/StreamingAssets/aa/StandaloneWindows64/*_neighborhoods_*')[0]).objects:
    if o.type.name=='MonoBehaviour':
        t=o.read_typetree()
        if 'cityMapZoneColor' in t:
            c=t['cityMapZoneColor']; zc[t['neighbourhood']]='#%02x%02x%02x'%tuple(round(c[x]*255) for x in 'rgb')
Z={}
for n,pts in zones.items():
    xs=[p[0] for p in pts]; zs=[p[1] for p in pts]; k='ba:neighborhood_'+n; Z[k]=dict(box=[min(xs),min(zs),max(xs),max(zs)],color=zc[k])
data=dict(buildings=bl,bg=bg,zones=Z,names=names,streets=streets,
  labels=[[streets.get(l['s'],l['s']),round(l['x']),round(l['z']),1 if l['up'][0] else 0] for l in labels])
json.dump(data,open('data.json','w'),separators=(',',':'),ensure_ascii=False)
print(len(bl),'edifici;',sum(1 for b in bl if b['c']),'con posizione')
