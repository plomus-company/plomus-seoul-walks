from check import *
import sys,json
from pathlib import Path as P
url=P('Seoul_Explorer_06.html').resolve().as_uri()
errors=[]
def start(soft,w,h):
 b=page(w,h);b.on('pageerror',lambda e:errors.append(str(e)))
 if soft:b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(url);b.set_default_timeout(40000);return b
def run(soft,w,h):
 b=start(soft,w,h)
 def tap(i):b.locator('#'+i).tap()
 def shot(i):
  b.screenshot(path=f'ui{w}-{i}.jpg')
  print(w,i,b.evaluate('''[...document.querySelectorAll("button,select,.top,.paper,.tripbottom,.intro,.fine")].filter(e=>e.getBoundingClientRect().width&&(e.getBoundingClientRect().x<-.5||e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2)).map(e=>[e.className||e.tagName,e.innerText.slice(0,20),e.scrollWidth-e.clientWidth])'''),flush=True)
 shot('home');tap('enterCity');shot('metro');tap('line1');b.wait_for_selector('#take');shot('nam')
 tap('meet');shot('npc');tap('answer0');tap('ok');tap('take');tap('stayCity')
 tap('guide');b.locator('.lang').select_option('en');tap('close');tap('journal');shot('journal');tap('enterCity');tap('line2');b.wait_for_selector('#take');shot('han')
 tap('take');tap('stayCity');tap('mini');shot('map');tap('close');tap('leave')
 b.locator('.lang').select_option('ja');tap('enterCity');shot('ja');tap('close')
 b.locator('.lang').select_option('zh-Hans');tap('enterCity');shot('zh');tap('close')
 tap('help')
 with b.expect_download() as r:tap('backup')
 data=json.loads(r.value.path().read_text())
 assert data['cities'][1]['stamp'] and [t['target'] for t in data['cities']]==[0,1,1]
 b.close()
 b=start(True,375,800);tap('help')
 def upload(t):b.locator('#fileIn').set_input_files({'name':'progress.json','mimeType':'application/json','buffer':json.dumps(t).encode()})
 upload({'format':'plomus.walks.1','items':data['items'],'trip':data['cities'][0]});tap('applyFile');tap('ok')
 tap('help');upload(data);tap('applyFile');tap('ok');b.reload()
 tap('help')
 with b.expect_download() as r:tap('backup')
 check=json.loads(r.value.path().read_text())
 for i in [1,2]:assert data['cities'][i]['pics']==check['cities'][i]['pics']
 assert check['cities'][1]['stamp']
 tap('close');tap('enterCity');tap('line1');b.wait_for_selector('#stage');assert '2 / 5' in b.inner_text('#stage');tap('pace');tap('pace');tap('move');b.wait_for_selector('#take');tap('take');tap('stayCity');tap('leave')
 assert not errors,errors
 b.close();print('PASS',w,flush=True)
if 'soft' in sys.argv:run(True,320,568)
if 'gl' in sys.argv:run(False,390,844)
browser.close()
