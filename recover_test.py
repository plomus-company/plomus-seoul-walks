from check import *
from pathlib import Path as P
import json
errors=[]
for storage in ['bad','full','normal']:
 b=page(375,812);b.on('pageerror',lambda e:errors.append(str(e)))
 b.add_init_script("""const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n=='webgl2'?null:orig.call(this,n,...a)}""")
 if storage=='bad':b.add_init_script("""if(!sessionStorage.once){sessionStorage.once=1;localStorage.setItem('plomus-seoul-walks-01','{"0":{"pic":42,"score":3}}');localStorage.setItem('plomus:extra:05','{"steps":[5,5,5],"suit":3}');localStorage.setItem('plomus:seoul:jongno:v2','{"target":2,"d":2,"pics":[null]}')}""")
 if storage=='full':b.add_init_script("Storage.prototype.setItem=function(){throw new DOMException('Quota','QuotaExceededError')}")
 b.goto(P('Seoul_Explorer_06.html').resolve().as_uri())
 assert '0/39' in b.inner_text('#passport')
 b.tap('#passport');b.tap('#pickup');b.tap('#take');b.tap('#stayCity');b.tap('#move')
 b.wait_for_timeout(850)
 def switch(hide):b.evaluate("""hide=>{Object.defineProperty(document,'hidden',{value:hide,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}""",hide)
 switch(True);switch(False);b.wait_for_timeout(300);s=b.inner_text('#stage');b.wait_for_timeout(700);assert b.inner_text('#stage')==s
 b.tap('#leave');b.tap('#passport')
 if storage=='full':
  assert b.locator('#backup').count()
  with b.expect_download() as d:b.click('#backup')
  assert json.loads(d.value.path().read_text())['cities'][0]['target']==1
 else:
  b.reload();assert '1/39' in b.inner_text('#passport')
 print('PASS',storage,s);b.close()
assert not errors,errors
browser.close()
