import pickle
B,bg,vpos=pickle.load(open('shapes.pkl','rb')); ref,_,_=pickle.load(open('ref.pkl','rb')); bres=pickle.load(open('bres.pkl','rb')); out,rend=pickle.load(open('geom.pkl','rb'))
for k in ref:
    if k not in B:
        print(k, ref[k]['BuildingType'], ref[k]['Neighbourhood'])
        for e in bres.get(k,[]):
            hs=[out[rend[(e['level'],r)]] for r in e['rend'] if (e['level'],r) in rend]
            print('  ',e['level'],e['cls'],len(e['rend']),[(h['go'],[ (round(x),round(z)) for x,z in h['hull']][:4]) for h in hs[:6]])
