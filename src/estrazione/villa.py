import pickle,struct,collections,glob,UnityPy
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
scripts=pickle.load(open('scripts.pkl','rb')); res=pickle.load(open('bres.pkl','rb')); ref,_,_=pickle.load(open('ref.pkl','rb'))
gen=TypeTreeGenerator("2022.3.62f2")
for d in glob.glob(base+'/Managed/*.dll'): gen.load_dll(open(d,'rb').read())
miss={k for k in ref if k not in res}
found={}
for f in ['sharedassets16.assets','sharedassets8.assets','sharedassets14.assets','sharedassets13.assets','sharedassets6.assets','sharedassets5.assets','resources.assets']:
    af=list(UnityPy.load(base+'/'+f).files.values())[0]
    for pid,o in af.objects.items():
        if o.type.name!='MonoBehaviour': continue
        s=scripts.get(struct.unpack_from('<q',o.get_raw_data(),20)[0])
        if not s or 'Building' not in s[0]: continue
        try: t=o.parse_as_dict(gen.get_nodes_up('BigAmbitions',(s[2]+'.' if s[2] else '')+s[0]))
        except Exception: continue
        if 'StreetName' in t and (t['StreetName'],t['StreetNumber']) in miss: found[(f,pid)]=(t['StreetName'],t['StreetNumber'])
print('schede trovate',len(found))
for lv in ['level16','level8','level14','level13']:
    env=UnityPy.load(base+'/'+lv); af=list(env.files.values())[0]
    ext=[x.path.split('/')[-1] for x in af.externals]
    pats={struct.pack('<iq',ext.index(f)+1,p):k for (f,p),k in found.items() if f in ext}
    c=collections.Counter(); hit={}
    for o in env.objects:
        if o.type.name=='MonoBehaviour':
            raw=o.get_raw_data()
            for pat,k in pats.items():
                if pat in raw:
                    s=scripts.get(struct.unpack_from('<q',raw,20)[0]); c[s[0]]+=1
                    hit.setdefault(k,(s[0],struct.unpack_from('<q',raw,4)[0]))
    if hit: print(lv,c,len(hit),[(k[1],k[0][10:],v[0]) for k,v in hit.items()][:20])
