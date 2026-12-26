from check import *
from pathlib import Path as P
import json,base64,math
def fresh(url):
 b=page(360,740)
 b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P(url).resolve().as_uri());return b
b=fresh('qa.html')
b.evaluate('''()=>{for(let i=0;i<12;i++)qa(i)}''')
items=b.evaluate('JSON.parse(localStorage.getItem("plomus-seoul-walks-01"))')
assert len(items)==12
b.close()
cities=[]
for i,d in enumerate(['.','nam','han']):
 m=json.load(open(d+'/city.json'));p=[m['nodes'][j] for j in m['path']]
 cities.append(dict(target=5,time=2,sky=0,stamp=True,d=sum(math.dist(a,c) for a,c in zip(p,p[1:])),pics=['data:image/jpeg;base64,'+base64.b64encode(P(f'desk{i}{j}.jpg').read_bytes()).decode() for j in range(5)]))
old=dict(format='plomus.walks.1',items=[items[str(i)] for i in range(12)],trip=cities[0].copy());del old['trip']['stamp']
new=dict(format='plomus.walks.2',items=old['items'],cities=cities)
b=fresh('mtest.html')
for i in range(3):b.evaluate('i=>testScene(i)',i)
earned=b.evaluate('JSON.parse(localStorage.getItem("plomus:extra:05"))');assert earned=={'steps':[3,3,3],'suit':2}
b.close()
b=fresh('Seoul_Explorer_06.html')
def upload(t):b.locator('#fileIn').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(t).encode()})
def merge(t,c):
 b.click('#help');upload(t);b.click('#applyFile');b.click('#ok');b.reload();assert str(c)+'/27' in b.inner_text('#book')
merge(old,17);print('03 imported',flush=True)
merge(new,27);print('04 merged',flush=True)
b.click('#book');b.screenshot(path='all.jpg');b.click('#area2');assert b.locator('.jitem img').count()==5
b.click('#close');b.click('#leave');b.click('#help')
upload(dict(new,cities=[cities[1],cities[2],cities[0]]));b.wait_for_function("document.querySelector('#fileInfo').textContent.includes('JSON')")
with b.expect_download() as r:b.click('#backup')
obj=json.loads(r.value.path().read_text())
for a,c in zip(obj['cities'],new['cities']):
 print({k:(str(v)[:40],str(c.get(k))[:40]) for k,v in a.items() if v!=c.get(k)},flush=True)
 assert abs(a['d']-c['d'])<1e-7
 c['d']=a['d']
assert obj==dict(new,format='plomus.walks.3',extra={'steps':[0,0,0],'suit':0})
b.click('#close');b.click('#quests');assert not b.locator('#award').count();b.click('#close')
complete=dict(obj,extra=earned)
b.click('#help');upload(dict(complete,extra={'steps':[3,4,3],'suit':3}));b.wait_for_function("document.querySelector('#fileInfo').textContent.includes('JSON')")
assert not b.locator('#applyFile').count()
b.click('#close');merge(complete,27);b.click('#quests')
with b.expect_download() as medal:b.click('#award')
medal.value.save_as('certificate.png')
png=P('certificate.png').read_bytes();assert png.startswith(b'\x89PNG') and len(png)>20000 and int.from_bytes(png[16:20],'big')==1280 and int.from_bytes(png[20:24],'big')==820
b.click('#outfits');b.click('#wear3');b.click('#closetDone');b.reload()
b.click('#help')
with b.expect_download() as backup:b.click('#backup')
restored=json.loads(backup.value.path().read_text())
assert restored==dict(complete,extra={'steps':[3,3,3],'suit':3})
b.close();b=fresh('Seoul_Explorer_06.html');merge(restored,27)
b.click('#closet');assert b.locator('#wear3.on').count()==1
print('PASS 05 award PNG, gold suit, full roundtrip',len(png))
print('PASS 27/27, 3 stamps, corrupt rejected, exported',len(json.dumps(obj).encode()))
b.close();browser.close()
