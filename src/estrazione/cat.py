import pickle,collections,re
out,rend=pickle.load(open('geom.pkl','rb'))
def area(h):
    return abs(sum(h[i][0]*h[(i+1)%len(h)][1]-h[(i+1)%len(h)][0]*h[i][1] for i in range(len(h))))/2 if len(h)>2 else 0
A=collections.Counter(); N=collections.Counter(); ex={}
for r in out:
    a=area(r['hull'])
    if a<30: continue
    m=r['mats'][0] if r['mats'] else '-'
    A[m]+=a; N[m]+=1; ex.setdefault(m,set()); 
    if len(ex[m])<4: ex[m].add(r['go'][:34])
for m,a in A.most_common(55): print(f"{m[:38]:38s} n={N[m]:5d} area={a/1000:8.0f}k {list(ex[m])[:4]}")
