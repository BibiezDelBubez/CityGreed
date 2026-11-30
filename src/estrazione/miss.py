import pickle,struct,collections,glob,re,UnityPy
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
scripts=pickle.load(open('scripts.pkl','rb')); addr,_=pickle.load(open('addr.pkl','rb')); ref,_,_=pickle.load(open('ref.pkl','rb'))
gen=TypeTreeGenerator("2022.3.62f2")
for d in glob.glob(base+'/Managed/*.dll'): gen.load_dll(open(d,'rb').read())
assets={}
def asset(n):
    n=n.split('/')[-1]
    if n not in assets: assets[n]=list(UnityPy.load(base+'/'+n).files.values())[0]
    return assets[n]
res={}
for lv in ['level6','level8','level13','level14','level16','level5']:
    env=UnityPy.load(base+'/'+lv); af=list(env.files.values())[0]; c=collections.Counter()
    for o in env.objects:
        if o.type.name!='MonoBehaviour': continue
        s=scripts.get(struct.unpack_from('<q',o.get_raw_data(),20)[0])
        if not s or not re.search(r'BuildingController$|Villa|Mansion|CasinoController',s[0]): continue
        if s[0] in('BuildingSignController','BuildingLogoSignController'): continue
        c[s[0]]+=1
        try: t=o.parse_as_dict(gen.get_nodes_up('BigAmbitions',(s[2]+'.' if s[2] else '')+s[0]))
        except Exception as ex: continue
        b=t.get('building')
        if not b or not b['m_PathID']: continue
        f=af if b['m_FileID']==0 else asset(af.externals[b['m_FileID']-1].path)
        bo=f.objects.get(b['m_PathID'])
        if not bo: continue
        bs=scripts.get(struct.unpack_from('<q',bo.get_raw_data(),20)[0])
        bt=bo.parse_as_dict(gen.get_nodes_up('BigAmbitions',(bs[2]+'.' if bs[2] else '')+bs[0]))
        k=(bt['StreetName'],bt['StreetNumber'])
        ids=[]
        for fld in ('renderers','renderersToHide','renderersToFade'): ids+=[p['m_PathID'] for p in t.get(fld,[]) if not p['m_FileID']]
        res.setdefault(k,[]).append(dict(level=lv,cls=s[0],rend=sorted(set(ids))))
    print(lv,dict(c))
miss=[k for k in ref if k not in res]
print('indirizzi con componente',len(res),'mancanti',len(miss),[(k[1],k[0].split('_')[-1]) for k in miss])
pickle.dump(res,open('bres.pkl','wb'))
