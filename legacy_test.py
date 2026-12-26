"""Pass the v0.5 executable as argv[1] to test the prior build's actual export."""
from check import *
import json,sys,base64,math
from pathlib import Path as P
errors=[]
def fresh(file):
 b=page(390,780);b.on('pageerror',lambda e:errors.append(str(e)))
 b.add_init_script("const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n=='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P(file).resolve().as_uri());return b
def merge(data):
 b.click('#help')
 b.locator('#fileIn').set_input_files(dict(name='record.json',mimeType='application/json',buffer=json.dumps(data).encode()))
 b.click('#applyFile');b.click('#ok')
def data(path):return 'data:image/jpeg;base64,'+base64.b64encode(P(path).read_bytes()).decode()
cities=[]
for i,f in enumerate(['.','nam','han']):
 m=json.load(open(f+'/city.json'));p=[m['nodes'][k] for k in m['path']]
 cities.append(dict(target=5,d=sum(math.dist(a,c) for a,c in zip(p,p[1:])),pics=[data(f'desk{i}{j}.jpg') for j in range(5)],stamp=i!=2,sky=0,time=1))
b=fresh('qa.html');b.evaluate('()=>{for(let i=0;i<12;i++)qa(i)}')
items=b.evaluate('JSON.parse(localStorage.getItem("plomus-seoul-walks-01"))')
b.close()
old=dict(format='plomus.walks.3',extra={'steps':[3,3,3],'suit':2},cities=cities,items=[items[str(i)] for i in range(12)])
if len(sys.argv)>1:
 b=fresh(sys.argv[1]);merge(old)
 b.click('#help')
 with b.expect_download() as r:b.click('#backup')
 old=json.loads(r.value.path().read_text());print('v0.5 exported',len(old['items']))
 b.close()
b=fresh('Seoul_Explorer_06.html');merge(old);b.reload()
assert '38/39' in b.inner_text('#passport')
b.tap('#passport');b.tap('#pickup')
assert b.locator('#answer0').count()==1
b.tap('#answer0');b.tap('#answer1');b.tap('#ok');b.tap('#leave');b.reload()
assert '39/39' in b.inner_text('#passport');b.tap('#passport')
with b.expect_download() as d:b.tap('#pickup')
assert d.value.path().stat().st_size>20000
b.tap('#passWard');b.tap('#wear3');b.tap('#closetDone');b.reload()
b.tap('#help')
with b.expect_download() as d:b.tap('#backup')
saved=json.loads(d.value.path().read_text())
assert saved['items']==old['items'] and saved['extra']=={'steps':[3,3,3],'suit':3}
for a,c in zip(saved['cities'],old['cities']):assert a['pics']==c['pics'] and a['stamp']
assert not errors,errors
print('PASS missing stamp, 38 to 39, all 27 JPEGs unchanged, gold and certificate')
b.close();browser.close()
