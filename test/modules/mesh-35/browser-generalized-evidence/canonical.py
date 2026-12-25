import json,sys
def canon(a):
    out={k:v for k,v in a.items() if k not in ['edges','faces','loops','starts','attrs','uv','pin','edgeMeta','faceMeta','selected']}
    attrs=a['attrs']; edge=lambda i:tuple(sorted(a['edges'][i]))
    def cycle(f):
        l=list(f);return tuple(min(l[i:]+l[:i] for i in range(len(l))))
    out['point']=[(attrs['Witness Point'][i],attrs['Witness Point float'][i],i in a['selected'][0]) for i in range(len(a['vertices']))]
    out['edge']=sorted((edge(i),attrs['Witness Edge'][i],attrs['Witness Edge float'][i],a['edgeMeta'][i],i in a['selected'][1]) for i in range(len(a['edges'])))
    out['face']=[]
    for i,f in enumerate(a['faces']):
        corners=[]
        for j in range(a['starts'][i],a['starts'][i]+len(f)):
            v,e=a['loops'][j];corners.append((v,edge(e),attrs['Witness Corner'][j],attrs['Witness Corner float'][j],a['uv'][j],a['pin'][j]))
        out['face'].append((cycle(f),attrs['Witness Face'][i],attrs['Witness Face float'][i],a['faceMeta'][i],i in a['selected'][2],sorted(corners)))
    out['face'].sort()
    return out
if __name__=='__main__':
 a,b=map(lambda p:canon(json.load(open(p))),sys.argv[1:3]);assert a.keys()==b.keys()
 for k in a:
    if a[k]!=b[k]:
      print(k, 'DIFFERENT')
      for x,y in zip(a[k],b[k]):
        if x!=y:print('oracle',x,'actual',y)
      raise AssertionError(k)
 print('semantic exact match')
