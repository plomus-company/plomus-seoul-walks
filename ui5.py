from check import *
from pathlib import Path as P
errors=[]
for w,h,lang in [(320,568,'en'),(740,360,'ja'),(390,844,'ko'),(1024,700,'zh-Hans')]:
 b=page(w,h);b.on('pageerror',lambda e:errors.append(str(e)))
 b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P('Seoul_Explorer_06.html').resolve().as_uri())
 def tap(i):b.locator('#'+i).tap(timeout=6000)
 def shot(i):
  b.screenshot(path=f'{i}{w}.jpg')
  print(w,i,b.evaluate('''[...document.querySelectorAll("button,select,.top,.paper,.intro,.fine")].filter(e=>e.getBoundingClientRect().width&&(e.getBoundingClientRect().x<-.5||e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2)).map(e=>[e.className||e.tagName,e.innerText.slice(0,20),e.scrollWidth-e.clientWidth])'''),flush=True)
 b.locator('.lang').select_option(lang)
 shot('home');button=b.locator('#stabilize');previous=button.get_attribute('aria-pressed')
 tap('stabilize');assert button.get_attribute('aria-pressed')!=previous;tap('stabilize')
 tap('quests');shot('menu');tap('tour0');shot('gate')
 tap('mhelp');b.locator('.lang').select_option('ko' if lang!='ko' else 'en');tap('ok')
 if w<360:b.keyboard.press('f')
 else:tap('mAction')
 b.wait_for_selector('#pad',state='detached',timeout=16000);b.keyboard.press('Space');tap('pick0');tap('pick1')
 with b.expect_download() as j:tap('mSave')
 assert j.value.path().stat().st_size>5000
 tap('advance');tap('mhome');b.reload();tap('quests');assert '1/3' in b.inner_text('#tour0');tap('tour0');assert '2/3' in b.inner_text('.place')
 tap('mlist');tap('tour1');tap('mAction');b.wait_for_selector('#pad',state='detached',timeout=16000)
 tap('mAction');tap('pick2');tap('advance');tap('mlist');tap('tour2');tap('mAction')
 b.wait_for_selector('#needle');shot('ship')
 for i in range(25):
  if b.locator('#advance').count():break
  tap('mAction');b.wait_for_timeout(130)
 tap('advance');tap('mlist');assert '1/3' in b.inner_text('#tour2')
 assert not errors,errors
 b.close();print(w,'pass')
browser.close()
