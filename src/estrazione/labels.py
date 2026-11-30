import pickle,struct,collections,re,json,UnityPy
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
def qmul(a,b):
    ax,ay,az,aw=a; bx,by,bz,bw=b
    return (aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz)
def rot(q,v):
    x,y,z,w=q; vx,vy,vz=v
    tx=2*(y*vz-z*vy); ty=2*(z*vx-x*vz); tz=2*(x*vy-y*vx)
    return (vx+w*tx+y*tz-z*ty, vy+w*ty+z*tx-x*tz, vz+w*tz+x*ty-y*tx)
def world(objs,tp):
    p=(0,0,0); q=(0,0,0,1)
    while tp:
        t=objs[tp].read_typetree(); s=t['m_LocalScale'];r=t['m_LocalRotation'];l=t['m_LocalPosition']
        lq=(r['x'],r['y'],r['z'],r['w'])
        p=rot(lq,(p[0]*s['x'],p[1]*s['y'],p[2]*s['z'])); p=(p[0]+l['x'],p[1]+l['y'],p[2]+l['z']); q=qmul(lq,q); tp=t['m_Father']['m_PathID']
    return p,q
def trof(objs,go):
    for c in go['m_Component']:
        o=objs[c['component']['m_PathID']]
        if o.type.name in('Transform','RectTransform'): return o.path_id
labels=[]
for lv in ['level3','level5','level6']:
    e=UnityPy.load(base+'/'+lv); objs=list(e.files.values())[0].objects
    for o in e.objects:
        if o.type.name=='MonoBehaviour':
            raw=o.get_raw_data()
            m=re.search(rb'<color=white>(ba:street_[a-z]+)</color>',raw)
            if m:
                go=objs[struct.unpack_from('<q',raw,4)[0]].read_typetree()
                p,q=world(objs,trof(objs,go))
                up=rot(q,(0,1,0)); right=rot(q,(1,0,0))
                labels.append(dict(s=m.group(1).decode(),x=p[0],z=p[2],up=(round(up[0]),round(up[2])),right=(round(right[0]),round(right[2])),lv=lv))
print(len(labels),collections.Counter((l['up'],l['s'].endswith('avenue')) for l in labels))
pickle.dump(labels,open('labels.pkl','wb'))
e=UnityPy.load(base+'/level3'); objs=list(e.files.values())[0].objects
print(collections.Counter(o.type.name for o in e.objects).most_common(14))
c=collections.Counter()
for o in e.objects:
    if o.type.name=='MeshFilter':
        t=o.read_typetree(); g=objs[t['m_GameObject']['m_PathID']].read_typetree(); c[re.sub(r'[ _(]*\d+\)?$','',g['m_Name'])]+=1
print(c.most_common(50))
print([x.path for x in list(e.files.values())[0].externals])
