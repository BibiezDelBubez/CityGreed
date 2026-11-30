import collections,pickle,struct,glob,sys,UnityPy
sys.path.append('/home/claude/work')
from odin import load
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
scripts=pickle.load(open('scripts.pkl','rb')); ref,pids,cab=pickle.load(open('ref.pkl','rb'))
ctrl=pickle.load(open('ctrl.pkl','rb'))
gen=TypeTreeGenerator("2022.3.62f2")
for d in glob.glob(base+'/Managed/*.dll'): gen.load_dll(open(d,'rb').read())
envs={}; addr=collections.defaultdict(list); fail=collections.Counter()
for c in ctrl:
    f=c['file']
    if f not in envs: envs[f]=list(UnityPy.load(base+'/'+f).files.values())[0]
    o=envs[f].objects.get(c['pid'])
    if not o: fail['mancante']+=1; continue
    s=scripts.get(struct.unpack_from('<q',o.get_raw_data(),20)[0])
    try:
        t=o.parse_as_dict(gen.get_nodes_up('BigAmbitions',(s[2]+'.' if s[2] else '')+s[0]))
        k=(t['StreetName'],t['StreetNumber']); addr[k].append(c)
    except Exception as ex: fail[(s[0] if s else '?', type(ex).__name__)]+=1
root,_=load("SALVATAGGIO.hsg")
B=root['BuildingRegistrations']['$items']
K=[(b['StreetName'],b['StreetNumber']) for b in B]
have=[k for k in K if k in addr]
print('errori',fail)
print('indirizzi distinti con posizione',len(addr),'| del salvataggio',len(have),'su',len(K))
miss=[k for k in K if k not in addr]
print('mancanti',len(miss),[(k[1],k[0].split('_')[-1],ref[k]['BuildingType'].split('_')[-1],ref[k]['Neighbourhood'].split('_')[-1]) for k in miss])
dup={k:v for k,v in addr.items() if len(v)>1}; print('indirizzi con piu oggetti',len(dup))
names={}
for s in root['specialRivalStates']['$items']: names[s['rivalId']]=s['sentMessageKeys']['$items'][0][7:-9]
for i,n in names.items():
    S={(b['StreetName'],b['StreetNumber']) for b in B if i in (b.get('buildingOwnerRivalId'),b.get('businessOwnerRivalId'))}
    print(n,'indirizzi coinvolti',len(S),'con posizione',len(S&set(addr)))
# coherence by neighbourhood
nb=collections.defaultdict(list)
for k,v in addr.items():
    if k in ref: nb[ref[k]['Neighbourhood'].split('_')[-1]].append(v[0]['pos'])
for n,P in nb.items():
    xs=[p[0] for p in P]; zs=[p[2] for p in P]
    print(f"{n:16s} n={len(P):3d} x {min(xs):7.0f}..{max(xs):7.0f}  z {min(zs):7.0f}..{max(zs):7.0f}")
pickle.dump((addr,names),open('addr.pkl','wb'))
# scatter check
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
plt.figure(figsize=(12,12))
for n,P in nb.items(): plt.scatter([p[0] for p in P],[p[2] for p in P],s=8,label=n)
plt.axis('equal'); plt.legend(); plt.savefig('check.png',dpi=90)
