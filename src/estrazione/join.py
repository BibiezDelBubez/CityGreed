import sys,glob,collections,json,pickle,re,UnityPy
sys.path.append('/home/claude/work')
from odin import load
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
f=glob.glob(base+"/StreamingAssets/aa/StandaloneWindows64/*_buildings_*.bundle")[0]
env=UnityPy.load(f); ref={}; pids={}; cab=set()
for o in env.objects:
    if o.type.name!='MonoBehaviour': continue
    t=o.read_typetree()
    if 'BuildingType' in t and 'StreetNumber' in t:
        k=(t['StreetName'],t['StreetNumber']); ref[k]=t; pids[o.path_id]=k; cab.add(o.assets_file.name)
root,_=load("SALVATAGGIO.hsg")
B=root['BuildingRegistrations']['$items']
keys=[(b['StreetName'],b['StreetNumber']) for b in B]
print('edifici nel gioco',len(ref),'nel salvataggio',len(keys),'abbinati',sum(k in ref for k in keys))
print('senza match',[k for k in keys if k not in ref])
pickle.dump((ref,pids,cab),open('ref.pkl','wb'))
print(cab, collections.Counter(t['BuildingType'] for t in ref.values()))
for L in ['level16','level14','level5','level6','level13']:
    e=UnityPy.load(base+'/'+L)
    c=collections.Counter(o.type.name for o in e.objects)
    af=list(e.files.values())[0]
    ext=[x.path.split('/')[-1] for x in af.externals]
    names=[]
    for o in e.objects:
        if o.type.name=='GameObject':
            n=o.read().m_Name
            if re.search(r'(Street|Avenue|Road|Way|Turnpike|Pier|Lane)\s*\d+',n,re.I): names.append(n)
    print(L,c['GameObject'],c['MonoBehaviour'],'ext bundle',[x for x in ext if any(x.lower()==y.lower() for y in cab)],'address-like names',len(names),names[:12])
