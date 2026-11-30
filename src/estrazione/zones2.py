import pickle,struct,glob,UnityPy
exec(open('labels.py').read().split('labels=[]')[0])
env=UnityPy.load(base+'/level3'); objs=list(env.files.values())[0].objects
mesh=list(UnityPy.load(base+'/sharedassets3.assets').files.values())[0].objects[56].read_typetree()
print(mesh['m_Name'],mesh['m_LocalAABB'])
ids={'garmentdistrict':2457,'hellskitchen':2466,'murrayhill':2495,'midtown':2484,'lowermanhattan':2488,'industrycity':2493,'thehamptons':2469}
Z={}
for n,pid in ids.items():
    r=objs[pid].read_typetree(); go=objs[r['m_GameObject']['m_PathID']].read_typetree()
    tp=trof(objs,go)
    c=mesh['m_LocalAABB']['m_Center']; e=mesh['m_LocalAABB']['m_Extent']
    def w(local):
        p=local; cur=tp
        while cur:
            t=objs[cur].read_typetree(); s=t['m_LocalScale'];q=t['m_LocalRotation'];l=t['m_LocalPosition']
            p=rot((q['x'],q['y'],q['z'],q['w']),(p[0]*s['x'],p[1]*s['y'],p[2]*s['z'])); p=(p[0]+l['x'],p[1]+l['y'],p[2]+l['z']); cur=t['m_Father']['m_PathID']
        return (round(p[0]),round(p[2]))
    pts={w((c['x']+sx*e['x'],c['y']+sy*e['y'],c['z']+sz*e['z'])) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)}
    Z[n]=list(pts); print(n,sorted(pts))
pickle.dump(Z,open('zones.pkl','wb'))
