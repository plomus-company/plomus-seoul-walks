from roads import *
import numpy as np, gzip, math, random,json,re
from pathlib import Path
random.seed(328)
bbox=box(-180,-444,1020,609)
N=list(G)
lookup={k:i for i,k in enumerate(N)}
spots=[nearest(p) for p in [(-16,500),(213,403),(366,109),(444,16),(592,-278)]]
route=[]
for a,b in zip(spots,spots[1:]):
 part=nx.shortest_path(G,a,b,weight='weight')
 route+=part[:-1]
route.append(spots[-1]);track=LineString([ns[i] for i in route])
print('length',track.length,'stops',[(id,ns[id],round(track.project(Point(ns[id])))) for id in spots])
def pts(line):return [[round(x,1),round(y,1)] for x,y in line.coords]
edges=[[lookup[a],lookup[b]] for a,b in G.edges]
build=[];parks=[];walls=[];streets=[];heights=[0]*3;cut=0
for k,(li,t) in ways.items():
 p=[ns[j] for j in li]
 if len(p)<2:continue
 line=LineString(p)
 if not bbox.intersects(line):continue
 if t.get('barrier')=='wall' and line.length>22:walls.append(pts(line.simplify(1)))
 if p[0]!=p[-1] or len(p)<4:continue
 poly=Polygon(p).buffer(0)
 if poly.is_empty or poly.geom_type!='Polygon':continue
 if t.get('leisure') in ['park','garden'] or t.get('landuse') in ['grass','recreation_ground','forest'] or t.get('natural') in ['wood','grassland'] or k==424080008:
  parks.append(pts(poly.simplify(1.8).exterior)[:-1]);continue
 if 'building' not in t or t.get('building') in ['no','roof','construction'] or poly.area<18 or k in [170199440,236942291]:continue
 if track.intersects(poly.buffer(.7)):cut+=1;continue
 if not bbox.contains(poly.centroid):continue
 r=poly.simplify(.57)
 x,z=poly.centroid.x,poly.centroid.y
 style=1 if (z<30 and x>320 and poly.area<295) or (x<202 and z<405) else 2 if z>245 or poly.area>980 else 0
 h=None;src=2
 for j,key in enumerate(('height','building:levels')):
  a=re.match(r'^(\d+\.?\d*)',t.get(key,''))
  if a:
   h=float(a[1])*(3.2 if j else 1);src=j;break
 if not h:h=random.choice([3.8,4.5,5.3]) if style==1 else (random.choice([8,11,14,18]) if style==2 else random.choice([5,6.5,9]))
 heights[src]+=1
 build.append([pts(r.exterior)[:-1],round(max(2.5,min(h,80)),1),style,src])
for li,typ,t in roads:
 l=LineString([ns[j] for j in li]).intersection(bbox)
 if l.is_empty:continue
 for s in sh.get_parts(l):
  if s.length>1:streets.append([pts(s.simplify(.22)),typ,t.get('name','') if typ>0 else ''])
hgt=np.frombuffer(gzip.open('srtm').read(),dtype='>i2').reshape(3601,3601)
# Smooth surface to reduce roof and tree artefacts.
def terrain(x,y):
 a=(.42+y/111000)*3600;b=(.977+x/88330)*3600
 q=w=0
 for i in range(round(a)-2,round(a)+3):
  for j in range(round(b)-2,round(b)+3):
   m=math.exp(-((i-a)**2+(j-b)**2)/1.8)
   q+=float(hgt[i,j])*m;w+=m
 return round(q/w,1)
grid=[[terrain(x,y) for x in range(-240,1081,20)] for y in range(-500,661,20)]
info={'license':'© OpenStreetMap contributors, https://www.openstreetmap.org/copyright • ODbL 1.0','geo':[126.977,37.58,88330,-111000],'nodes':[ns[i] for i in N],'edges':edges,'via':[lookup[j] for j in spots],'path':[lookup[j] for j in route],'buildings':build,'parks':parks,'roads':streets,'walls':walls,'heightTypes':heights}
Path('../city.json').write_text(json.dumps(info,separators=(',',':'),ensure_ascii=False))
Path('../terrain.json').write_text(json.dumps(grid,separators=(',',':')))
print('nodes edges path buildings parks roads walls, height sources, skipped',*(len(info[i]) for i in ['nodes','edges','path','buildings','parks','roads','walls']),heights,cut)
print('elevations',*[terrain(*ns[j]) for j in spots])
print('collisions',[(n,round(track.intersection(LineString(w)).length)) for n,w in enumerate(walls) if track.intersects(LineString(w))])
