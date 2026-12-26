from check import *
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from shutil import copytree
from functools import partial
import json
class Files(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
with TemporaryDirectory() as tmp:
 copytree('web',Path(tmp)/'walks')
 srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Files,directory=tmp));t=Thread(target=srv.serve_forever,daemon=True);t.start()
 url=f'http://127.0.0.1:{srv.server_port}/walks/'
 b=page(390,844);b.set_default_timeout(30000)
 b.add_init_script("const old=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 errors=[];b.on('pageerror',lambda e:errors.append(str(e)))
 b.goto(url)
 b.wait_for_function('navigator.serviceWorker.controller!==null')
 b.tap('#passport');b.wait_for_function("document.querySelector('#offline').textContent.includes('준비 완료')")
 assert b.evaluate('''async()=>{let m=await(await fetch('./manifest.webmanifest')).json();return (await Promise.all(m.icons.map(async i=>{let x=new Image;x.src=i.src;await x.decode();return x.naturalWidth+'x'+x.naturalHeight===i.sizes}))).every(Boolean)}''')
 b.tap('#pickup');b.tap('#meet');b.tap('#answer1');b.tap('#ok');b.tap('#take');b.tap('#stayCity');b.tap('#leave')
 assert '2/39' in b.inner_text('#passport')
 print('ready, manifest and 3 icons, 2/39')
 srv.shutdown();srv.server_close()
 b.context.set_offline(True)
 for endpoint in ['','index.html','?mode=home']:
  r=b.goto(url+endpoint);assert r.ok and r.from_service_worker
  assert '2/39' in b.inner_text('#passport')
  b.tap('#passport');b.tap('#pickup');assert '2 / 5' in b.inner_text('#stage')
  print('offline reload and resume',endpoint or '/')
 b.tap('#leave');b.tap('#passport');b.tap('#tabm');b.tap('#jumpm1');b.tap('#mAction')
 b.wait_for_selector('#pad',state='detached');b.tap('#mAction');b.tap('#pick2');b.tap('#advance');b.tap('#mhome')
 b.reload();assert '3/39' in b.inner_text('#passport')
 assert not errors,errors
 print('PASS offline mission 3/39');b.close()
browser.close()
