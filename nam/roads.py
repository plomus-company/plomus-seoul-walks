from parse import *
roads=[]
G=nx.Graph()
for k,(ids,t) in ways.items():
 h=t.get('highway')
 if not h or h=='cycleway' or t.get('access') in ['private','no'] or t.get('foot') in ['no','private'] or t.get('tunnel')=='yes' or t.get('area')=='yes' or t.get('indoor')=='yes':continue
 typ=0 if h in ['steps','footway','pedestrian','path'] else 1 if h in ['service','residential'] else 2
 roads.append((ids,typ,t))
 if typ==2:continue
 for a,b in zip(ids,ids[1:]):
  if not all(-146<ns[j][0]<986 and -394<ns[j][1]<586 for j in [a,b]):continue
  if a==b:continue
  G.add_edge(a,b,weight=math.dist(ns[a],ns[b])*(1.15 if typ else 1),name=t.get('name',h))
G=G.subgraph(max(nx.connected_components(G),key=len)).copy()
def nearest(p):return min(G,key=lambda a:math.dist(ns[a],p))
targets=[(-16,487),(211,463),(534,424),(811,361),(829,106),(781,-267)]
if __name__=='__main__':
 print(len(G),G.number_of_edges()); prev=None
 for p in targets:
  j=nearest(p);print(p,j,ns[j])
  if prev:
   path=nx.shortest_path(G,prev,j,weight='weight')
   print(round(LineString([ns[x] for x in path]).length),collections.Counter(G[a][b]['name'] for a,b in zip(path,path[1:])),[tuple(map(round,ns[a])) for a in path[::5]])
  prev=j
 print([(x,t.get('building')) for x,(ids,t) in ways.items() if t.get('name') in ['광화문','동십자각']])
