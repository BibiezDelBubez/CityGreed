import gzip, struct, sys, pickle
class R:
    def __init__(s,b): s.b=b; s.p=0; s.types={}; s.refs={}
    def u(s,f):
        v=struct.unpack_from('<'+f,s.b,s.p); s.p+=struct.calcsize('<'+f); return v[0]
    def string(s):
        w=s.u('B'); n=s.u('i')
        if w not in (0,1): raise ValueError('bad string at %d'%s.p)
        raw=s.b[s.p:s.p+n*(w+1)]; s.p+=n*(w+1)
        return raw.decode('utf-16-le' if w else 'latin-1','replace')
    def type(s):
        e=s.u('B')
        if e==47: i=s.u('i'); s.types[i]=s.string(); return s.types[i]
        if e==48: return s.types[s.u('i')]
        if e==46: return None
        raise ValueError('bad type entry %d at %d'%(e,s.p))
    def entry(s):
        e=s.u('B')
        if e in (5,7,49): return e,None,None
        if e==6: n=s.u('q'); return e,None,n
        if e==8:
            n=s.u('i'); sz=s.u('i'); d=s.b[s.p:s.p+n*sz]; s.p+=n*sz; return e,None,d
        named = e%2==1
        name = s.string() if named else None
        base = e if named else e-1
        if base in (1,3):
            t=s.type(); i=s.u('i') if base==1 else None
            node={'$type':t}; items=s.body(node)
            if i is not None: s.refs[i]=node
            return e,name,node
        f={9:'i',11:'i',15:'b',17:'B',19:'h',21:'H',23:'i',25:'I',27:'q',29:'Q',31:'f',33:'d',43:'?'}
        if base==9: return e,name,('$ref',s.u('i'))
        if base in f: return e,name,s.u(f[base])
        if base in (13,35,41): v=s.b[s.p:s.p+16].hex(); s.p+=16; return e,name,v
        if base==37: v=s.b[s.p:s.p+2].decode('utf-16-le'); s.p+=2; return e,name,v
        if base in (39,): return e,name,s.string()
        if base==45: return e,name,None
        raise ValueError('unknown entry %d at %d'%(e,s.p))
    def body(s,node):
        while True:
            e,name,v=s.entry()
            if e==5: return
            if e==6:
                arr=[]
                while True:
                    e2,n2,v2=s.entry()
                    if e2==7: break
                    arr.append(v2)
                node['$items']=arr
            elif e==8: node['$bytes']=v
            elif name is None: node.setdefault('$vals',[]).append(v)
            else: node[name]=v
def load(path):
    r=R(gzip.open(path,'rb').read())
    e,n,root=r.entry()
    return root,r
