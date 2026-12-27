from check import *
from pathlib import Path as P
import subprocess,sys,base64
s=P('main.js').read_text().replace("home(0);requestAnimationFrame(cycle)",'''home(0)
window.testScene=(i)=>{
const click=id=>document.getElementById(id).click()
let assert=(v,m)=>{if(!v)throw Error(m)}
assert(!document.querySelector('#closet'),'no wardrobe');const previous=steadyPOV;click('stabilize');assert(previous!==steadyPOV,'steady')
click("quests");click("tour"+i)
const shots=[]
for(let j=0;j<3;j++){
 assert(sceneStep===j&&mode==='mission','start')
 missionTick(.04,0);click('mAction')
 for(let k=0;k<90&&!arrived;k++)missionTick(.12,0)
 assert(arrived,'travel')
 missionTick(.01,5000)
 if(i<2){click('mAction');let a=(i===0?[1,0,1]:[2,0,1])[j];click('pick'+(a===0?1:0));assert($('#feedback').textContent.length,'wrong');click('pick'+a)}
 else{flow=1.57;click('mAction');assert(!overlay,'timing');flow=0;click('mAction')}
 assert(milestones[i]===j+1&&$('#advance'),'earned')
 shots.push($('.paper img').src);click('advance')
}
assert($('.missions')&&!$('#award'),'locked')
click("close");return [soft,shots]
}
window.progress=()=>[score5(),suit]''')
P('mtest.js').write_text(s)
subprocess.run(['node_modules/.bin/esbuild','mtest.js','--bundle','--minify','--outfile=mtest.min.js'],check=True)
P('mtest.html').write_text(P('index.html').read_text().replace('/*BUNDLE*/',P('mtest.min.js').read_text().replace('</script','<\\/script')))
for env in sys.argv[1:] or ['desk','portrait','soft']:
 b=page(820,480) if env=='desk' else page(390,740)
 if env=='soft':b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P('mtest.html').resolve().as_uri())
 for i in range(3):
  soft,imgs=b.evaluate("i=>testScene(i)",i)
  assert soft==(env=='soft')
  for j,s in enumerate(imgs):P(f'm{env}{i}{j}.jpg').write_bytes(base64.b64decode(s.split(',')[1]))
  print(env,i,[len(p) for p in imgs],flush=True)
 b.reload();assert b.evaluate('progress()')==[9,0];b.close()
browser.close()
