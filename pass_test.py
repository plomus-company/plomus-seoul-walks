from check import *
import json
errors=[]
def start(w,h):
 b=page(w,h);b.on('pageerror',lambda e:errors.append(str(e)));b.set_default_timeout(12000)
 b.add_init_script("let prior=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t=='webgl2'?null:prior.call(this,t,...a)}")
 b.goto(Path('Seoul_Explorer_06.html').resolve().as_uri());return b
for w,h,lang in [(390,844,'ko'),(320,568,'en'),(568,320,'en'),(740,360,'ja'),(1024,720,'zh-Hans'),(820,480,'ko'),(360,640,'ja'),(667,375,'en')]:
 b=start(w,h);b.locator('.lang').select_option(lang);b.screenshot(path=f'h{w}.jpg')
 def tap(q):b.locator('#'+q).tap()
 print(w,'bounds',b.evaluate("""()=>{const r=q=>document.querySelector(q).getBoundingClientRect();return [r('.intro').top-r('.top').bottom,r('.bottom').top-r('.intro').bottom,...[...document.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id)]}"""))
 tap('passport');b.screenshot(path=f'pass{w}.jpg')
 assert '0 / 39' in b.inner_text('.pstat')
 for k in 'wmc':tap('tab'+k);assert b.locator('.pitem').count()==(4 if k=='w' else 3)
 if w==390:
  tap('pickup');tap('meet');tap('answer1');tap('ok');tap('take');tap('stayCity');tap('leave')
  b.reload();tap('passport');assert '2 / 39' in b.inner_text('.pstat')
  tap('pickup');assert '2 / 5' in b.inner_text('#stage');tap('leave')
  tap('passport');tap('tabw');tap('jumpw2');assert b.locator('#auto').count()
  b.reload();b.keyboard.press('p');tap('pickup');assert b.locator('#auto').count();tap('home')
  tap('passport');tap('tabm');tap('jumpm0');tap('mAction')
  b.wait_for_selector('#pad',state='detached',timeout=30000)
  tap('mAction');tap('pick1');tap('advance');b.reload();tap('passport');assert '3 / 39' in b.inner_text('.pstat')
  tap('pickup');assert '2/3' in b.inner_text('.place')
  print('resume city, walk, mission passed')
 b.close();assert not errors,errors
browser.close()
