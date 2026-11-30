import pickle,struct,collections,glob,json,re,UnityPy
from shapely.geometry import Polygon,MultiPolygon,box,Point
from shapely.ops import unary_union
exec(open('labels.py').read().split('labels=[]')[0])
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
out,rend=pickle.load(open('geom.pkl','rb')); res=pickle.load(open('bres.pkl','rb')); addr,names=pickle.load(open('addr.pkl','rb'))
ref,_,_=pickle.load(open('ref.pkl','rb')); labels=pickle.load(open('labels.pkl','rb')); zones=pickle.load(open('zones.pkl','rb'))
scripts=pickle.load(open('scripts.pkl','rb'))
# villas
envs={}
def env(lv):
    if lv not in envs:
        e=UnityPy.load(base+'/'+lv); af=list(e.files.values())[0]; envs[lv]=(e,af,af.objects)
    return envs[lv]
e,af,objs=env('level16')
ext=[x.path.split('/')[-1] for x in af.externals]
sa=list(UnityPy.load(base+'/sharedassets16.assets').files.values())[0]
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
gen=TypeTreeGenerator("2022.3.62f2")
for d in glob.glob(base+'/Managed/*.dll'): gen.load_dll(open(d,'rb').read())
villas={}
miss={k for k in ref if k not in res}
for pid,o in sa.objects.items():
    if o.type.name!='MonoBehaviour': continue
    s=scripts.get(struct.unpack_from('<q',o.get_raw_data(),20)[0])
    if not s or 'Building' not in s[0]: continue
    try: t=o.parse_as_dict(gen.get_nodes_up('BigAmbitions',(s[2]+'.' if s[2] else '')+s[0]))
    except Exception: continue
    k=(t.get('StreetName'),t.get('StreetNumber'))
    if k in miss: villas[struct.pack('<iq',ext.index('sharedassets16.assets')+1,pid)]=k
vpos={}
for o in e.objects:
    if o.type.name=='MonoBehaviour':
        raw=o.get_raw_data()
        for pat,k in villas.items():
            if pat in raw:
                s=scripts[struct.unpack_from('<q',raw,20)[0]][0]
                go=objs[struct.unpack_from('<q',raw,4)[0]].read_typetree()
                p,_q=world(objs,trof(objs,go))
                if k not in vpos or s=='CityHamptonsHouseController': vpos[k]=(p[0],p[2])
print('ville',len(vpos))
B={}
bad=0
for k,t in ref.items():
    polys=[]
    for c in res.get(k,[]):
        for i in c['rend']:
            j=rend.get((c['level'],i))
            if j is None: continue
            r=out[j]
            if len(r['hull'])>2 and not re.search(r'Sign|Billboard|Logo|Light|Tree|Bush|Grass|Decal',r['go'],re.I):
                P=Polygon(r['hull'])
                if P.area>4: polys.append(P)
    pt=None
    if k in addr: pt=(addr[k][0]['pos'][0],addr[k][0]['pos'][2])
    elif k in vpos: pt=vpos[k]
    if pt is None: continue
    shape=None
    if polys:
        u=unary_union(polys).buffer(0.6).buffer(-0.6).simplify(0.8)
        parts=list(u.geoms) if isinstance(u,MultiPolygon) else [u]
        parts=[p for p in parts if p.area>15]
        # drop stray far parts
        parts=[p for p in parts if p.distance(Point(pt))<60]
        if parts: shape=[[(round(x,1),round(y,1)) for x,y in p.exterior.coords] for p in parts]
    if shape is None:
        bad+=1; x,z=pt; shape=[[(x-6,z-6),(x+6,z-6),(x+6,z+6),(x-6,z+6)]]
    B[k]=(shape,pt)
print('edifici con posizione',len(B),'senza sagoma reale',bad)
# background layers
def cat(r):
    m=r['mats'][0] if r['mats'] else ''
    g=r['go']
    if re.search(r'Fog|WaterPlane|Navmesh|NavMesh|Overlay|Volumetric|Grid|Indicator|Leaves|Tree|Bush',g+m,re.I): return None
    if re.search(r'^M_(Asphalt|OldAsphalt|Street|Avenue|AsphaltIC|AvenueIC|AsphaltLine)',m) or m=='M_Asphalt3LinesParking_Yellow': return 'road'
    if re.search(r'Grass',m) and not re.search(r'Clump|Generic',g): return 'grass'
    if re.search(r'RoadSideCurb|RoadBorder|SidewalkBricks|HexagonalCobblestone|BorderRoad',m): return 'walk'
    if re.search(r'BuildingBottomPlane|BorderBuildings|M_Roof|PlaneCeiling|AirportBuilding|M_Facade',m): return 'bld'
    if re.search(r'Groundplane|GroundPlane|Ground_|ParkingLot|Terrain|Pier',g,re.I) or re.search(r'GroundplaneTrimsheet|AirporTrimsheet',m): return 'walk'
    if re.search(r'Highway|BridgeMiddleRoad|SM_Bridge',g): return 'road'
    return None
L=collections.defaultdict(list)
for r in out:
    c=cat(r)
    if not c or not r['enabled'] or len(r['hull'])<3: continue
    P=Polygon(r['hull'])
    if P.area<(20 if c!='bld' else 40) or P.area>600000: continue
    L[c].append(P)
bg={}
for c,l in L.items():
    u=unary_union(l).buffer(0.3).buffer(-0.3).simplify(1.0)
    parts=list(u.geoms) if hasattr(u,'geoms') else [u]
    bg[c]=[[[(round(x),round(y)) for x,y in ring.coords] for ring in [p.exterior,*p.interiors]] for p in parts if p.area>12]
    print(c,len(l),'->',len(bg[c]))
pickle.dump((B,bg,vpos),open('shapes.pkl','wb'))
# preview
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.path import Path; from matplotlib.patches import PathPatch
fig=plt.figure(figsize=(18,12)); ax=fig.add_axes([0,0,1,1]); ax.set_facecolor('#3d8391')
col={'walk':'#8b908f','grass':'#46683a','road':'#2c2f36','bld':'#5d6364'}
for c in ['walk','grass','road','bld']:
    for rings in bg.get(c,[]):
        V=[];C=[]
        for ring in rings: V+=ring; C+=[Path.MOVETO]+[Path.LINETO]*(len(ring)-2)+[Path.CLOSEPOLY]
        ax.add_patch(PathPatch(Path(V,C),fc=col[c],ec='none'))
for k,(s,pt) in B.items():
    for p in s: ax.add_patch(plt.Polygon(p,fc='#d9a441',ec='#222',lw=.2))
ax.set_xlim(-3600,520); ax.set_ylim(-1950,620); ax.set_aspect('equal'); ax.set_xticks([]); ax.set_yticks([])
fig.savefig('preview.png',dpi=100,facecolor='#3d8391')
ax.set_xlim(-620,460); ax.set_ylim(-570,540); fig.savefig('preview_mh.png',dpi=100)
