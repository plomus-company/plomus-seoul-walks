from check import *
import base64,sys,json
from pathlib import Path as P
import subprocess
s=P('main.js').read_text()
P('qa.js').write_text(s.replace('home(0);requestAnimationFrame(cycle)',"""home(0);window.qa=(i)=>{
 start(i);camera();draw()
 let fail=x=>{throw Error(x)}
 if(i===0){const old=steadyPOV;toggleCam();if(steadyPOV===old)fail('steady');toggleCam()}
 if(i%2===0){pressed.KeyD=true;for(let j=0;j<5;j++)walk(.1);pressed.KeyD=false}
 document.getElementById('auto').click()
 for(let j=0;j<100&&mode==='walk';j++)walk(.1)
 if(mode!=='shot'||got!==(i%2===0))fail('walk '+i)
 phase=i%3===2?0:Math.PI/2
 document.getElementById('snap').click()
 if(mode!=='result'||lastScore!==1+Number(i%2===0)+Number(i%3!==2))fail('score')
 return lastPic
};window.restore=()=>[count(),canSave];"""))
subprocess.run(['./node_modules/.bin/esbuild','qa.js','--bundle','--minify','--outfile=test.js'],check=True)
P('qa.html').write_text(P('index.html').read_text().replace('/*BUNDLE*/',P('test.js').read_text().replace('</script','<\\/script')))
def run(w,h,soft=False):
 b=page(w,h)
 if soft:b.add_init_script("let old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,...a){return n==='webgl2'?null:old.call(this,n,...a)}")
 b.goto(P('qa.html').resolve().as_uri())
 for i in range(12):
  pic=b.evaluate('i=>qa(i)',i);P('p%d_%02d.jpg'%(w,i)).write_bytes(base64.b64decode(pic.split(',')[1]))
 b.reload();print(w,soft,b.evaluate('restore()'),flush=True);assert b.evaluate('restore()')==[12,True]
 b.close()
for i in (sys.argv[1:] or ['a','b','c']):
 if i=='a':run(720,450)
 if i=='b':run(375,812)
 if i=='c':run(660,420,True)
browser.close()
