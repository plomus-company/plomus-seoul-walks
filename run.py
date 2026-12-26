from check import *
from pathlib import Path as P
import base64,sys,subprocess
s=P('main.js').read_text()
s=s.replace('home(0);requestAnimationFrame(cycle)',"""home(0)
window.tour=(i)=>{
 const click=k=>document.getElementById(k).click()
 function assert(x,m){if(!x)throw Error(m)}
 click('enterCity');click('line'+i);click('skip')
 assert(zone===i&&target===0&&focused,'start')
 click('meet');click('answer'+[0,1,0][i]);assert(!trip.stamp&&$('#reply').innerText,'wrong')
 click('answer'+[1,0,1][i]);assert(trip.stamp,'correct');click('ok')
 for(let j=0;j<5;j++){
 assert(focused&&target===j,'stage '+j)
 cityReadout()
 if(i===2&&j===3||i===0&&j>=3){timeOfDay=j===3?1:2;lightCity()}
 if(i===2&&j===4){timeOfDay=2;lightCity()}
 click('take');click('continue')
 if(j<4){
  speed=3
  for(let n=0;n<1500&&!focused;n++)cityTick(.14,0)
 }
 }
 assert(trip.pics.length===5&&target===5&&tripSaved,'complete')
 let result=[soft,full.total,trip.pics];closeTrip();exitCity();return result
}
window.assertAll=()=>maps.map((_,i)=>{setDistrict(i);openCity();let ok=target===5&&trip.pics.length===5&&trip.stamp;openCity(true);active=buildDetour(stages[3]);roadMode='free';running=true;speed=3;focused=false
 for(let j=0;j<1700&&running;j++)cityTick(.1,0)
 if(length2(here,N[stages[3]])>.02)throw Error('detour')
 resumeGuide();for(let j=0;j<1700&&!focused;j++)cityTick(.1,0)
 if(roadMode!=='guide'||!focused)throw Error('return')
 exitCity();return ok})
""")
P('verify.js').write_text(s)
subprocess.run(['node_modules/.bin/esbuild','verify.js','--bundle','--minify','--outfile=verify.min.js'],check=True)
P('verify.html').write_text(P('index.html').read_text().replace('/*BUNDLE*/',P('verify.min.js').read_text().replace('</script','<\\/script')))
for env in sys.argv[1:] or ['desk','soft','mobile']:
 b=page(840,548) if env=='desk' else page(390,844)
 if env=='soft':b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P('verify.html').resolve().as_uri())
 for i in [1,2,0]:
  soft,dist,pics=b.evaluate('i=>tour(i)',i)
  assert soft==(env=='soft')
  for j,p in enumerate(pics):P(f'{env}{i}{j}.jpg').write_bytes(base64.b64decode(p.split(',')[1]))
  print(env,i,dist,[len(p) for p in pics],flush=True)
 b.reload();assert b.evaluate('assertAll()')==[True]*3
 print('PASS',env,flush=True);b.close()
browser.close()
