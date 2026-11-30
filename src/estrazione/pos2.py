import collections,pickle,struct,glob,os,sys,UnityPy
sys.path.append('/home/claude/work')
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
scripts=pickle.load(open('scripts.pkl','rb'))
gen=TypeTreeGenerator("2022.3.62f2")
for d in glob.glob(base+'/Managed/*.dll'): gen.load_dll(open(d,'rb').read())
want=[]
for L in ['level6','level8','level13','level14','level16']:
    e=UnityPy.load(base+'/'+L); af=list(e.files.values())[0]
    ext=[x.path for x in af.externals]; objs=af.objects
    def qm(q,v):
        x,y,z,w=q; vx,vy,vz=v
        tx=2*(y*vz-z*vy); ty=2*(z*vx-x*vz); tz=2*(x*vy-y*vx)
        return (vx+w*tx+y*tz-z*ty, vy+w*ty+z*tx-x*tz, vz+w*tz+x*ty-y*tx)
    cache={}
    def tr(pid):
        if pid not in cache: cache[pid]=objs[pid].read_typetree()
        return cache[pid]
    node=None
    for o in e.objects:
        if o.type.name!='MonoBehaviour': continue
        raw=o.get_raw_data(); s=scripts.get(struct.unpack_from('<q',raw,20)[0])
        if not s or s[0]!='CityBuildingController': continue
        node=node or gen.get_nodes_up('BigAmbitions','CityBuildingController')
        t=o.parse_as_dict(node)
        go=objs[t['m_GameObject']['m_PathID']].read_typetree()
        tpid=None
        for c in go['m_Component']:
            p=c['component']['m_PathID']
            if objs[p].type.name in('Transform','RectTransform'): tpid=p
        def world(start):
          p=(0.0,0.0,0.0); cur=start
          while cur:
            d=tr(cur); S=d['m_LocalScale']; R=d['m_LocalRotation']; T=d['m_LocalPosition']
            p=qm((R['x'],R['y'],R['z'],R['w']),(p[0]*S['x'],p[1]*S['y'],p[2]*S['z']))
            p=(p[0]+T['x'],p[1]+T['y'],p[2]+T['z'])
            cur=d['m_Father']['m_PathID']
          return p
        p=world(tpid)
        ed=t['entranceDoors']; ed=ed if isinstance(ed,list) else [ed]
        doors=[world(x['doorTransform']['m_PathID']) for x in ed if x['doorTransform']['m_PathID'] and not x['doorTransform']['m_FileID']]
        b=t['building']
        
        want.append(dict(level=L,pos=(doors[0] if doors else p),root=p,hasdoor=bool(doors),go=go['m_Name'],file=ext[b['m_FileID']-1] if b['m_FileID'] else L,pid=b['m_PathID']))
print('controller letti',len(want),'con porta',sum(w['hasdoor'] for w in want))
print(collections.Counter(w['file'] for w in want))
pickle.dump(want,open('ctrl.pkl','wb'))
