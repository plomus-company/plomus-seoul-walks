import xml.etree.ElementTree as ET,collections,math
import networkx as nx, shapely as sh
from shapely.geometry import Point,Polygon,LineString,box
root=ET.parse('osm').getroot()
def geo(lon,lat):return round((lon-126.978)*88330,2),round((37.554-lat)*111000,2)
def tags(e):return {i.get('k'):i.get('v') for i in e.findall('tag')}
ns={int(n.get('id')):geo(float(n.get('lon')),float(n.get('lat'))) for n in root.findall('node')}
ways={int(w.get('id')):([int(i.get('ref')) for i in w.findall('nd')],tags(w)) for w in root.findall('way')}
if __name__=='__main__':
 print(root.attrib, len(ns),len(ways),collections.Counter(t['highway'] for ids,t in ways.values() if 'highway' in t))
 for n in root.findall('node')+root.findall('way'):
  t=tags(n);name=t.get('name','')
  if name in ['광화문','안국역','동십자각','국립현대미술관 서울','서울공예박물관','북촌문화센터','헌법재판소','정독도서관','삼청동','열린송현녹지광장','가회동성당','가회동 성당','북촌한옥마을','북촌 한옥마을','석정보름우물','경복궁','인사동길','인사동','안국동사거리']:
   k=int(n.get('id'));print(name,k,ns[k] if n.tag=='node' else LineString([ns[j] for j in ways[k][0]]).centroid, t.get('building'),t.get('highway'))
 print('buildings',sum('building' in t for ids,t in ways.values()))
