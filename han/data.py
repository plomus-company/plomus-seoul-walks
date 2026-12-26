from roads import *
import numpy as np, gzip, math, random,json,re
from pathlib import Path
random.seed(328)
bbox=box(-180,-444,1020,609)
N=list(G)
lookup={k:i for i,k in enumerate(N)}
spots=[nearest(p) for p in [(348, 122), (-88, 334), (428, 234), (795, -140), (614, -59)]]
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
 if False and t.get('barrier')=='wall' and line.length>22:walls.append(pts(line.simplify(1)))
 if p[0]!=p[-1] or len(p)<4:continue
 poly=Polygon(p).buffer(0)
 if poly.is_empty or poly.geom_type!='Polygon':continue
 if False and (t.get('leisure') in ['park','garden'] or t.get('landuse') in ['grass','recreation_ground','forest'] or t.get('natural') in ['wood','grassland'] or k==424080008):
  parks.append(pts(poly.simplify(1.8).exterior)[:-1]);continue
 if 'building' not in t or t.get('building') in ['no','roof','construction'] or poly.area<18 or k in [1555991263,238866254]:continue
 if track.intersects(poly.buffer(.7)):cut+=1;continue
 if not bbox.contains(poly.centroid):continue
 r=poly.simplify(.57)
 x,z=poly.centroid.x,poly.centroid.y
 style=2 if poly.area>750 else 0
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
assert len(set(route))==len(route)
water=[]
if 'han'=='han':
 shore=LineString([ns[i] for i in ways[469332612][0]]).intersection(box(-220,-490,1080,640)).simplify(1)
 water=pts(shore)+[[-220,-490],[1080,-490]]
 assert Polygon(water).is_valid
 for k in [25979109,270550732,305677067,305677071,305692221]:
  parks.append(pts(Polygon([ns[i] for i in ways[k][0]]).simplify(1).exterior)[:-1])
hgt=np.frombuffer(gzip.open('srtm').read(),dtype='>i2').reshape(3601,3601)
# Smooth surface to reduce roof and tree artefacts.
def terrain(x,y):
 a=(0.49+y/111000)*3600;b=(0.988+x/88330)*3600
 q=w=0
 for i in range(round(a)-2,round(a)+3):
  for j in range(round(b)-2,round(b)+3):
   m=math.exp(-((i-a)**2+(j-b)**2)/1.8)
   q+=float(hgt[i,min(3600,j)])*m;w+=m
 return 6.0 # Level water and promenade for the riverside scene
grid=[[terrain(x,y) for x in range(-240,1081,20)] for y in range(-500,661,20)]
info={'water':water,'license':'© OpenStreetMap contributors, https://www.openstreetmap.org/copyright • ODbL 1.0','geo':[126.988,37.51,88330,-111000],'nodes':[ns[i] for i in N],'edges':edges,'via':[lookup[j] for j in spots],'path':[lookup[j] for j in route],'buildings':build,'parks':parks,'roads':streets,'walls':walls,'heightTypes':heights}
Path('city.json').write_text(json.dumps(info,separators=(',',':'),ensure_ascii=False))
Path('terrain.json').write_text(json.dumps(grid,separators=(',',':')))
print('nodes edges path buildings parks roads walls, height sources, skipped',*(len(info[i]) for i in ['nodes','edges','path','buildings','parks','roads','walls']),heights,cut)
print('elevations',*[terrain(*ns[j]) for j in spots])
print('collisions',[(n,round(track.intersection(LineString(w)).length)) for n,w in enumerate(walls) if track.intersects(LineString(w))])
