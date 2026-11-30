import pickle,struct,collections,re,glob,os,UnityPy
base="/mnt/user-data/uploads/Big Ambitions/Big Ambitions_Data"
def rot(q,v):
    x,y,z,w=q; vx,vy,vz=v
    tx=2*(y*vz-z*vy); ty=2*(z*vx-x*vz); tz=2*(x*vy-y*vx)
    return (vx+w*tx+y*tz-z*ty, vy+w*ty+z*tx-x*tz, vz+w*tz+x*ty-y*tx)
assets={}
def asset(name):
    if name not in assets:
        p=base+'/'+name.split('/')[-1]
        assets[name]=list(UnityPy.load(p).files.values())[0] if os.path.exists(p) else None
    return assets[name]
meshcache={}; matcache={}
def deref(af,ptr):
    if not ptr['m_PathID']: return None,None
    f=ptr['m_FileID']
    target=af if f==0 else asset(af.externals[f-1].path)
    if target is None: return None,None
    return target,target.objects.get(ptr['m_PathID'])
def hull(P):
    P=sorted(set(P))
    if len(P)<3: return P
    def cr(o,a,b): return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[];up=[]
    for p in P:
        while len(lo)>=2 and cr(lo[-2],lo[-1],p)<=0: lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(up)>=2 and cr(up[-2],up[-1],p)<=0: up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
out=[]; rend={}
for lv in ['level5','level6','level8','level13','level14','level16']:
    env=UnityPy.load(base+'/'+lv); af=list(env.files.values())[0]; objs=af.objects
    tcache={}
    def tr(p):
        if p not in tcache: tcache[p]=objs[p].read_typetree()
        return tcache[p]
    n=0
    for o in env.objects:
        if o.type.name!='MeshRenderer': continue
        r=o.read_typetree(); go=objs[r['m_GameObject']['m_PathID']].read_typetree()
        mf=tp=None
        for c in go['m_Component']:
            x=objs[c['component']['m_PathID']]
            if x.type.name=='MeshFilter': mf=x.read_typetree()
            if x.type.name=='Transform': tp=x.path_id
        if not mf or tp is None: continue
        t,mo=deref(af,mf['m_Mesh'])
        if mo is None: continue
        key=(t.name,mo.path_id)
        if key not in meshcache:
            m=mo.read_typetree()
            meshcache[key]=(m['m_Name'],m['m_LocalAABB'],[s['localAABB'] for s in m['m_SubMeshes']])
        mname,aabb,subs=meshcache[key]
        sb=r.get('m_StaticBatchInfo',{})
        if sb.get('subMeshCount',0):
            boxes=subs[sb['firstSubMesh']:sb['firstSubMesh']+sb['subMeshCount']]; root=r['m_StaticBatchRoot']['m_PathID']
        else: boxes=[aabb]; root=None
        pts=[]; ys=[]
        for b in boxes:
            c=b['m_Center']; e=b['m_Extent']
            for sx in(-1,1):
              for sy in(-1,1):
                for sz in(-1,1):
                    p=(c['x']+sx*e['x'],c['y']+sy*e['y'],c['z']+sz*e['z'])
                    cur=root if root is not None else tp
                    while cur:
                        d=tr(cur); s=d['m_LocalScale'];q=d['m_LocalRotation'];l=d['m_LocalPosition']
                        p=rot((q['x'],q['y'],q['z'],q['w']),(p[0]*s['x'],p[1]*s['y'],p[2]*s['z'])); p=(p[0]+l['x'],p[1]+l['y'],p[2]+l['z']); cur=d['m_Father']['m_PathID']
                    pts.append((round(p[0],1),round(p[2],1))); ys.append(p[1])
        mats=[]
        for mp in r['m_Materials']:
            t2,x=deref(af,mp)
            if x is None: continue
            k=(t2.name,x.path_id)
            if k not in matcache: matcache[k]=x.read_typetree()['m_Name']
            mats.append(matcache[k])
        rec=dict(go=go['m_Name'],mesh=mname,mats=mats,hull=hull(pts),y0=min(ys),y1=max(ys),enabled=r['m_Enabled'],layer=go['m_Layer'],active=go['m_IsActive'])
        out.append(rec); rend[(lv,o.path_id)]=len(out)-1; n+=1
    print(lv,n,flush=True)
pickle.dump((out,rend),open('geom.pkl','wb'))
