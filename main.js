// Ground projection follows the rig, including the lifted knee and swinging wrist.
// The shadow uses one dynamic strip instead of re-rendering the entire shadow map.
function travellingShadow(root,body,chest,head,legs){
 const positions=new Float32Array(12*12),indices=[]
 for(let i=0;i<12;i++){let b=i*4;indices.push(b,b+1,b+2,b+2,b+1,b+3)}
 const g=new T.BufferGeometry(),a=new T.BufferAttribute(positions,3)
 a.setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);g.setIndex(indices)
 const normals=new Float32Array(positions.length)
 for(let j=1;j<normals.length;j+=3)normals[j]=1
 g.setAttribute('normal',new T.BufferAttribute(normals,3))
 const m=new T.MeshBasicMaterial({color:0x1c2530,side:T.DoubleSide,transparent:true,opacity:.37,depthWrite:false})
 m.userData.shadowRig=true;m.forceSinglePass=true
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=1;root.add(mesh)
 const p=new T.Vector3(),q=new T.Vector3(),inv=new T.Matrix4()
 return slope=>{
  root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert()
  const y=root.rotation.y,cs=Math.cos(y),sn=Math.sin(y),sx=night?.27:.73,sz=night?.19:.11
  let k=0
  function project(o,out,dy=0){
   out.set(0,dy,0).applyMatrix4(o.matrixWorld).applyMatrix4(inv)
   out.x+=(cs*sx-sn*sz)*out.y;out.z+=(sn*sx+cs*sz)*out.y
  }
  function strip(o,b,w,h,end=0){
   project(o,p);project(b,q,end)
   const dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz)||1
   function write(pt,d){
    const x=pt.x+dz*d/L,z=pt.z-dx*d/L
    positions[k++]=x;positions[k++]=.018-slope*z;positions[k++]=z
   }
   write(p,w);write(p,-w);write(q,h);write(q,-h)
  }
  strip(body,chest,.153,.24,.462);strip(chest,head,.16,.12,.08)
  for(const {thigh,shin,boot,arm,fore} of legs){
   strip(thigh,shin,.104,.074);strip(shin,boot,.076,.065)
   strip(boot,boot,.073,.064,-.103)
   strip(arm,fore,.078,.06);strip(fore,fore,.059,.035,-.369)
  }
  a.needsUpdate=true;g.boundingSphere=null
 }
}

// Seeded foliage cutouts, layered around each crown in world space. The CPU
// path samples the same RGBA atlas and tests every fragment against depth.
function canopy(x,y,z,w,h,theme,variant=0){
 const bank=sc.userData.canopies??=new Map(),key=theme*3+variant
 if(!bank.has(key)){
  let n=theme===5?96:192,buf=new Uint8Array(n*n*4),seed=3789+variant*419
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  const palettes=[
   [0x182e24,0x25462e,0x426233,0x638044,0x9aa756],
   [0x47251b,0x87381c,0xb55221,0xd9842f,0xffbb43],
   [0x653e43,0xb96271,0xe796a3,0xffc5c2,0xffece2],
   [0x091a23,0x112f36,0x103636,0x26504f,0x56705a],
   [0x0e2c2b,0x144937,0x276447,0x497b4a,0x91ad5c],
   [0xffb458]
  ][theme]
  function paint(u,v,r,c,lum){
   for(let yy=Math.floor(v-r);yy<=v+r;yy++)for(let xx=Math.floor(u-r*1.32);xx<=u+r*1.32;xx++){
    if(xx<0||xx>=n||yy<0||yy>=n||((xx-u)*.77)**2+(yy-v)**2>r*r)continue
    const p=4*(yy*n+xx)
    buf[p]=Math.min(255,(c>>16)*lum);buf[p+1]=Math.min(255,((c>>8)&255)*lum);buf[p+2]=Math.min(255,(c&255)*lum);buf[p+3]=255
   }
  }
  if(theme===5){
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let a=4*(j*n+i),r=Math.min(1,Math.hypot(i-48,j-48)/48)
    buf[a]=255;buf[a+1]=180;buf[a+2]=76;buf[a+3]=Math.round(136*(1-r)**3)
   }
  }else{
   const buds=[]
   for(let j=0;j<54;j++){
    const a=j*2.4,d=Math.sqrt(rnd()),cx=96+Math.sin(a)*d*62,cy=102+Math.cos(a)*d*53,r=13+18*rnd()
    buds.push({cx,cy,r})
    for(let k=0;k<58;k++){
     const t=k/58
     paint(96+(cx-96)*t+Math.sin(t*3.1)*(cx-96)*.087,34+(cy-34)*t,1.4-t,0x433a2a,theme===3?.5:1)
    }
   }
   for(let {cx,cy,r} of buds){
    for(let k=0;k<154;k++){
     const a=rnd()*6.283,d=Math.sqrt(rnd()),u=Math.sin(a)*d,v=Math.cos(a)*d
     const f=.49+(cy-95)*.0043-.16*u+.21*v+.43*(rnd()-.5)
     paint(cx+u*r*1.08,cy+v*r,1+rnd()*2.43,palettes[Math.max(0,Math.min(4,Math.floor(f*5)))],.79+rnd()*.29)
    }
   }
  }
  const tex=new T.DataTexture(buf,n,n,T.RGBAFormat)
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  const mat=new T.SpriteMaterial({map:tex,transparent:theme===5,alphaTest:theme===5?0:.42,depthWrite:theme!==5,blending:theme===5?T.AdditiveBlending:T.NormalBlending})
  bank.set(key,mat)
 }
 const s=new T.Sprite(bank.get(key));s.position.set(x,y,z);s.scale.set(w,h,1);s.userData.lightHalo=theme===5
 sc.add(s)
}
function foliagePixels(pv,w,h){
 const q=new T.Vector4(),scale=.5*h*cam.projectionMatrix.elements[5]
 for(const obj of sc.children){
  if(!obj.isSprite||!obj.visible)continue
  const p=obj.position;q.set(p.x,p.y,p.z,1).applyMatrix4(pv)
  if(q.w<.25)continue
  const d=1/q.w,W=scale*obj.scale.x*d,H=scale*obj.scale.y*d,l=(1+q.x*d)*w/2-W/2,t=(1-q.y*d)*h/2-H/2
  const x1=Math.max(0,Math.ceil(l)),x2=Math.min(w,Math.ceil(l+W)),y1=Math.max(0,Math.ceil(t)),y2=Math.min(h,Math.ceil(t+H))
  if(x1>=x2||y1>=y2)continue
  const {width:n,data:b}=obj.material.map.image,glow=obj.userData.lightHalo,f=Math.min(.68,q.w*q.w*.000066)
  for(let y=y1;y<y2;y++){
   let row=(n-1-Math.floor((y-t)*n/H))*n
   for(let x=x1,k=y*w+x1;x<x2;x++,k++){
    if(d<=depth[k])continue
    const u=(row+Math.floor((x-l)*n/W))*4,alpha=b[u+3]
    if(!alpha)continue
    let col=pixels[k],r,g,bl
    if(glow){
     if(!col)continue
     r=Math.min(255,(col&255)+alpha);g=Math.min(255,((col>>8)&255)+alpha*.68);bl=Math.min(255,((col>>16)&255)+alpha*.25)
    }else{
     depth[k]=d;r=b[u]*(1-f)+f*(night?42:179);g=b[u+1]*(1-f)+f*(night?56:201);bl=b[u+2]*(1-f)+f*(night?77:215)
    }
    pixels[k]=0xff000000|(bl<<16)|(g<<8)|(r|0)
   }
  }
 }
}
// Soft edge occlusion and a little stone/wood grain for software rendering.
function finishPixels(w,h){
 for(let y=3;y<h-3;y++)for(let x=3,k=y*w+3;x<w-3;x++,k++){
  let d=depth[k];if(d<.014)continue
  let c=pixels[k],n=((Math.imul(k^75329,16978927)>>>27)-15)*.29
  const e=Math.max(depth[k-3],depth[k+3],depth[k-3*w],depth[k+3*w])-d
  if(e>d*.042&&e<d*.58)n-=Math.min(20,e*150/d)
  let red=c&255,green=(c>>8)&255,blue=(c>>16)&255
  pixels[k]=0xff000000|Math.max(0,Math.min(255,red+n))|Math.max(0,Math.min(255,green+n))<<8|Math.max(0,Math.min(255,blue+n))<<16
 }
}

import textList from './texts.json'
const locales=['ko','en','ja','zh-Hans'],nativeNames=['한국어','English','日本語','简体中文'],langKey='plomus:walks:locale',signTextures=[]
const defaultLocale=()=>{let saved;try{saved=localStorage.getItem(langKey)}catch{}let browser=(navigator.language||'en').toLowerCase().split('-')[0];return locales.includes(saved)?saved:browser==='zh'?'zh-Hans':['ko','ja'].includes(browser)?browser:'en'}
let language=defaultLocale(),li=locales.indexOf(language)
const L=n=>textList[n][li]
function docLang(){document.documentElement.lang=language;document.title=L(29)+' · PLOMUS 06'}
docLang()

import * as T from 'three'
// One compressed package. Decode once, then keep the colour tiles shared across routes.
// Index 0..15 = paving, deck, path, grass, granite, basalt, masonry, timber,
// tile, stucco, glazing, water, ripstop, canvas, leather and moss.
const surfaceTiles=[], textureCache=new Map()
const budget={mode:0,tier:1,last:0,cost:0,slow:0,fast:0,cool:0}
const mobileView=()=>Math.min(innerWidth,innerHeight)<780
const surfaceBudgetKey='plomus.quality.v1'
try{const n=Number(localStorage.getItem(surfaceBudgetKey));if(n===1||n===2){budget.mode=n;budget.tier=n===1?0:2}}catch{}
function resolutionRatio(gpu,w,h){
 const cap=(gpu?[425000,885000,1730000]:[131000,245000,465000])[budget.tier]
 return Math.min(gpu?Math.min(devicePixelRatio,[1,1.5,2][budget.tier]):1,Math.sqrt(cap/(w*h)))
}
// Resolution steps have separate downgrade and recovery windows to avoid oscillation.
function sampleBudget(now,ms){
 const dt=now-budget.last;budget.last=now
 if(budget.mode||dt>260||dt<=0||document.hidden)return
 if(budget.cool>0){budget.cool--;return}
 budget.cost=budget.cost*.84+ms*.16
 const high=budget.cost>(gl?22:32)||dt>(gl?46:80),low=budget.cost<(gl?12:15)&&dt<(gl?29:64)
 budget.slow=high?budget.slow+1:Math.max(0,budget.slow-1)
 budget.fast=low?budget.fast+1:0
 if((budget.slow>=7&&budget.tier>0)||(budget.fast>100&&budget.tier<2)){
  budget.tier+=budget.slow>=7?-1:1;budget.cool=55;budget.fast=budget.slow=0;budget.rescale=true
 }
}
function drawWithBudget(world,camera,drawScene){
 if(budget.rescale){budget.rescale=false;resize()}
 const start=typeof performance==='undefined'?0:performance.now()
 prepareSurfaces(world,camera)
 drawScene()
 if(start)sampleBudget(start,performance.now()-start)
}
function qualityControl(button,languageIndex=0){
 if(!button)return
 const words=[['화질','자동','절전','높음'],['Quality','Auto','Eco','High'],['画質','自動','省電力','高'],['画质','自动','节能','高']][languageIndex]
 const paint=()=>{button.textContent=words[0]+' · '+words[1+budget.mode];button.setAttribute?.('aria-label',button.textContent)}
 button.onclick=()=>{
  budget.mode=(budget.mode+1)%3;budget.tier=[1,0,2][budget.mode]
  budget.fast=budget.slow=budget.last=budget.cool=0
  try{localStorage.setItem(surfaceBudgetKey,String(budget.mode))}catch{}
  resize();dirty=true;paint()
 }
 paint()
}
function buildSurface(k,src){
 const values=new Uint8Array(65536),levels=[]
 let mean=0
 for(let i=0,p=0;i<65536;i++,p+=4){const v=(src[p]*3+src[p+1]*4+src[p+2])>>3;mean+=v;values[i]=v}
 mean/=65536
 const amp=[.96,.83,.84,.84,.99,.9,.97,.97,1,.84,.78,.87,1,.89,.86,.84][k]
 for(let i=0;i<65536;i++)values[i]=Math.max(46,Math.min(238,135+(values[i]-mean)*amp*147/Math.max(80,mean)))
 levels.push(values)
 for(let n=256;n>16;n/=2){
  const last=levels.at(-1),next=new Uint8Array(n*n/4)
  for(let i=0;i<next.length;i++){
   const j=(Math.floor(i/(n/2))*n+i%(n/2))*2
   next[i]=(last[j]+last[j+1]+last[j+n]+last[j+n+1])>>2
  }
  levels.push(next)
 }
 return {src,mean,levels}
}
function readSurfaces(){
 if(typeof Image==='undefined')return
 const image=new Image()
 image.onload=()=>{
  const c=document.createElement('canvas');c.width=c.height=256
  const q=c.getContext('2d',{willReadFrequently:true}),w=image.naturalWidth/4,h=image.naturalHeight/4
  for(let k=0;k<16;k++){
   q.drawImage(image,(k%4)*w+4,(k>>2)*h+4,w-8,h-8,0,0,256,256)
   surfaceTiles[k]=buildSurface(k,q.getImageData(0,0,256,256).data)
  }
  dirty=true
 }
 image.src='./surfaces.webp'
}
function stampMaterial(m,index){
 m.userData.sample=index
 if(index<0||!gl||!surfaceTiles[index]||m.userData.bound)return m
 let tex=textureCache.get(index)
 if(!tex){
  const {src,levels}=surfaceTiles[index],out=new Uint8Array(src.length)
  for(let k=0;k<65536;k++){
   const p=k*4,mean=(src[p]+src[p+1]+src[p+2])/3
   for(let j=0;j<3;j++)out[p+j]=Math.max(22,Math.min(255,182+(levels[0][k]-135)*1.11+(src[p+j]-mean)*(index>=12?.17:.46)))
   out[p+3]=255
  }
  tex=new T.DataTexture(out,256,256,T.RGBAFormat)
  tex.flipY=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
  tex.userData.shared=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.anisotropy=Math.min(gl.capabilities.getMaxAnisotropy(),mobileView()?2:4);tex.needsUpdate=true;textureCache.set(index,tex)
 }
 m.map=tex;m.userData.bound=true;m.color.multiplyScalar(1.93)
 m.roughness=[.78,.66,.93,.93,.84,.83,.82,.65,.58,.94,.23,.21,.6,.82,.58,.95][index]
 if(m.isMeshStandardMaterial){
  m.metalness=index===10?.27:index===11?.16:0
  if(index!==10){m.bumpMap=tex;m.bumpScale=[.024,.014,.032,.018,.088,.095,.033,.012,.04,.013,0,.08,.004,.002,.003,.022][index]}
  if(index===10||index===11){m.emissive.set(index===10?0x192329:0x0d2831);m.emissiveIntensity=.45}
 }
 m.needsUpdate=true
 return m
}
function planarUV(geometry,kind,scale){
 const p=geometry.attributes.position,n=geometry.attributes.normal,uv=[]
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j),wall=kind===4||kind===5||kind===8
  if(wall)uv.push((x+z*.63)*scale,(y-z*.21)*scale)
  else uv.push((x+.08*y)*scale,z*scale*(kind===11?1.8:1))
 }
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
}
function surfaceKind(geo,c,x,y,z,w,h,d,lit){
 if(lit||!geo.attributes.uv)return -1
 const width=Math.max(Math.abs(w),Math.abs(d))
 if(geo.type==='CylinderGeometry')return w>.083&&h>.88?7:-1
 if(geo.type!=='BoxGeometry')return -1
 if(width>1.15&&h>.036&&h<.19&&width<12&&y<.18)return 0
 if(width>1.7&&h>2.8&&h>width*1.16&&h>6.6)return 10
 if(width>3&&h>1.9&&h<7&&c>0xbb946a)return 9
 if(width>2.4&&h>.28&&h<2.8&&c>0x787467)return 6
 if(width>.78&&h>.09&&c>0x543020&&c<0xb98557)return 7
 if(h>1&&width>.7)return 9
 return -1
}
// Draw foliage in one instanced batch per atlas tile, not one call per tuft.
function groupCrowns(world){
 const classes=new Map()
 for(let s of world.children)if(s.isSprite&&s.material.map?.isDataTexture){
  if(!classes.has(s.material))classes.set(s.material,[])
  classes.get(s.material).push(s)
 }
 const batches=[]
 for(const [m,items] of classes){
  if(items.length<3)continue
  const mat=new T.MeshBasicMaterial({map:m.map,transparent:m.transparent,alphaTest:m.alphaTest,depthWrite:m.depthWrite,blending:m.blending,side:T.DoubleSide})
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,items.length)
  for(const item of items)world.remove(item)
  world.add(mesh);batches.push({mesh,items});m.dispose()
 }
 world.userData.crownGroups=batches
}
const forestMatrix=new T.Matrix4(),forestView=new T.Matrix4(),forestFrustum=new T.Frustum(),forestSphere=new T.Sphere()
function prepareSurfaces(world,camera){
 if(!gl)return
 if(!world.userData.crownGroups)groupCrowns(world)
 if(surfaceTiles.length===16&&!world.userData.pbrReady){
  world.traverse(o=>{let m=o.material;if(m?.userData?.sample>=0)stampMaterial(m,m.userData.sample)})
  world.userData.pbrReady=true
 }
 if(world.userData.crownGroups.length){
  camera.updateMatrixWorld()
  forestFrustum.setFromProjectionMatrix(forestView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(let {items,mesh} of world.userData.crownGroups){
   let n=0
   for(let s of items){
    forestSphere.center.copy(s.position);forestSphere.radius=Math.max(s.scale.x,s.scale.y)*.74
    if(!forestFrustum.intersectsSphere(forestSphere))continue
    if(!budget.tier&&s.position.distanceToSquared(camera.position)>2600&&n%2===1&&s.id%2)continue
    mesh.setMatrixAt(n++,forestMatrix.compose(s.position,camera.quaternion,s.scale))
   }
   mesh.count=n;mesh.frustumCulled=false;mesh.instanceMatrix.needsUpdate=true
  }
 }
}
// Only fuse rigid trim attached to the same joint. Leave swappable fabrics
// and the articulated rig independent.
function mergeAccessories(node){
 const parts=node.children.filter(o=>o.isMesh&&o.material.userData.sample===-1&&!o.material.transparent)
 if(parts.length>1){
  const v=[],n=[],c=[],i=[]
  for(let o of parts){
   const g=o.geometry,p=g.attributes.position,nn=g.attributes.normal,offset=v.length/3,col=o.material.color
   o.updateMatrix()
   const a=new T.Vector3()
   for(let j=0;j<p.count;j++){
    a.fromBufferAttribute(p,j).applyMatrix4(o.matrix);v.push(a.x,a.y,a.z)
    a.fromBufferAttribute(nn,j).transformDirection(o.matrix);n.push(a.x,a.y,a.z)
    c.push(col.r,col.g,col.b)
   }
   for(let j=0;j<(g.index?.count||p.count);j++)i.push(offset+(g.index?g.index.getX(j):j))
   node.remove(o);g.dispose()
  }
  const geo=new T.BufferGeometry()
  for(let [key,arr] of [['position',v],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  geo.setIndex(i)
  const trim=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.67}))
  trim.receiveShadow=true;node.add(trim)
 }
 for(let q of node.children)if(q.isGroup)mergeAccessories(q)
}

function carveGate(x,y,z,w,d,h){
 const V=[],F=[]
 // Fascia and ridge caps; the eave corners curl up on each side.
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   let last
   for(let k=0;k<=6;k++){
    const u=k/6,X=x+s*w*(.195+.305*u),Y=y+h*(Math.pow(1-u,1.52)+Math.pow(u,4)*.168)+.072,Z=z+t*d*.5*u
    if(last){
     const [a,b,c]=last,dir=new T.Vector3(X-a,Y-b,Z-c)
     const bar=new T.CylinderGeometry(.091,.109,dir.length()+.028,8)
     bar.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
     bar.translate((a+X)/2,(b+Y)/2,(c+Z)/2)
     const off=V.length/3;V.push(...bar.attributes.position.array)
     for(let j of bar.index.array)F.push(j+off)
     bar.dispose()
    }
    last=[X,Y,Z]
   }
  }
 }
 function done(){
  const tint=new T.Color(0x526069),C=[]
  for(let j=0;j<V.length;j+=3)C.push(tint.r,tint.g,tint.b)
  facets(V,C,F)
 }
 done()
}

const $=s=>document.querySelector(s),ui=$('#ui'),sky=$('#sky'),pi=Math.PI,sin=Math.sin,cos=Math.cos,clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),v=(x,y,z)=>new T.Vector3(x,y,z)
let routes,stops,names,notes
function loadNames(){
routes=[L(0),L(1),L(2),L(3)]
stops=[
 [L(0),L(4),5,17],
 [L(5),L(6),5,18],
 [L(7),L(8),4,17],
 [L(9),L(10),2,10],
 [L(11),L(12),1.3,7],
 [L(13),L(14),2,11],
 [L(15),L(16),3,13],
 [L(17),L(18),2.6,11],
 [L(19),L(20),11,27],
 [L(21),L(22),2,15],
 [L(23),L(24),3,16],
 [L(25),L(26),3,16]]

names=[L(0),L(91),L(92),L(93),L(13)]
notes=[L(94),L(95),L(96),L(97),L(98)]

}
loadNames()
let cv=$('#world'),gl,soft,ctx
try{if(cv.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})) gl=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{}
soft=!gl
if(soft){if(!cv.getContext('2d')){let c=document.createElement('canvas');c.id='world';cv.replaceWith(c);cv=c}ctx=cv.getContext('2d')}
else{gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.shadowMap.autoUpdate=false}
let zoom=1,span=24,framing=0,offset=0;const distances=[24,29,26,22,20,25,28,24,29,25,26,28]
let sc,cam=new T.PerspectiveCamera(55,1,.12,250),mode='home',idx=0,route=0,seed=1,hero,limbs,star,hoop,motes,night,canvasBG,first=false,auto=false,got=false,px=0,pz=0,end=0,sway=0,look=0,head=0,step=0,walking=false,elapsed=0,timer=0,phase=0,graphics=[],pressed={},joy=[0,0],overlay=false,toastTimer,hudTime=0,pauseTime=0,dirty=true
const rnd=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rnd()*a.length)]
const colors=[['#5cbae4','#fff1d4','#fffcdb','#bdd7dc','#dce9de'],['#439ed9','#ffefc5','#fff5c5','#a3c6c8','#d4e3cd'],['#7169ac','#ffab7b','#ffeb9a','#b68591','#ffb58c'],['#081534','#543f80','#fce4aa','#343966','#524f85']]
const navy=0x24384b,red=0xb53b29,jade=0x21736a,cream=0xffe6b5,gold=0xffb736
const geom=new Map()
function geo(key,make){if(!geom.has(key))geom.set(key,make());return geom.get(key)}
const cube=geo('box',()=>new T.BoxGeometry()),orb=geo('orb',()=>new T.DodecahedronGeometry(1,0)),oct=geo('oct',()=>new T.IcosahedronGeometry(1,0))
let batch,base,mat,luminous
function group(parent=sc){let o=new T.Group();parent.add(o);return o}
function shape(g,c,x,y,z,w=1,h=1,d=1,ry=0,rz=0,rx=0,parent=null,lit=false){
 let o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix()
 if(!parent){let sample=surfaceKind(g,c,x,y,z,w,h,d,lit),key=g.uuid+lit+sample;if(!batch.has(key))batch.set(key,{g,lit,sample,arr:[]});batch.get(key).arr.push([o.matrix,c]);return}
 let m=new T.Mesh(g,new (lit?T.MeshBasicMaterial:T.MeshStandardMaterial)(lit?{color:c}:{color:c,flatShading:true}));m.applyMatrix4(o.matrix);parent.add(m);return m
}
function box(c,x,y,z,w,h,d,ry=0,rz=0,rx=0,p=null,l=false){return shape(cube,c,x,y,z,w,h,d,ry,rz,rx,p,l)}
function ball(c,x,y,z,w,h,d,p=null,l=false){return shape(soft?oct:orb,c,x,y,z,w,h,d,0,0,0,p,l)}
function cyl(c,x,y,z,r,h,k=1,n=10,p=null,l=false){shape(geo('c'+k+','+n,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z,r,h,r,0,0,0,p,l)}
function flush(){
 for(const {g,lit,sample=-1,arr} of batch.values()){
 let m=new T.InstancedMesh(g,lit?luminous:sample<0?mat:stampMaterial(new T.MeshStandardMaterial(),sample),arr.length)
 arr.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,new T.Color(c))})
 m.receiveShadow=!lit;m.castShadow=!lit;sc.add(m)}
 batch.clear()
}
const lerp3=(a,b,t)=>a+(b-a)*t
function facets(points,colors,indices,lit=false,pattern=0){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere()
 const material=lit?new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9,flatShading:pattern!==1})
 if(pattern){
  const k=pattern===1?3:pattern===2?1:pattern===3?4:pattern-10
  const scale=k===8?.52:k===1?.43:k===11?.16:k===4||k===5?.236:k===0?.36:.34
  planarUV(geo,k,scale);stampMaterial(material,k)
 }
 const o=new T.Mesh(geo,material);o.userData.surface=pattern;o.receiveShadow=true;o.castShadow=pattern===3;sc.add(o)
 return o
}

function grid3(nx,nz,sample,lit=false,pattern=0){
 const P=[],C=[],I=[],tint=new T.Color()
 for(let n=0;n<=nz;n++)for(let k=0;k<=nx;k++){
  const [x,y,z,col,f=1]=sample(k,n)
  P.push(x,y,z);tint.set(col).multiplyScalar(f);C.push(tint.r,tint.g,tint.b)
  const j=n*(nx+1)+k
  if(k&&n)I.push(j-nx-2,j-1,j,j-nx-2,j,j-nx-1)
 }
 return facets(P,C,I,lit,pattern)
}
function eaves(x,y,z,w,d,h){
 carveGate(x,y,z,w,d,h)
 const edge=[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]]
 for(let s=0;s<4;s++){
  let seg=Math.ceil((s%2?w:d)*2.4)
  grid3(seg,4,(j,k)=>{
   const t=j/seg,q=k/4,dx=lerp3(edge[s][0],edge[s+1][0],t),dz=lerp3(edge[s][1],edge[s+1][1],t)
   const tip=Math.pow(Math.abs(dx*dz),4)*h*.168
   return [x+dx*w*(.5-.305*q),y+tip*(1-q)+h*Math.pow(q,1.52),z+dz*d*.5*(1-q),j%2?0x35404a:0x475462]
  },false,18).castShadow=true
  for(let j=0;j<seg;j++){
   const t=j/seg,dx=lerp3(edge[s][0],edge[s+1][0],t),dz=lerp3(edge[s][1],edge[s+1][1],t)
   ball(0x6c7270,x+dx*w*.5,y+Math.pow(Math.abs(dx*dz),4)*h*.168,z+dz*d*.5,.115,.1,.112)
  }
 }
 box(0x696d6e,x,y+h,z,w*.44,.16,.26)
}

function roof(x,y,z,w,d,h,c=navy,band=jade){
 eaves(x,y,z,w,d,h)
 box(band,x,y-.19,z,w*.91,.37,d*.89)
 box(cream,x,y-.054,z,w*.98,.08,d*.96)
 const steps=Math.ceil(w*1.44)
 for(let s of [-1,1]){
  for(let k=0;k<=steps;k++){
   const t=2*k/steps-1,u=x+t*w*.475
   box(band,u,y-.17+.117*h*t**4,z+s*d*.463,.33,.16,.44)
   box(red,u,y-.327+.092*h*t**4,z+s*d*.437,.14,.15,.47)
  }
  box(c,x+s*w*.21,y+h+.11,z,.19,.41,.28,0,-s*.38)
  ball(gold,x+s*w*.21,y+h+.32,z,.082,.11,.086)
 }
}
function hall(x,y,z,w,d,h,bays,open=false,small=false){
 let wood=small?0x864e34:red
 box(wood,x,y+.12,z,w,.24,d)
 if(!open)box(small?0xf2d9ae:0x164f4d,x,y+h/2,z,w-.15,h,d-.39)
 for(let a=0;a<=bays;a++){
 let u=x-w/2+a*w/bays
 cyl(wood,u,y+h*.5,z+d*.49,small?.095:.166,h,.92,8)
 cyl(cream,u,y+.11,z+d*.49,.22,.2)
 if(a===bays||open)continue
 let b=w/bays
 box(small?0x624338:0x73392b,u+b/2,y+h*.48,z+d*.5-.16,b*.84,h*.78,.1)
 box(small?0xffe5ae:0x7ca898,u+b/2,y+h*.57,z+d*.5-.095,b*.73,h*.48,.06)
 for(let j=-1;j<=1;j++)box(wood,u+b*(.5+j*.18),y+h*.57,z+d*.5-.05,.048,h*.52,.05)
 for(let j=0;j<2;j++)box(wood,u+b*.5,y+h*(.5+j*.15),z+d*.5-.045,b*.73,.05,.05)
 }
 box(small?wood:jade,x,y+h-.18,z,w+.64,.42,d+.56)
 box(small?0xc88a51:gold,x,y+h-.31,z,w+.69,.067,d+.6)
}
function stoneWall(x,z,w,h,b=0){
 box(0xbbb5a5,x,b+h/2,z,w,h,1.65)
 for(let j=0;j<Math.floor(h/.55);j++)for(let a=-w/2+.63+(j%2)*.48;a<w/2-.38;a+=1.21)box(pick([0xcac5b4,0xccc2ac,0xdbd2bf,0xc1bfb4]),x+a,b+.26+j*.55,z+.83,1.18,.52,.08)
}
function gate(){
 for(let s of [-1,1]){stoneWall(s*20,0,22,2.7);roof(s*20,2.83,0,22,2,.37)}
 box(0xe0d5be,0,2.25,0,18,4.5,5)
 for(let x of [-8.19,-2.1,2.1,8.19])stoneWall(x,1.7,Math.abs(x)>5?1.6:1.36,4.3)
 for(let x of [-5.05,0,5.05]){
 let r=x?1.24:1.56
 for(let j=0;j<=14;j++){
 let a=j*pi/14
 box(0xddd4be,x+(r+.17)*cos(a),2.05+(r+.17)*sin(a),2.59,.34,.43,.27,0,a)
 let q=(j-7)/7*.98
 let h=2.05+Math.sqrt(1-q*q)*r
 box(0x202630,x+r*q,h/2,2.55,r*.16,h,.05)
 }}
 for(let j=-8;j<=8;j++)box(0xede3cc,j,4.67,2.3,.95,.56,.46)
 hall(0,4.77,0,13.7,4.1,2.44,7);roof(0,7.25,0,16.5,6,1.1)
 hall(0,8.02,0,11.1,3.3,2.18,5);roof(0,10.25,0,14.8,5.1,1.41)
 box(0x162439,0,9.53,2.03,2.8,.89,.13)
 // Stylized wooden plaque with gilded trim.
 for(let s of [-1,1]){box(gold,0,9.53+s*.404,2.112,2.78,.047,.03);box(gold,s*1.35,9.53,2.112,.05,.81,.03)}
 if(!soft){
 let label=document.createElement('canvas');label.width=512;label.height=128
 let q=label.getContext('2d');q.fillStyle='#ffda78';q.font='bold 112px serif';q.textAlign='center';q.fillText('門 化 光',256,104)
 let tx=new T.CanvasTexture(label);tx.colorSpace=T.SRGBColorSpace
 let sign=new T.Mesh(new T.PlaneGeometry(2.5,.69),new T.MeshBasicMaterial({map:tx,transparent:true}));sign.position.set(0,9.53,2.15);sc.add(sign)
 }else for(let j=-1;j<=1;j++)ball(gold,j*.62,9.53,2.112,.14,.14,.04)
}
function palace(i){
 if(!i)return gate()
 if(i===1){
 for(let a=0;a<3;a++)box(0xe4d9c5,0,.32+a*.6,0,20-a*1.45,.63,12-a)
 for(let j=0;j<10;j++)box(0xd9cab2,0,.09+j*.18,9-j*.42,4,.18,1)
 for(let s of [-1,1])for(let a=0;a<6;a++)cyl(0xf1e3cc,s*(2.66+a*1.1),2.25,4.9,.15,1.05)
 hall(0,1.8,0,14.5,7.3,3.8,7);roof(0,5.68,0,18,10,1.5);hall(0,6.6,0,11.9,5.6,2.7,5);roof(0,9.3,0,16,8.5,2)
 }else{
 box(0x5fb9bc,0,.055,0,48,.11,23)
 for(let a=0;a<65;a++)box(0xb0e5d6,rnd()*40-20,.13,rnd()*11,rnd()*2+.22,.015,.09)
 for(let x=-7;x<=7;x+=2)for(let z of [-3,0,3])cyl(0xe0d4c1,x,2,z,.23,4,1,8)
 hall(0,4,0,14,6,3,7,true);roof(0,7,0,18,9,2)
 for(let a=-7;a<=7;a+=.5)box(red,a,4.6,3.1,.08,1,.1)
 box(red,0,5,3.1,14.4,.1,.1)
 }}
function hanok(x,z,w=7){box(0xc6b6a2,x,.24,z,w+.4,.48,4.7);hall(x,.48,z,w,4,2.65,4,false,true);roof(x,3.19,z,w+1.4,5.7,1.07,0x283549,0x66412f)}
function buk(i){
 if(i===3){hanok(0,0,10);hanok(-8,2);hanok(8,2);for(let a of [-1,1]){box(0x74422a,a*2.05,1.8,4,.25,3.6,.25);ball(0xff4a24,a*1.62,2.7,4.5,.27,.45,.27)}roof(0,3.5,4,5.2,2.35,.71)}
 if(i===4){
 hanok(0,-6,12);for(let j=0;j<3;j++)for(let a=0;a<12;a++){let t=pi*(a+j*.5)/6;box(pick([0xb6aa97,0xd6c9ad]),sin(t)*1.6,j*.38+.19,cos(t)*1.6,.83,.37,.45,t)}
 cyl(0x1a6968,0,.82,0,1.38,.08);for(let s of [-1,1])box(0x774630,s*1.52,2,0,.21,3.6,.21);roof(0,3.45,0,4.45,3.1,.73);cyl(0x5d3523,0,2.35,0,.028,2.1);cyl(0xb87737,0,1.5,0,.31,.5,1.2)
 }
 if(i===5){for(let j=0;j<5;j++)for(let s of [-1,1])hanok(s*(5.7+.4*j),3-j*6,6.5);hanok(0,-23,9)}
}
function namsan(i){
 if(i===6){for(let a=-5;a<=5;a++){let x=a*4,z=-Math.abs(a)*1.7,h=4.3+a*.39;stoneWall(x,z,4,h);for(let j of [-1,1]){box(0xd8c4ac,x+j,h+.46,z+.2,1.86,1,.94);box(navy,x+j,h+1,z+.2,1.98,.15,1.06);box(0x54525c,x+j,h+.45,z+.69,.25,.35,.035)}}}
 if(i===7){cyl(0xe9d0b7,0,.29,0,4.5,.58,1,8);for(let j=0;j<8;j++){let a=j*pi/4;cyl(red,3.47*sin(a),2.45,3.47*cos(a),.19,3.78);box(jade,3.47*sin(a),4,3.47*cos(a),1,.61,.96,a)}
 cyl(jade,0,4.31,0,4.66,.43,1.08,8);cyl(navy,0,5.69,0,5.38,2.42,.13,8);cyl(gold,0,7,0,.16,1,0)}
 if(i===8){
 cyl(0xe9dac5,0,6.2,0,1.24,12.4,.57,20)
 for(let y of [10.6,11.2,11.8,12.25])cyl(0x4e4651,0,y,0,1.5,.18)
 cyl(0xe8cfbf,0,12.8,0,1.35,1,2,24)
 cyl(0x344660,0,14,0,2.72,1.55,1,28)
 for(let y of [13.32,13.9,14.66,15.23])cyl(0xffc269,0,y,0,2.79,.12,1,28,null,true)
 cyl(0xe1dfdc,0,15.19,0,2.85,.59,1,28)
 cyl(0xe0c9b7,0,16.11,0,1.35,1.37)
 for(let j=0;j<10;j++)cyl(j%2?red:cream,0,17+j*.87,0,.38-.03*j,.88,1,10)
 ball(0xff5036,0,25.55,0,.17,.18,.17,null,true)
 }}
function river(i){
 box(0x224d80,0,.03,-24,180,.06,66,0,0,0,null,true)
 for(let j=0;j<260;j++){let x=rnd()*110-55,z=8-rnd()*55
 box(pick([0x4081a3,0x33638d,0x9281bc,0x436baf]),x,.08,z,rnd()*2+.3,.01,.064,0,0,0,null,true)}
 if(i===9){
 ball(0x348062,0,.08,-3,13,1.5,6);for(let j=0;j<10;j++)tree(j*2.3-10,-4,1.15,.93)
 for(let j=-10;j<=10;j++){let x=j*.86,y=1.28+.72*cos(j*.23);box(0xd59971,x,y,3,.86,.25,2.4,0,-.19*sin(j*.23));box(0xffce77,x,y+.79,4,.88,.085,.085,0,-.19*sin(j*.23),0,null,true);box(red,x,y+.38,4,.08,.82,.08)}
 }else if(i===10){
 for(let a=-1;a<=1;a++){
 let x=a*9,z=-Math.abs(a)*4,c=[0x74efff,0xff8daa,0xd9a6ff][a+1],h=a===0?6:4
 cyl(0x244583,x,h*.5,z,3.5,h,1.35,20)
 for(let j=0;j<6;j++)cyl(c,x,j*h/6+.43,z,3.7+j*.21,.095,1,20,null,true)
 for(let j=0;j<24;j++){let b=j*pi/12;box(0xbacff9,x+4.15*sin(b),h*.52,z+4.15*cos(b),.07,h,.1,b,0,.21)}
 ball(0x608abb,x,h,z,4.9,1.1,4.9)
 for(let j=0;j<18;j++)box(c,x+rnd()*7-3,.095,3+rnd()*5,.38+rnd()*.84,.02,.07,0,0,0,null,true)
 }}else{
 box(0x767793,0,4.42,-4,86,.74,4);box(0xffdc96,0,4.76,-1.97,85,.135,.15,0,0,0,null,true)
 for(let a=-6;a<=6;a++)box(0x697793,a*7,2,-4,1,4,2)
 for(let j=-40;j<=40;j++){
 let c=[0xff6a93,0xffad63,0xffef78,0x5bf9d9,0x66ccff,0xb997ff,0xf28bff][Math.floor((j+40)/5)%7]
 let h=1.4+.88*sin(j*.3)
 for(let a=0;a<9;a++){let t=a/9;box(c,j*.68,4.35+4*h*t*(1-t)-4*t*t,-1.6+8*t,.12,.13,1.48,0,0,-Math.atan((4*h*(1-2*t)-8*t)/8),null,true)}
 box(c,j*.68,.105,5+rnd()*3,.22+rnd()*.62,.02,.1,0,0,0,null,true)
 }}}
function tree(x,z,y=0,s=1){
 let palette=[[0xffaaba,0xffc0bf,0xffdde0,0xf486a6],[0x6fab42,0x53995a,0xa9cc4a,0x438659],[0xff8a21,0xe15522,0xffbc39,0xb54829],[0x335e61,0x37675f,0x364562,0x287671]][route]
 box(0x684237,x,y+1.9*s,z,.36*s,3.8*s,.36*s,0,.05)
 for(let a of [-1,1])box(0x704436,x+a*.63*s,y+3*s,z,.23*s,2*s,.23*s,0,-a*.73)
 for(let j=0;j<5;j++){
  const a=j*2.4+x,r=1.82*Math.sqrt(j/5),w=s*(3.92-r*.29)
  canopy(x+r*s*cos(a),y+s*(5.12-r*.71+rnd()*.57),z+r*s*sin(a),w,w*.92,[2,4,1,3][route],j%3)
 }
}

function lamp(x,z){
 if(route>=2)canopy(x,3.45,z,2.47,2.46,5)
 cyl(navy,x,1.65,z,.095,3.3,.69,6);cyl(navy,x,.24,z,.2,.48,.81,6)
 box(0xffe9a2,x,3.45,z,.46,.73,.46,0,0,0,null,true)
 for(let j of [-1,1])box(navy,x+j*.245,3.45,z+.23,.04,.76,.04)
 cyl(navy,x,3.95,z,.57,.32,.18,4)
}
function setting(){
 const c=colors[route]

 for(let layer=0;layer<3;layer++){
  const hue=night?[0x101a3b,0x20264a,0x383963]:route===2?[0x665858,0x806e77,0x997d7f]:[0x477564,0x699188,0x93aaa5]
  grid3(96,7,(i,k)=>{
   const a=i*2*pi/96,r=71+layer*27+k*4,t=a+layer*1.77
   const h=6+layer*5.6+8*sin(3*t)**2+3.2*sin(10*t)+1.4*cos(23*t)
   return [sin(a)*r,(1-Math.abs(k-5)*.2)*h-1,22-cos(a)*r,hue[layer],.83+.17*cos(a*22+k)]
  },true)
 }
 if(route===2)for(let side of [-1,1]){
  grid3(14,44,(k,n)=>{
   let z=n*1.45-3,x=5.1+k*1.34
   return [side*x,-.33+k*.39*(1+.39*sin(z*.24+k*.34))+.12*cos(n*.81+k),z,k<4?0x7b833c:0x586f41,.8+.18*cos(n*.45+k)]
  },false,1)
 }

 if(route>=2)for(let j=0;j<60;j++){
 let x=j*2.2-65,h=3+rnd()**2*19,z=-31-rnd()*14-(night?14:0)
 box(pick(night?[0x1a2a57,0x233572,0x263a6d]:[0x85708b,0x9b8296,0x626586]),x,h*.5,z,2+rnd()*2.4,h,3)
 for(let a=0;a<(soft?3:11);a++){box(pick([0xffcb78,0xffe0b8,0xe4f7ff]),x+rnd()*1.6-.8,h*rnd(),z+1.54,.66,.26,.03,0,0,0,null,true)}}
 if(!night)for(let j=0;j<16;j++){let x=rnd()*152-76,y=rnd()*14+14,z=-35-rnd()*28
 for(let a=0;a<3;a++)ball(route===2?0xffb994:0xfff7e8,x+a*2,y+.69*sin(a*2),z,3+rnd()*4,.9+rnd(),2,null,true)}
 for(let j=0;j<(night?130:0);j++)ball(0xffddba,rnd()*155-77,9+rnd()*50,-67,.075,.075,.075,null,true)
 ball(route===2?0xffe677:0xfff3c3,23,route===2?19:27,-50,4.6,4.6,4.6,null,true)
 for(let zz=-61;zz<65;zz+=6)box([0xd3bc97,0xbda883,0x9c8467,0x253555][route],0,-.28,zz,180,.52,6.01)
 let start=night?9:idx===2?12:idx===1?10:idx===5?5:3
 for(let j=start;j<68;j+=2){
 for(let s of [-1,0,1])box(pick(night?[0x46547b,0x516087,0x4d5a79]:route===2?[0xc79a7b,0xc49171,0xd6a88e]:[0xe9d9bd,0xe5d2b9,0xeedfc9,0xe1cdb2]),s*3,-.036,j+1,2.988,.105,1.98)
 for(let s of [-1,1]){
 box(0x94836c,s*4.65,.052,j+1,.29,.19,1.97)
 box(night?0x2d675d:route===2?0xb4a048:0x95b852,s*9,.02,j+1,8.4,.06,2.02)
 if(j%6===start%6){for(let k=0;k<3;k++)ball(pick(night?[0x286066,0x338079]:[0x68993c,0x82ac47,0x99be56]),s*(5.5+rnd()),.34,j+k,1,.61,1.47)}
 }}
 for(let s of [-1,1]){
 for(let j=0;j<8;j++){
 let z=start+4+j*7
 if(route===1){hanok(s*12,z,7);stoneWall(s*7.8,z-2,5.5,1.25)}
 if(j%2===0)lamp(s*4.93,z+1)
 if(!night&&route!==1){
 if(route===0&&j%2===0){for(let k=-3;k<=3;k++){box(0xf7ead6,s*10.8,1.14,z+2*k,1.24,2.28,2);box(navy,s*10.8,2.38,z+2*k,1.72,.24,2);box(0x74818a,s*10.8,2.56,z+2*k,.45,.22,2)}}
 if(route===2)for(let t=0;t<3;t++)ball(pick([0xc88236,0xb84926,0xdca739]),s*(12+rnd()*4),.6,z+t*2,4,1+rnd()*2,3.5)
 }
 if(night){box(0x354570,s*6.87,.61,z,.12,1.2,.12);box(0x9e9ede,s*6.87,1.23,z,.07,.07,7,0,0,0,null,true)}
 if(j%2===1||route!==1)tree(s*(7+rnd()*1.6),z,0,1.07+rnd()*.47)
 if(j%2===1){for(let t=0;t<4;t++)box(0xb66a38,s*(5.18+.165*t),.57,z,.15,.12,2.7)
 for(let t of [-1,1])box(navy,s*5.46,.29,z+t*1.05,.45,.54,.12)}
 }
 if(!night)for(let j=0;j<6;j++)tree(s*(10+j*3),-7+rnd()*7,0,1.4+rnd())
 }
 for(let j=0;j<(soft?35:140);j++)ball(pick(route===0?[0xffa0a5,0xfdc2aa]:[0xffda74,0xe79047]),(rnd()-.5)*9,.03,start+rnd()*49,.052,.012,.09)
}
let beacon
// Articulated walker, in metres. Local forward is -Z; joints are relative to the pelvis.
function expeditionWalker(scene,swatch){
 const root=new T.Group(),body=new T.Group(),chest=new T.Group(),headNode=new T.Group()
 scene.add(root);root.add(body);body.add(chest);chest.add(headNode)
 headNode.position.set(0,.624,-.036)
 const fabric=new Map(),parts=[],rig=[]
 const surface=color=>{
  if(!fabric.has(color)){
   const kind=color===coat?12:[trousers,pack,hat].includes(color)?13:color===leather?14:-1
   fabric.set(color,stampMaterial(new T.MeshStandardMaterial({color,roughness:color===skin?.57:.8}),kind))
  }
  return fabric.get(color)
 }
 function piece(parent,shape,color,x,y,z){
  const obj=new T.Mesh(shape,surface(color))
  obj.position.set(x,y,z);obj.receiveShadow=true;parent.add(obj);return obj
 }
 function joint(parent,x,y,z){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 // Rings allow tapered sleeves, a sculpted torso, shoes and cloth seams.
 function form(parent,col,x,y,z,profile,n=gl?16:9){
  const sewn=[coat,pack,trousers,leather,hat].includes(col)
  const cloth=sewn&&col!==leather
  if(cloth&&gl)n=Math.max(n,21)
  if(cloth&&profile.length>=5){
   const rings=[]
   profile.forEach((r,i)=>{
    if(i&&r[0]-profile[i-1][0]>.074){
     const p=profile[i-1]
     for(let k=1;k<=3;k++){
      const t=k/4
      rings.push([0,1,2,3].map(j=>((p[j]||0)*(1-t)+(r[j]||0)*t)))
     }
    }
    rings.push(r)
   })
   profile=rings
  }
  let points=[],idx=[],uv=[]
  const stride=n+1,low=profile[0][0],span=Math.max(.01,profile.at(-1)[0]-low)
  profile.forEach(([h,w,d,b=0],j)=>{
   for(let k=0;k<=n;k++){
    const a=k*2*Math.PI/n
    const wrinkle=cloth?1+.03*Math.sin(a*5+h*14)+.028*Math.cos(a*3-h*57)+.017*Math.sin(19*a+h*9):1
    const brim=col===hat&&w>.16?.012*Math.cos(a*2)+.004*Math.cos(a*5):0
    points.push(w*Math.sin(a)*wrinkle,h+brim,d*Math.cos(a)*wrinkle+b)
    uv.push(k/n*2,(h-low)/span)
    if(j&&k<n){const p=(j-1)*stride+k,q=p+1
     idx.push(p,q,p+stride,q,q+stride,p+stride)}
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let i=0;i<profile.length;i++){
   const k=i*stride,m=k+n,dir=new T.Vector3().fromBufferAttribute(normals,k).add(new T.Vector3().fromBufferAttribute(normals,m)).normalize()
   normals.setXYZ(k,dir.x,dir.y,dir.z);normals.setXYZ(m,dir.x,dir.y,dir.z)
  }
  return piece(parent,geo,col,x,y,z)
 }
 const oval=(par,c,x,y,z,w,h,d)=>form(par,c,x,y,z,[[-h,0,0],[-.65*h,.8*w,.8*d],[0,w,d],[.7*h,.76*w,.76*d],[h,0,0]])
 const bar=(par,c,x,y,z,w,h,d)=>piece(par,new T.BoxGeometry(w,h,d),c,x,y,z)
 const zip=0x362f29,sole=0x292832,leather=0x854832,skin=0xcf8c61,trousers=0x28313a,hat=0xd5a45a,coat=0xbc4b2d,pack=0x354e51,webbing=0x232b2b
 // Separate named fabric slots for the Seoul wardrobe.
 const tint=(m,k)=>{parts.push([m.material,k]);return m}
 form(body,trousers,0,0,0,[[-.068,.166,.091],[.044,.179,.136],[.132,.145,.1]])
 tint(form(chest,coat,0,0,0,[[-.012,.164,.105],[.01,.201,.149],[.052,.206,.153],[.084,.192,.137],[.104,.196,.147],[.19,.163,.13],[.31,.18,.147],[.412,.202,.146],[.465,.226,.113],[.5,.199,.096],[.548,.081,.08],[.56,0,0]]),0)
 form(chest,zip,0,.006,0,[[0,.204,.151],[.018,.206,.154]])
 bar(chest,zip,0,.286,-.143,.012,.48,.01)
 oval(chest,skin,0,.55,-.03,.067,.115,.065)
 tint(form(chest,coat,0,.452,.032,[[0,.163,.112],[.044,.178,.162],[.107,.15,.158],[.14,.096,.108]]),0)
 // Head, ears, hair, shaded visor and trail hat.
 form(headNode,skin,0,0,0,[[-.1,.018,.027,-.06],[-.083,.043,.057,-.041],[-.057,.068,.081,-.019],[-.015,.079,.099,-.005],[.011,.084,.105],[.03,.086,.099],[.051,.09,.106],[.081,.092,.101],[.14,.069,.076],[.16,0,0]],gl?20:10)
 oval(headNode,0x30251f,0,.06,.039,.097,.119,.085)
 form(headNode,skin,0,0,-.099,[[-.023,.012,.008,0],[-.013,.017,.021,-.003],[.004,.011,.017],[.036,.009,.005]])
 form(headNode,0x33271d,0,.058,.012,[[0,.093,.087,.024],[.025,.098,.11],[.077,.09,.093],[.102,.064,.078]])
 bar(headNode,0x764036,0,-.034,-.099,.038,.005,.005)
 tint(form(headNode,hat,0,.09,0,[[-.001,.097,.096],[-.008,.185,.202,-.014],[.006,.186,.202,-.014],[.028,.113,.126],[.091,.105,.116],[.115,.089,.094],[.122,0,0]],gl?28:14),1)
 form(headNode,leather,0,.09,0,[[.022,.119,.132],[.048,.114,.126]])
 // Pack with a storm flap, top loop, roll, lash straps and side flask.
 tint(form(chest,pack,0,.074,.164,[[0,0,0],[.018,.136,.092],[.054,.157,.106],[.35,.157,.116],[.415,.144,.11],[.449,0,0]],12),2)
 tint(form(chest,pack,0,.343,.179,[[0,.154,.118],[.035,.168,.123],[.121,.156,.112],[.151,.086,.066],[.156,0,0]]),2)
 bar(chest,webbing,0,.502,.177,.112,.024,.025)
 bar(chest,leather,0,.404,.301,.061,.049,.012)
 bar(chest,0xf7ca7b,0,.402,.309,.026,.012,.005)
 oval(chest,0x526465,0,.178,.252,.132,.083,.041)
 for(const s of [-1,1]){
  oval(headNode,skin,s*.087,.013,.004,.018,.034,.019)
  oval(headNode,0xf4dfc9,s*.033,.023,-.094,.015,.005,.005)
  oval(headNode,0x36241c,s*.033,.023,-.098,.006,.0052,.003)
  bar(headNode,0x432f24,s*.034,.038,-.096,.033,.005,.005).rotation.z=-s*.11
  oval(headNode,0x31261e,s*.082,.035,.003,.012,.046,.04)
  bar(chest,webbing,s*.18,.29,.073,.018,.036,.237).rotation.x=.17
  bar(chest,0xb1aa93,s*.186,.28,.153,.018,.049,.046)
  bar(chest,webbing,s*.193,.28,.153,.014,.026,.027)
  bar(chest,0x8a9180,s*.111,.426,.288,.074,.014,.023).rotation.y=s*.5
  bar(chest,webbing,s*.145,.36,-.095,.043,.318,.03).rotation.z=s*.11
  bar(chest,webbing,s*.093,.257,.291,.025,.207,.012)
  bar(chest,0xc0a176,s*.093,.292,.301,.035,.04,.012)
  bar(chest,webbing,s*.093,.293,.308,.017,.015,.007)
  if(s===1){
   form(chest,0x92acb2,.162,.124,.166,[[0,.042,.042],[.174,.043,.043],[.19,.029,.029]])
   form(chest,zip,.162,.314,.166,[[0,.031,.031],[.031,.031,.031],[.032,0,0]])
  }
  const thigh=joint(body,s*.097,0,0),shin=joint(thigh,0,-.429,0),boot=joint(shin,0,-.409,0)
  form(thigh,trousers,0,0,0,[[-.455,.064,.069],[-.398,.072,.078],[-.35,.084,.087],[-.19,.09,.105],[-.053,.097,.119],[.04,.078,.092]])
  oval(shin,0x303a41,0,0,-.017,.069,.07,.07)
  form(shin,trousers,0,0,0,[[-.404,.06,.069],[-.35,.061,.072],[-.324,.056,.063],[-.164,.074,.09,.018],[-.079,.066,.075],[-.01,.069,.074]])
  form(boot,leather,0,0,0,[[-.068,.071,.145,-.061],[-.025,.071,.147,-.065],[-.003,.062,.111,-.03],[.049,.058,.073],[.085,.064,.08],[.091,.043,.05]])
  form(boot,sole,0,0,0,[[-.101,0,0,-.058],[-.1,.073,.143,-.06],[-.065,.076,.151,-.06],[-.056,.066,.124,-.06]])
  bar(boot,0xc5ae88,0,-.057,.085,.086,.014,.012)
  const arm=joint(chest,s*.215,.441,0),fore=joint(arm,0,-.293,0)
  arm.rotation.z=s*.107
  tint(form(arm,coat,0,0,0,[[-.314,.063,.067],[-.27,.074,.079],[-.25,.069,.079],[-.105,.081,.09],[0,.082,.089],[.048,.051,.062],[.062,0,0]]),0)
  tint(form(fore,coat,0,0,0,[[-.257,.045,.049],[-.234,.054,.057],[-.21,.052,.059],[-.117,.07,.078],[0,.066,.074],[.037,.04,.055]]),0)
  form(fore,webbing,0,-.256,0,[[-.019,.046,.048],[.01,.047,.049]])
  oval(fore,skin,0,-.304,0,.027,.049,.043)
  for(let f=0;f<4;f++){
   const tip=-.362+Math.abs(f-1.15)*.006
   oval(fore,skin,-s*.008,tip,(f-1.5)*.018,.013,.038,.011)
  }
  for(let k=0;k<4;k++){
   bar(boot,0xcab599,0,.039-k*.015,-.091-k*.022,.11,.011,.014).rotation.z=(k%2?1:-1)*.16
   bar(boot,sole,0,-.098,-.162+k*.062,.145,.016,.034)
  }
  form(shin,0x243038,0,-.34,.001,[[0,.063,.073],[.014,.065,.074],[.023,.062,.073]])
  form(arm,0x344147,0,-.168,0,[[0,.084,.093],[.017,.083,.092]])
  oval(fore,skin,-s*.022,-.311,-.036,.015,.042,.015)
  rig.push({s,thigh,shin,boot,arm,fore})
 }
 // Compression straps, rolled weather cover and stitched patch.
 for(let side of [-1,1]){
  bar(chest,webbing,side*.11,.125,.294,.014,.15,.014)
  bar(chest,0xb8a77d,side*.11,.126,.304,.026,.032,.009)
  bar(chest,webbing,side*.11,.126,.311,.014,.018,.008)
 }
 const roll=piece(chest,new T.CylinderGeometry(.049,.049,.341,12),0x79755b,0,.019,.209)
 roll.rotation.z=Math.PI/2
 for(let i of [-1,1])piece(chest,new T.CylinderGeometry(.052,.052,.03,12),webbing,.099*i,.019,.209).rotation.z=Math.PI/2
 bar(chest,0xefe0ae,0,.263,.31,.075,.041,.006)
 bar(chest,0x374a44,-.009,.261,.316,.033,.021,.005).rotation.z=.55
 bar(chest,0x374a44,.008,.261,.316,.033,.021,.005).rotation.z=-.55
 // Topographic seams follow the curve of the backpack.
 for(let side of [-1,1]){
  for(let j=0;j<3;j++)bar(chest,0x2b312d,side*.154,.165+j*.058,.21,.018,.016,.147).rotation.z=side*.11
  bar(chest,0x313c3a,side*.096,.09,.28,.018,.12,.018)
 }
 const castFootprint=travellingShadow(root,body,chest,headNode,rig)
 root.userData.colorize=colors=>parts.forEach(([m,k])=>m.color.set(colors[k]).multiplyScalar(m.userData.bound?1.93:1))
 root.userData.stride=(phase,motion,slope=0)=>{
  const sn=Math.sin(phase),cs=Math.cos(phase)
  // Two-link leg IK keeps each heel planted throughout stance.
  body.position.set(.023*sn*motion,.928-.034*sn*sn*motion,0)
  body.rotation.y=.093*sn*motion;chest.rotation.y=-.17*sn*motion
  chest.rotation.z=-.036*cs*motion;chest.rotation.x=-.04-.047*motion
  headNode.rotation.y=.083*sn*motion;headNode.rotation.x=.042
  for(const {s,thigh,shin,boot,arm,fore} of rig){
   const stride=sn*s*motion,sw=Math.max(0,cs*s)*motion
   const reach=.322*stride,high=body.position.y-.1-sw*sw*.138-reach*slope
   const bend=Math.acos(Math.max(-1,Math.min(1,(high*high+reach*reach-.429**2-.409**2)/(2*.429*.409))))
   thigh.rotation.x=Math.atan2(reach,high)+Math.atan2(.409*Math.sin(bend),.429+.409*Math.cos(bend))
   shin.rotation.x=-bend;boot.rotation.x=-thigh.rotation.x+bend+slope-.34*sw
   arm.rotation.x=-.38*stride-.14;fore.rotation.x=.27+motion*.17-.13*stride
  }
  if(root.visible)castFootprint(slope)
 }
 if(gl)mergeAccessories(root);root.userData.stride(0,0)
 if(swatch)root.userData.colorize(swatch)
 return root
}

function person(){hero=expeditionWalker(sc,swatches[suit]);limbs=[];outfit(hero)}

function makeScene(i){
 if(sc&&i===idx){dirty=true;return}
 if(sc){sc.traverse(m=>{if(m.isDirectionalLight)m.shadow.dispose();if(m.isInstancedMesh)m.dispose();if(m.material?.map&&!m.material.map.userData.shared)m.material.map.dispose();if(m.material&&m.material!==mat&&m.material!==luminous)m.material.dispose();if(m.geometry&&![...geom.values()].includes(m.geometry))m.geometry.dispose()});mat.dispose();luminous.dispose()}
 idx=i;span=distances[i];route=i>=12?(i===12?0:3):Math.floor(i/3);night=route===3;seed=732+i*286;end=i>=12?0:stops[i][3];sc=new T.Scene();batch=new Map();mat=new T.MeshStandardMaterial({flatShading:true,roughness:.91});luminous=new T.MeshBasicMaterial()
 let c=colors[route];sky.style.background='linear-gradient('+c[0]+','+c[1]+' 62%)';sc.fog=new T.FogExp2(c[3],.011)
 sc.add(new T.HemisphereLight(night?0x999dff:0xfff8eb,night?0x7276ac:0xffd6cb,night?1.35:1.84))
 const sun=new T.DirectionalLight(night?0xadc9ff:route===2?0xffce8a:0xfff1d6,night?1.7:2.18);sun.position.set(-26,37,29);sun.target.position.z=10;sc.add(sun,sun.target);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-29,right:29,top:30,bottom:-30,far:105});sun.shadow.normalBias=.036;sun.shadow.bias=-.0002;sun.shadow.mapSize.setScalar(innerWidth<=760?1024:1536)
 if(gl)gl.shadowMap.needsUpdate=true
 if(i>=12){
 craft=null;sky.style.background=i===12?'linear-gradient(#51a8df,#ffebc2)':i===13?'linear-gradient(#101535,#bc4867)':'linear-gradient(#111d46,#724d87 28%,#ffa56a 53%,#463753 66%)'
 sc.fog=new T.FogExp2(i===12?0xf6ddb6:0x313765,i===14?.006:.012)
 ;[throneHall,districtLights,nightBoat][i-12]();flush();person()
 beacon=group()
 const ring=new T.Mesh(new T.TorusGeometry(.84,.078,5,28),new T.MeshBasicMaterial({color:0xffd230}));ring.rotation.x=-pi/2;beacon.add(ring)
 for(let k=0;k<4;k++)ball(0xfff066,cos(k*pi/2)*.84,.12,sin(k*pi/2)*.84,.11,.15,.11,beacon,true)
 dirty=true;return
 }
 setting();[palace,buk,namsan,river][route](i);flush();person()
 star=group();ball(0x00a997,0,0,0,.415,.415,.415,star,true)
 let ring=new T.Mesh(new T.TorusGeometry(.48,.055,7,24),new T.MeshBasicMaterial({color:0xfff2a3}));star.add(ring)
 for(let j=0;j<4;j++)box(0xfffbe1,0,0,.415,.11,.52,.05,0,j*pi/4,0,star,true)
 star.position.set(i%2?-2.36:2.36,1,end+12)
 hoop=group();let zone=new T.Mesh(new T.RingGeometry(1.47,1.68,32),new T.MeshBasicMaterial({color:0xffc125,side:T.DoubleSide}));zone.rotation.x=-pi/2;hoop.add(zone);hoop.position.set(0,.065,end)
 for(let a=0;a<12;a++)ball(0xffec96,1.56*cos(a*pi/6),.08,1.56*sin(a*pi/6),.08,.12,.08,hoop,true)
 let pts=[];for(let j=0;j<240;j++)pts.push(rnd()*28-14,rnd()*14,rnd()*55);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));motes=new T.Points(g,new T.PointsMaterial({color:[0xffe0ee,0xffef9b,0xffba29,0xffe8ad][route],size:.084}));sc.add(motes)
 dirty=true
}
function resize(){let w=innerWidth,h=innerHeight;cam.aspect=w/h
 if(gl){gl.setPixelRatio(resolutionRatio(true,w,h));gl.setSize(w,h,false)}else{let ratio=resolutionRatio(false,w,h);cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio)}
 dirty=true
}
window.addEventListener('resize',resize);resize()
function camera(){
 let f=cam.aspect,home=mode==='home',photo=mode==='shot'||mode==='result'
 cam.zoom=freeLens?glassZoom:1;hero.visible=!home&&!photo&&!first;star.visible=!freeLens&&!got&&!home&&!photo;hoop.visible=!freeLens&&!home&&!photo;hero.position.set(px,.018,pz);hero.rotation.y=sway
 hero.userData.stride(step,walking?1:0)
 star.position.y=1.17+sin(elapsed*3)*.17;star.rotation.y=sin(elapsed*2)*.49;hoop.rotation.y=elapsed*.4;motes.position.set(sin(elapsed*.5),-(elapsed*.71%6),0)
 let ht=stops[idx][2]
 if(home){
 let portrait=f<1,dist=[24,16,42,24][route]*(portrait?Math.max(1,(route===2?.82:1.04)/f):1)
 cam.fov=portrait?53:48;cam.position.set((portrait?1.7:2.9)+.43*sin(elapsed*.22),[3.35,2.29,2.5,3.85][route],dist)
 cam.lookAt(portrait?0:-dist*.193*Math.min(1.85,f),portrait?ht+.55:ht+.2,0)
 }else if(photo){
 cam.fov=53;let width=[17,18,17,11,7,13,14,10,10,18,22,26][idx]
 let z=Math.max(end+3,ht*3.66,width/(f*.83),idx===8?34/Math.min(1,1.17*f):0)
 cam.fov=53/zoom;cam.position.set(px*.68+offset,idx===8?3:2.1,z);cam.lookAt(0,(idx===8?12.4:ht*.98)+framing,0)
 }else{
 cam.fov=first?66:59;let d=first?0:5.25
 cam.position.set(px+sin(look)*d,first?1.62+(walking?.022*sin(step*2):0):2.53,pz+cos(look)*d)
 cam.rotation.set((first?.025:-.143)+head,look,0,'YXZ')
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
// Software path for devices without WebGL2. Reject off-screen instances,
// interpolate inverse depth and clip triangles crossing the near plane.
let frame,depth,pixels
function raster(a,b,c,color,w,h,texture){
 const ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1]
 const dy1=by-cy,dy2=cy-ay,dx1=cx-bx,dx2=ax-cx,area=dy1*dx2+dx1*(ay-cy)
 if(Math.abs(area)<.07)return
 const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
 const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
 if(x0>x1||y0>y1)return
 let du=dy1/area,dv=dy2/area,C=1/c[2],A=1/a[2]-C,B=1/b[2]-C
 let buf,mask,sz,uc,ua,ub,vc,va,vb
 if(texture){
  const level=Math.min(4,Math.max(0,Math.floor(Math.log2(Math.max(1,(a[2]+b[2]+c[2])*.133)))+(budget.tier===0?1:0)))
  buf=texture.levels[level];sz=256>>level;mask=sz-1
  uc=c[3]*sz*C;ua=a[3]*sz/a[2]-uc;ub=b[3]*sz/b[2]-uc
  vc=-c[4]*sz*C;va=-a[4]*sz/a[2]-vc;vb=-b[4]*sz/b[2]-vc
 }
 const red=color&255,green=(color>>8)&255,blue=(color>>16)&255
 for(let y=y0;y<=y1;y++){
  let u=du*(x0-cx)+dx1/area*(y-cy),q=dv*(x0-cx)+dx2/area*(y-cy),k=y*w+x0
  for(let x=x0;x<=x1;x++,k++,u+=du,q+=dv){
   if(u<-.000001||q<-.000001||u+q>1.000001)continue
   let d=u*A+q*B+C
   if(d<=depth[k])continue
   depth[k]=d
   if(!texture){
    if(color===-2){
     const base=pixels[k]
     if(base)pixels[k]=0xff000000|((base&255)*.69+5)|((((base>>8)&255)*.7+6)<<8)|((((base>>16)&255)*.73+8)<<16)
    }else pixels[k]=color
    continue
   }
   const u0=((u*ua+q*ub+uc)/d+8388608)&mask,v0=((u*va+q*vb+vc)/d+8388608)&mask
   const f=(buf[v0*sz+u0]*3+118)>>2
   pixels[k]=0xff000000|Math.min(255,red*f>>7)|(Math.min(255,green*f>>7)<<8)|(Math.min(255,blue*f>>7)<<16)
  }
 }
}
function painter(){
 const w=cv.width,h=cv.height,pv=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),world=new T.Matrix4(),m=new T.Matrix4(),col=new T.Color(),pt=new T.Vector4(),normal=v(0,0,0),sun=v(-.6,.76,-.23),fog=sc.fog.color
 if(!frame||frame.width!==w||frame.height!==h){frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(w*h)}
 pixels.fill(0);depth.fill(0);sc.updateMatrixWorld()
 const frustum=new T.Frustum().setFromProjectionMatrix(pv),bound=new T.Sphere(),tint=new T.Color()
 const clip=(p,q)=>{
  const s=(.09-p[2])/(q[2]-p[2])
  return [(p[0]*p[2]*(1-s)+q[0]*q[2]*s)/.09,(p[1]*p[2]*(1-s)+q[1]*q[2]*s)/.09,.09,p[3]+s*(q[3]-p[3]),p[4]+s*(q[4]-p[4])]
 }
 sc.traverseVisible(obj=>{
 if(!obj.isMesh)return
 const g=obj.geometry,arr=g.attributes.position,n=g.attributes.normal,rgb=g.attributes.color,indices=g.index?.array,len=indices?.length||arr.count
 if(!g.boundingSphere)g.computeBoundingSphere()
 const pts=g.userData.points??=Array.from({length:arr.count},()=>[0,0,0,0,0])
 const uv=g.attributes.uv,tx=uv&&surfaceTiles[obj.material.userData.sample]
 const range=budget.tier===0?38:68
 for(let k=0;k<(obj.isInstancedMesh?obj.count:1);k++){
 if(obj.isInstancedMesh){obj.getMatrixAt(k,world);obj.getColorAt(k,col)}else{world.copy(obj.matrixWorld);col.copy(obj.material.color)}
 if(!frustum.intersectsSphere(bound.copy(g.boundingSphere).applyMatrix4(world)))continue
 const delta=bound.center.distanceToSquared(cam.position)
 if(!budget.tier&&obj.isInstancedMesh&&delta>1600&&bound.radius<.71)continue
 if(obj.isInstancedMesh&&bound.radius*bound.radius*h*h<delta*(budget.tier===0?10:1.55))continue
 const activeTexture=tx&&(delta<range*range||bound.radius>6)?tx:null
 const M=world.elements
 const sx=obj.isInstancedMesh&&activeTexture?Math.max(1,Math.round(Math.max(Math.abs(M[0]),Math.abs(M[8]))*.4)):1
 const sy=obj.isInstancedMesh&&activeTexture?Math.max(1,Math.round(Math.abs(M[5])*.4)):1
 m.multiplyMatrices(pv,world)
 for(let j=0;j<arr.count;j++){
  pt.set(arr.getX(j),arr.getY(j),arr.getZ(j),1).applyMatrix4(m)
  const t=pts[j],d=pt.w||.0001
  t[0]=w*(.5+.5*pt.x/d);t[1]=h*(.5-.5*pt.y/d);t[2]=d;if(activeTexture){t[3]=uv.getX(j)*sx;t[4]=uv.getY(j)*sy}
 }
 for(let j=0;j<len;j+=3){
 const id=indices?indices[j]:j,a=pts[id],b=pts[indices?indices[j+1]:j+1],c=pts[indices?indices[j+2]:j+2]
 if(Math.max(a[2],b[2],c[2])<.09)continue
 const cut=Math.min(a[2],b[2],c[2])<.09
 if(!cut&&(Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>w||Math.max(a[1],b[1],c[1])<0||Math.min(a[1],b[1],c[1])>h))continue
 if(!cut&&(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])>=0&&obj.material.side!==T.DoubleSide)continue
 const z=(a[2]+b[2]+c[2])/3
 const dot=normal.fromBufferAttribute(n,id).transformDirection(world).dot(sun)
 const light=obj.material.isMeshBasicMaterial?1:(.48+.73*Math.max(0,obj.material.side===T.DoubleSide?Math.abs(dot):dot))*(night?.54:1)
 if(rgb)tint.fromBufferAttribute(rgb,id);else tint.copy(col)
 if(!obj.material.isMeshBasicMaterial){tint.r*=1.04;tint.b*=.97}
 const hex=tint.multiplyScalar(light).lerp(fog,Math.min(.83,z*z*.000056)).getHex()
 const color=obj.material.userData.shadowRig?-2:0xff000000|((hex&255)<<16)|(hex&65280)|(hex>>16)
 if(!cut)raster(a,b,c,color,w,h,activeTexture)
 else{
  const poly=[]
  for(const [p,q] of [[a,b],[b,c],[c,a]]){
   if(p[2]>=.09)poly.push(p)
   if((p[2]>=.09)!==(q[2]>=.09))poly.push(clip(p,q))
  }
  for(let t=2;t<poly.length;t++)raster(poly[0],poly[t-1],poly[t],color,w,h,activeTexture)
 }
 }} })
 foliagePixels(pv,w,h);if(budget.tier>0)finishPixels(w,h)
 ctx.putImageData(frame,0,0)
}

const icons={logo:'M2 20V10l5-5 5 5 5-5 5 5v10H2ZM7 20v-6l5-5 5 5v6M12 2v3',book:'M12 6Q6 3 2 5v15q5-2 10 1 5-3 10-1V5q-4-2-10 1v15',go:'M3 12h17m-7-7 7 7-7 7',home:'M3 11 12 3l9 8v10h-7v-7h-4v7H3Z',eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',cam:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',x:'M5 5 19 19M19 5 5 19',save:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.1',gate:'M2 10l4-2 6-5 6 5 4 2H2m2 5h16M6 10v5m12-5v5M4 20h16m-14 0v-5m12 5v-5m-8 5v-4h4v4',house:'M2 10Q8 9 12 4q4 5 10 6H2M5 11v8h14v-8m-9 8v-6h4v6',tower:'M12 1v6M8 7h8v3l-2 1 1 10H9l1-10-2-1ZM6 21h12',wave:'M2 10h20M4 10v4m16-4v4M5 10q7-12 14 0M2 18q3-3 6 0t6 0 6 0',walk:'M14 4a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0M5 12l3-4 5-1 3 5h4m-7-5-2 7 5 3v5m-5-8-3 6-4 1',pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
const btn=(id,c,k,t='')=>'<button type="button" id="'+id+'" class="'+c+'" title="'+t+'" aria-label="'+t+'">'+icon(k)+'</button>'
let records={},canSave=true,lastPic='',lastScore=0
const key='plomus-seoul-walks-01'
try{records=JSON.parse(localStorage.getItem(key)||'{}')||{};records=Object.fromEntries(stops.map((_,i)=>[i,records[i]]).filter(([i,r])=>r&&[1,2,3].includes(r.score)&&validPhoto(r.pic)));if(!localStorage.getItem(key))localStorage.setItem(key,'{}')}catch{records={};canSave=false}
function store(){try{localStorage.setItem(key,JSON.stringify(records))}catch{canSave=false}}
const count=r=>stops.filter((a,i)=>(r===undefined||Math.floor(i/3)===r)&&records[i]).length
const routeIcon=r=>icon(['gate','house','tower','wave'][r])
const totalPhotos=()=>count()+maps.reduce((n,_,i)=>n+readTrip(i).pics.filter(validPhoto).length,0)
const book=()=>'<button class="pill" id="book">'+icon('book')+''+L(27)+' <b>'+totalPhotos()+'/27</b></button>'
function bind(id,fn){let e=document.getElementById(id);if(e)e.onclick=fn}
function clean(){freeLens=false;glassZoom=1;cam.zoom=1;drag=null;auto=false;walking=false;joy=[0,0];pressed={};look=0;head=0;overlay=false;sway=0;dirty=true}
function home(r=route){
 clean();mode='home';document.body.className='';makeScene(r*3+(r>=2?2:0))
 sky.style.backgroundImage='url(./scenery-'+r+'.webp)'
 ui.innerHTML='<button id="quality5"></button><div class="top"><div class="brand">'+icon('logo')+'<div>PLOMUS<small>SEOUL WALKS</small></div></div><div class="row">'+chooseLanguage()+btn('help','round','help',L(28))+book()+'</div></div><div class="intro">'+passLink()+'<h1>'+L(29)+'</h1><p>'+M('lead')+'<br>'+T5('headline')+'</p><div class="starts">'+metroButton()+'<button id="quests" class="pill">'+icon('pin')+T5('quest')+' '+(victory()?'★':score5()+'/9')+'</button><button id="closet" class="round" title="'+T5('ward')+'" aria-label="'+T5('ward')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3a4 4 0 0 0 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z"/></svg></button></div></div><div class="bottom"><div class="routes">'+routes.map((a,j)=>'<button aria-pressed="'+(j===r)+'" id="r'+j+'" style="--cover:url(./scenery-'+j+'.webp)" class="ticket '+(j===r?'active':'')+'"><span>'+routeIcon(j)+' '+count(j)+' / 3</span><strong>'+a+'</strong></button>').join('')+'</div><button id="go" class="go">'+(count(r)>0&&count(r)<3?L(34):L(35))+icon('go')+'</button></div><div class="fine">AI SCENERY · '+L(36)+' · '+(soft?''+L(37)+' 3D':'WebGL 2')+' · '+(canSave?L(38):L(39))+'</div>'
 qualityControl($('#quality5'),li);bind('passport',()=>passport());bind('quests',missionMenu);bind('closet',wardrobe);bind('enterCity',metro);routes.forEach((a,j)=>bind('r'+j,()=>home(j)))
 bind('go',()=>{let a=[0,1,2].find(n=>!records[r*3+n]);start(r*3+(a??0))});bind('book',album);bind('help',help)
}
function modal(content,cl=''){
 overlay=true;pressed={};joy=[0,0];walking=false;ui.insertAdjacentHTML('beforeend','<div class="veil"><div class="paper '+cl+'">'+content+'</div></div>');bind('close',closeModal)
}
function closeModal(){$('.veil')?.remove();overlay=false;dirty=true;if($('#knob'))$('#knob').style.transform='none'}
function help(){
 modal(chooseLanguage()+transferUI()+'<div class="spread"><h2>'+L(40)+'</h2>'+btn('close','round','x',L(41))+'</div><h3>01　'+L(42)+'</h3><p>'+L(43)+'</p><h3>02　'+L(44)+'</h3><p>'+L(45)+'</p><h3>03　'+L(46)+'</h3><p>'+L(47)+'</p><div class="note">V '+L(48)+'<br>'+L(49)+'</div><button class="go" id="ok">'+L(50)+'</button>');bind('ok',closeModal);transferButtons()
}
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n)
function album(){
 let html='<div class="spread"><div><div class="kicker">SEOUL WALKS　/　'+count()+' OF 12</div><h2>'+(count()===12?''+L(51)+'!':L(27))+'</h2></div>'+btn('close','round','x',L(41))+'</div>'
 if(mode==='home'){
 html='<div class="spread"><div><div class="kicker">SEOUL WALKS　/　'+totalPhotos()+' OF 27</div><h2>'+L(27)+'</h2></div>'+btn('close','round','x',L(41))+'</div><div class="grid expressAlbums">'+maps.map((_,i)=>'<button class="stamp" id="area'+i+'" style="--r:'+colors4[i]+'">'+region(i)+'<small>'+readTrip(i).pics.filter(validPhoto).length+'/5 '+(readTrip(i).stamp?'✓':'')+'</small></button>').join('')+'</div><div class="kicker">'+L(35)+'　'+count()+' / 12</div>'
 }
 for(let r=0;r<4;r++){html+='<h3>'+routes[r]+'　'+count(r)+'/3 '+(count(r)===3?'✓':'')+'</h3><div class="grid">'
 for(let i=r*3;i<r*3+3;i++){let o=records[i];html+='<button class="stamp '+(o?'done':'')+'" id="s'+i+'">'+(o&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(o.pic)?'<img alt="" src="'+o.pic+'">':routeIcon(r))+stops[i][0]+'<small>'+(o?stars(o.score):L(52))+'</small></button>'}html+='</div>'}
 modal(html+transferUI()+'<div class="note">'+L(53)+' '+(canSave?'':L(54))+'</div>','album');transferButtons()
 maps.forEach((_,i)=>bind('area'+i,()=>{closeModal();setDistrict(i);openCity();cityDraw(0,true);journal()}))
 stops.forEach((a,i)=>bind('s'+i,()=>{if(!records[i])return start(i);closeModal();modal('<div class="spread"><h2>'+a[0]+'</h2>'+btn('close','round','x',L(41))+'</div><div class="stars">'+stars(records[i].score)+'</div>'+(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(records[i].pic)?'<img alt="'+L(55)+'" src="'+records[i].pic+'">':'')+'<p>'+a[1]+'</p><button class="go" id="retry">'+L(56)+'</button><div class="row sub"><button id="back">'+L(57)+'</button><button id="save">'+icon('save')+''+L(58)+'</button></div>');bind('retry',()=>start(i));bind('back',()=>{closeModal();album()});bind('save',()=>download(i,records[i].pic))}))
}
function top(){
 return '<div class="top"><div class="place glass"><small>'+routes[route]+'　/　0'+(idx%3+1)+' of 03</small><strong>'+stops[idx][0]+'</strong><div class="track"><i id="prog"></i></div></div><div class="row">'+btn('view','round','eye',first?L(171):L(59))+btn('help','round','help',L(28))+btn('book','round','book',L(27))+btn('home','round','home',L(60))+'</div></div>'
}
function common(){bind('home',()=>home());bind('book',album);bind('help',help);bind('view',toggleCam)}
function toggleCam(){if(mode!=='walk'||overlay)return;first=!first;head=look=0;dirty=true;$('#view').title=first?L(171):L(59);$('#view').setAttribute('aria-label',$('#view').title);toast(first?L(61):L(172))}
function toast(t){clearTimeout(toastTimer);$('.toast')?.remove();ui.insertAdjacentHTML('beforeend','<div class="toast">'+t+'</div>');toastTimer=setTimeout(()=>$('.toast')?.remove(),2100)}
function start(i){
 remember('w'+Math.floor(i/3))
 clean();mode='walk';px=0;got=false;makeScene(i);sky.style.background='linear-gradient('+colors[route][0]+','+colors[route][1]+' 62%)';pz=end+span;document.body.className='play'
 renderWalk()
}
function renderWalk(){
 ui.innerHTML=top()+'<div id="tag" class="tag"></div><div class="hint" id="hint"></div><div class="nav"><div class="stick" id="stick"><i style="top:2px">⌃</i><i style="bottom:2px;transform:rotate(180deg)">⌃</i><i style="left:8px">‹</i><i style="right:8px">›</i><b id="knob"></b></div><button class="pill" id="auto"></button></div>'
 common();updateAuto();installLens();bind('auto',()=>{auto=!auto;look=head=0;updateAuto()})
 const stick=$('#stick')
 function move(e){if(!stick.hasPointerCapture(e.pointerId))return;let r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.max(1,Math.hypot(x,y)/39);joy=[x/k/39,y/k/39];$('#knob').style.transform='translate('+x/k+'px,'+y/k+'px)'}
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)};stick.onpointermove=move;stick.onlostpointercapture=()=>{joy=[0,0];if($('#knob'))$('#knob').style.transform='none'}
}
function updateAuto(){let b=$('#auto');b.classList.toggle('auto',auto);b.innerHTML=icon('walk')+(auto?L(62):L(63))}
let drag=null
ui.onpointerdown=e=>{if(overlay||!['walk','shot','mission'].includes(mode)||e.target.closest('button,.stick,.capture'))return;drag=[e.clientX,e.clientY,mode==='shot'?offset:look,mode==='shot'?framing:head,e.pointerId];ui.setPointerCapture(e.pointerId)}
ui.onpointermove=e=>{if(drag&&e.pointerId===drag[4]&&mode==='shot'&&!overlay){offset=clamp(drag[2]-(e.clientX-drag[0])*.025,-4,4);framing=clamp(drag[3]+(e.clientY-drag[1])*.01,-2,2);dirty=true}if(drag&&e.pointerId===drag[4]&&(mode==='walk'||mode==='mission')&&!overlay){look=clamp(drag[2]+(e.clientX-drag[0])*.005,freeLens?-3.14:-1.24,freeLens?3.14:1.24);head=clamp(drag[3]+(e.clientY-drag[1])*.004,-.23,.77);dirty=true}}
ui.onlostpointercapture=e=>{if(e.pointerId===drag?.[4])drag=null}
function walk(dt){
 let x=joy[0]+(pressed.KeyD||pressed.ArrowRight?1:0)-(pressed.KeyA||pressed.ArrowLeft?1:0),dz=joy[1]+(pressed.KeyS||pressed.ArrowDown?1:0)-(pressed.KeyW||pressed.ArrowUp?1:0)
 if(auto&&dz>.25){auto=false;updateAuto()}
 if(auto){dz=-1;if(Math.abs(x)<.05&&pz<end+9)x=clamp(-px,-1,1)}
 const ox=px,oz=pz;let d=Math.max(1,Math.hypot(x,dz));px=clamp(px+dt*x*1.84/d,-4.27,4.27);pz=clamp(pz+dt*dz*1.84/d,end,end+span+2);walking=Math.hypot(px-ox,pz-oz)>.0001
 if(walking){step+=Math.hypot(px-ox,pz-oz)*4.08;sway=Math.atan2(-x,-dz);if(!drag){look*=Math.max(0,1-dt*5);head*=Math.max(0,1-dt*5)}}else sway=0
 if(!got&&Math.hypot(star.position.x-px,star.position.z-pz)<1.29){got=true;toast(''+L(64)+'　★ +1')}
 if(Math.hypot(px,pz-end)<1.64)return shootMode()
 if(elapsed>hudTime||dirty){
 let dist=Math.ceil(Math.hypot(px,pz-end));$('#prog').style.width=clamp((span-dist)/(span-1.64)*100,0,100)+'%'
 $('#hint').innerHTML=pz<=end+.4?L(65):got?''+L(66)+'!　★ +1':pz<end+10?L(67):(idx%2?L(68):L(69))+' '+L(70)+'<br>'+(auto?L(71):L(72))
 $('#tag').textContent=''+L(73)+'　'+dist+' m';hudTime=elapsed+.15
 }}
function shootMode(){
 clean();mode='shot';zoom=1;offset=framing=phase=hudTime=0
 renderShot()
}
function renderShot(){
 ui.innerHTML=top()+'<div class="frame"></div><div class="capture glass"><p>'+L(74)+' <b class="accent">'+L(75)+'</b>'+L(76)+'</p><div class="meter"><b></b><i id="needle"></i></div><button class="go" id="snap">'+icon('cam')+''+L(77)+'</button></div>'
 $('#prog').style.width='100%';$('#view').remove();common();bind('snap',snap)
 let zoomBtn=document.createElement('button');zoomBtn.className='pill';zoomBtn.textContent=zoom+'×';zoomBtn.id='zoom';zoomBtn.title=L(78);$('.top .row').prepend(zoomBtn)
 zoomBtn.onclick=()=>{zoom=zoom===1?1.35:zoom===1.35?.84:1;zoomBtn.textContent=zoom+'×';dirty=true}
}
function download(i,pic){let link=document.createElement('a');link.download='Seoul-'+(i+1)+'.jpg';link.href=pic;link.click()}
function snap(){
 if(mode!=='shot'||overlay)return
 let perfect=Math.abs(cos(phase))<=.26;lastScore=1+Number(got)+Number(perfect)
 camera();draw()
 let photo=document.createElement('canvas');photo.width=960;photo.height=710
 let c=photo.getContext('2d'),bg=c.createLinearGradient(0,0,0,620);bg.addColorStop(0,colors[route][0]);bg.addColorStop(.62,colors[route][1])
 c.fillStyle=bg;c.fillRect(0,0,960,620)
 let rw=Math.min(cv.width,cv.height*960/620),rh=rw*620/960
 if(cam.aspect<1){photo.width=720;photo.height=960;bg=c.createLinearGradient(0,0,0,870);bg.addColorStop(0,colors[route][0]);bg.addColorStop(.62,colors[route][1]);c.fillStyle=bg;c.fillRect(0,0,720,870);rw=Math.min(cv.width,cv.height*720/870);rh=rw*870/720}
 c.drawImage(cv,(cv.width-rw)/2,(cv.height-rh)/2,rw,rh,0,0,photo.width,photo.height-90)
 c.fillStyle='#fff9ed';c.fillRect(0,photo.height-90,photo.width,90);c.fillStyle='#18344a';c.font='bold 33px sans-serif';c.fillText(stops[idx][0],28,photo.height-34,photo.width-336)
 c.textAlign='right';c.font='bold 18px sans-serif';c.fillText('PLOMUS   /   SEOUL   '+String(idx+1).padStart(2,'0'),photo.width-30,photo.height-36)
 lastPic=photo.toDataURL('image/jpeg',.92);let small=document.createElement('canvas');small.width=540;small.height=Math.round(photo.height*540/photo.width);small.getContext('2d').drawImage(photo,0,0,small.width,small.height)
 if(!records[idx]||records[idx].score<=lastScore){records[idx]={score:lastScore,pic:small.toDataURL('image/jpeg',.84)};store()}
 mode='result';ui.innerHTML='';modal('<div class="spread"><div class="kicker">'+(count()===12?''+L(51)+'!':count(route)===3?routes[route]+' '+L(79)+'':routes[route]+' · '+L(80)+'')+'</div><div class="stars">'+stars(lastScore)+'</div></div><h2>'+stops[idx][0]+'</h2><img alt="'+L(81)+'" src="'+lastPic+'"><p>'+stops[idx][1]+'</p><div class="note">'+L(82)+' '+(got?L(83):L(84))+'　·　'+(perfect?L(85):L(86))+(canSave?'':'<br>'+L(87)+'')+'</div><button class="go" id="next">'+(idx%3===2?L(60):L(88))+icon('go')+'</button><div class="row sub"><button id="retry">'+L(89)+'</button><button id="save">'+icon('save')+''+L(58)+'</button><button id="all">'+L(90)+'</button></div>')
 ui.insertAdjacentHTML('beforeend','<div class="flash"></div>')
 bind('next',()=>idx%3===2?home((route+1)%4):start(idx+1));bind('retry',()=>start(idx));bind('save',()=>download(idx,lastPic));bind('all',()=>{home();album()})
}
window.onkeydown=e=>{
 if(e.target?.tagName==='SELECT')return
 if(cityMode)return cityKey(e)
 if(mode==='mission')return missionKey(e)
 if(!overlay&&mode==='walk'&&e.code==='KeyP'&&!e.repeat){$('#sceneBtn').click();return}
 if(!overlay&&freeLens){if(e.code==='Escape')$('#outPhoto').click();return}
 if(!overlay&&mode==='home'&&e.code==='KeyP'){passport();return}
 if(e.code==='Escape'){if(overlay&&mode!=='result')closeModal();else home();return}
 if(overlay||e.repeat)return
 if(mode==='shot'&&e.code==='Space'){e.preventDefault();snap();return}
 if(mode==='walk'){if(e.code==='KeyV')toggleCam();if(e.code==='KeyF')$('#auto').click();pressed[e.code]=true}
}
window.onkeyup=e=>delete pressed[e.code];window.onblur=()=>{pressed={};joy=[0,0];drag=null}
let freeLens=false,eyeBackup=false,glassZoom=1
const photoCopy=[['풍경 촬영','Scenic camera','風景撮影','风景拍摄'],['사진 저장','Save photo','写真を保存','保存照片'],['JPEG 내려받기','Download JPEG','JPEGを保存','下载 JPEG'],['휴대폰에서는 사진을 길게 눌러 저장할 수 있어요.','On mobile, press and hold the photo to save it.','スマホでは写真を長押しして保存できます。','在手机上长按照片即可保存。']]
function installLens(){
 const p=i=>photoCopy[i][li]
 ui.insertAdjacentHTML('beforeend','<button class="round" id="sceneBtn" title="'+p(0)+'" aria-label="'+p(0)+'">'+icon('cam')+'</button><div class="optic"><button id="outPhoto" class="round" aria-label="'+L(41)+'">'+icon('x')+'</button><strong>'+stops[idx][0]+'</strong><div><button class="round" id="scaleShot">1×</button><button id="pressShot" aria-label="'+p(1)+'"></button><b>'+p(1)+'</b></div></div>')
 function flip(){
  if(mode!=='walk'||overlay)return
  freeLens=!freeLens
  if(freeLens){eyeBackup=first;first=true;walking=auto=false;updateAuto();pressed={};joy=[0,0];drag=null}
  else first=eyeBackup
  document.body.classList.toggle('scenic',freeLens)
  glassZoom=1;$('#scaleShot').textContent='1×';dirty=true
 }
 bind('sceneBtn',flip);bind('outPhoto',flip)
 bind('scaleShot',()=>{glassZoom=glassZoom===1?1.5:glassZoom===1.5?2:1;$('#scaleShot').textContent=glassZoom+'×';dirty=true})
 bind('pressShot',()=>{
  camera();draw()
  const c=document.createElement('canvas'),w=c.width=cv.width,h=c.height=cv.height,ctx=c.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,colors[route][0]);gradient.addColorStop(.62,colors[route][1])
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);ctx.drawImage(cv,0,0)
  const data=c.toDataURL('image/jpeg',.94)
  modal('<div class="spread"><h2>'+stops[idx][0]+'</h2>'+btn('close','round','x',L(41))+'</div><img class="scenePreview" alt="'+stops[idx][0]+'" src="'+data+'"><p>'+p(3)+'</p><a download="Seoul-'+idx+'-'+Date.now()+'.jpg" class="saveScene" href="'+data+'">'+p(2)+'</a>','photobox')
 })
}

function draw(){drawWithBudget(sc,cam,()=>{if(gl)gl.render(sc,cam);else painter()})}
let prev=performance.now(),lastDraw=-1
function cycle(t){
 let dt=clamp((t-prev)/1000,0,.2);prev=t
 if(mode==='mission'){missionTick(dt,t);requestAnimationFrame(cycle);return}
 if(cityMode){if(!document.hidden)cityTick(dt,t);requestAnimationFrame(cycle);return}
 if(mode!=='home'&&!overlay&&!document.hidden){
 elapsed+=dt
 if(mode==='walk'&&!freeLens){let old=walking;walk(dt);if(old!==walking)dirty=true}
 if(mode==='shot'){phase+=dt*2.16;$('#needle').style.left='calc('+(50-50*cos(phase))+'% - 2px)'}
 if(dirty||t-lastDraw>(soft?54:walking?16:39)){
 camera();if(mode==='walk'){let p=v(0,1.93,end).project(cam),tag=$('#tag');tag.style.left=clamp(50+p.x*50,19,81)+'%';tag.style.top=clamp(50-p.y*50,28,69)+'%'}
 if(dirty||mode==='walk'&&(walking||!soft&&!freeLens))draw()
 dirty=false;lastDraw=t
 }}
 requestAnimationFrame(cycle)
}
const length2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),mix2=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
function shortest(a,b){
 let D=N.map(()=>Infinity),prev=N.map(()=>-1),open=new Set([a]);D[a]=0
 while(open.size){let q=-1;for(const n of open)if(q<0||D[n]<D[q])q=n
 if(q===b)break;open.delete(q)
 for(let n of links[q]){let d=D[q]+length2(N[q],N[n]);if(d<D[n]){D[n]=d;prev[n]=q;open.add(n)}}}
 let c=[];for(let i=b;i>=0;i=prev[i])c.push(i);return c.reverse()
}
function polyline(points){
 const ds=[0];points.forEach((p,i)=>{if(i)ds.push(ds[i-1]+length2(p,points[i-1]))});const total=ds.at(-1)
 function at(x){if(x<=0)return points[0];if(x>=total)return points.at(-1)
 let i=1;while(ds[i]<x)i++;return mix2(points[i-1],points[i],(x-ds[i-1])/(ds[i]-ds[i-1]))}
 return {at,ds,total,points}
}
import messages from './extra.json'
import oldMap from './city.json'
import oldHeight from './terrain.json'
import m1 from './nam/city.json'
import m2 from './han/city.json'
import e1 from './nam/terrain.json'
import e2 from './han/terrain.json'
const maps=[oldMap,m1,m2],grids=[oldHeight,e1,e2],codes=['JONGNO','NAMSAN','HANGANG'],colors4=['#cc572a','#008566','#2863b9']
const keys=['plomus:seoul:jongno:v2','plomus:seoul:namsan:4','plomus:seoul:hangang:4']
let zone=0,mapData=maps[0],elevation=grids[0],memory=[],links,stageD,full,tripKey=keys[0],N,E,stages,ways,blocks
const M=k=>messages[k][li],region=(i=zone)=>M('region'+i)
function renameRoute(){
 if(!zone)return
 names=stages.map((_,i)=>M((zone===1?'n':'h')+i))
 notes=stages.map((_,i)=>M((zone===1?'N':'H')+i))
}
const tracks=maps.map(map=>{
 let line=polyline(map.path.map(i=>map.nodes[i]))
 return {line,stops:map.via.map(i=>line.ds[map.path.indexOf(i)])}
})
const kilometers=(i=zone)=>(tracks[i].line.total/1000).toFixed(2)+' km'
function setDistrict(i){
 if(zone!==i&&cityScene){
 const mats=new Set(),geometries=new Set(),shared=new Set(geom.values())
 cityScene.background?.dispose?.()
 cityScene.traverse(o=>{if(o.isDirectionalLight)o.shadow.dispose();if(o.material?.map&&o.material.userData?.stone)o.material.map.dispose();if(o.isInstancedMesh)o.dispose();if(o.material)mats.add(o.material);if(o.geometry&&!shared.has(o.geometry))geometries.add(o.geometry)})
 for(const m of mats){if(!m.map?.userData.shared)m.map?.dispose();m.dispose()}
 for(const g of geometries)g.dispose()
 actors=[];signTextures.length=0;navMesh=null;cityScene=null;grid.clear();windowBuffers=[]
 if(baseMap){baseMap.width=0;baseMap=null}
 gl?.renderLists.dispose()
 }
 zone=i;mapData=maps[i];elevation=grids[i];tripKey=keys[i];tripSaved=true
 ;({nodes:N,edges:E,via:stages,roads:ways,buildings:blocks}=mapData)
 links=N.map(()=>[]);for(let [a,b] of E){links[a].push(b);links[b].push(a)}
 full=tracks[i].line;stageD=tracks[i].stops;loadNames();renameRoute()
}
function readTrip(i=zone){
 if(memory[i])return memory[i]
 try{
 let a=JSON.parse(localStorage.getItem(keys[i]))
 if(a&&Array.isArray(a.pics)&&a.pics.length<=5&&a.pics.every(validPhoto)&&Number.isFinite(a.d)&&Number.isInteger(a.target)&&a.target>=0&&a.target<=a.pics.length){
  a.time=[0,1,2].includes(a.time)?a.time:0;a.sky=[0,1,2].includes(a.sky)?a.sky:0;a.stamp=a.stamp===true
  return memory[i]=a
 }
 }catch{tripSaved=false}
 return memory[i]={target:0,d:0,pics:[],sky:0,time:i===2?1:0,stamp:false}
}
function persist(i,obj){memory[i]=obj;try{localStorage.setItem(keys[i],JSON.stringify(obj));return true}catch{return false}}
function trainIcon(){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2.5" width="16" height="16" rx="4"/><path d="M4 11H20M12 3v8M8 18l-3 4m11-4 3 4M7 15h2m6 0h2"/></svg>'}
const metroButton=()=>'<button class="go" id="enterCity">'+trainIcon()+M('metro')+icon('go')+'</button>'
function metro(){
 if(cityMode){closeTrip();saveTrip();running=false}
 const show=cityMode?cityModal:modal
 const trips=maps.map((_,i)=>readTrip(i))
 show('<div class="spread"><div><div class="kicker">SEOUL　/　CITY EXPRESS</div><h2>'+M('choose')+'</h2></div>'+btn('close','round','x',L(41))+'</div><div class="network">'+trips.map((t,i)=>'<button id="line'+i+'" style="--r:'+colors4[i]+'"><i>0'+(i+1)+'</i><section><strong>'+region(i)+'　<small>'+kilometers(i)+'</small></strong><span>'+[L(0)+' → '+L(1),M('n0')+' → '+L(19),L(21)+' → '+L(23)][i]+'</span></section><b>'+t.target+'/5</b>'+icon('go')+'</button>').join('')+'</div><div class="pass"><b>'+M('stamps')+'</b>'+trips.map((t,i)=>'<span class="'+(t.stamp?'earned':'')+'" style="--r:'+colors4[i]+'">'+(t.stamp?'✓ ':'' )+region(i)+'</span>').join('')+'</div><p class="note">'+M('fiction')+'</p>','metro')
 trips.forEach((_,i)=>bind('line'+i,()=>{
 let pane=$('.metro');pane.innerHTML='<div class="kicker">SEOUL　 /　0'+(i+1)+'</div><h2>'+M('ride')+'　'+region(i)+'</h2><div class="ride" style="--r:'+colors4[i]+'"><div class="car">'+('<i></i>'.repeat(6))+'</div></div><button id="skip" class="go">'+M('skip')+icon('go')+'</button>'
 function arrive(){if(!pane.isConnected)return;cityMode?closeTrip():closeModal();setDistrict(i);openCity()}
 bind('skip',arrive);setTimeout(arrive,matchMedia('(prefers-reduced-motion: reduce)').matches?60:1650)
 }))
}
function conversation(){
 const opts=[[L(91),L(0)],[L(19),L(17)],[M('other'),M('fountain')]][zone]
 const badge='<div class="kicker">TRAVELER　/　0'+(zone+1)+'</div><div class="spread"><h2>'+M('name'+zone)+'　·　'+region()+'</h2>'+btn('close','round','x',L(41))+'</div>'
 const won=()=>'<div class="won" style="--r:'+colors4[zone]+'">✓　'+M('badge')+'</div><p>'+M('tip'+zone)+'</p><button id="ok" class="go">'+L(50)+'</button>'
 cityModal(badge+(trip.stamp?won():'<p>'+M('quest'+zone)+'</p><div class="answers">'+opts.map((x,i)=>'<button id="answer'+i+'">'+x+'</button>').join('')+'</div><p role="status" id="reply"></p>'),'quiz')
 bind('ok',closeTrip)
 opts.forEach((_,i)=>bind('answer'+i,()=>{
 if(i!==[1,0,1][zone]){$('#reply').textContent=M('retry');return}
 trip.stamp=true;saveTrip();$('.quiz').innerHTML=badge+won();bind('close',closeTrip);bind('ok',()=>{closeTrip();cityHUD()})
 if($('#meet'))$('#meet').textContent='✓ '+M('name'+zone)
 }))
}

function ground(x,z){
 const u=clamp((x+240)/20,0,elevation[0].length-1.001),w=clamp((z+500)/20,0,elevation.length-1.001),j=u|0,k=w|0
 const row=a=>a[j]+(u-j)*(a[j+1]-a[j]);return row(elevation[k])*(1-w+k)+row(elevation[k+1])*(w-k)-35
}
const geoVec=(p,h=0)=>v(p[0],ground(...p)+h,p[1])
let trip,cityScene,worldCam,cityHero,cityLegs,hemi,keyLight,weatherObj,navMesh,cityClock=0,timeOfDay=0,skyMode=0,actors=[],cityStamp=[],tripSaved=true,baseMap,cityMode=false,renderTime=0,roadMode='guide',active,here,cityCam=0,angle=0,tilt=0,heading=0,dist=0,running=false,hold=0,speed=1,target=0,lastWrite=-1,lastPos,lastPose=0,markP,dragStart=null,cityPanel=false,focused=false,tripArt=[],ambientGroup,cityQuality=1,starLight
const rgbCache=new Map()
let grid=new Map(),windowBuffers=[],starsAtNight
function prepareCameraBlock(p,h){
 let xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),x=Math.min(...xs)-.42,X=Math.max(...xs)+.42,z=Math.min(...zs)-.42,Z=Math.max(...zs)+.42
 for(let i=Math.floor(x/16);i<=Math.floor(X/16);i++)
 for(let j=Math.floor(z/16);j<=Math.floor(Z/16);j++){
 let k=i*1000+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push([x,X,z,Z,h])
 }}
function safeOffset(p,y,d,yaw,camHeight){
 let x=sin(yaw),z=cos(yaw)
 for(let t=.6;t<=d;t+=.42){
 let a=p[0]-t*x,b=p[1]+t*z,k=Math.floor(a/16)*1000+Math.floor(b/16)
 let rooms=grid.get(k)
 if(rooms&&rooms.some(([l,r,f,g,h])=>y+camHeight<h+.8&&a>l&&a<r&&b>f&&b<g))return Math.max(.2,t-.95)
 }
 return d
}
function buildWorld(){
 if(cityScene)return
 cityScene=new T.Scene();worldCam=new T.PerspectiveCamera(53,innerWidth/innerHeight,.24,560)
 hemi=new T.HemisphereLight(0xfff5e7,0xd1bbab,1.9);keyLight=new T.DirectionalLight(0xffedcd,1.92);keyLight.position.set(-42,71,20);cityScene.add(hemi,keyLight)
 if(!gl)return
 keyLight.castShadow=true
 cityScene.add(keyLight.target)
 Object.assign(keyLight.shadow.camera,{left:-75,right:75,bottom:-75,top:75,near:1,far:300})
 keyLight.shadow.camera.updateProjectionMatrix()
 keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.bias=-.00035;keyLight.shadow.normalBias=.07
 let state=[sc,mat,luminous,batch,hero,limbs,seed,route,night]
 sc=cityScene;mat=new T.MeshLambertMaterial({flatShading:true});luminous=new T.MeshBasicMaterial();batch=new Map();seed=2673;route=1;night=false
 const tiles=new Map()
 let buf,category=3
 function tile(x,z){let k=category+'|'+Math.floor(x/128)+':'+Math.floor(z/128)
 if(!tiles.has(k))tiles.set(k,{p:[],c:[],lamp:[],kind:category})
 buf=tiles.get(k)}
 function tri(c,a,b,d){
 let color=rgbCache.get(c);if(!color){color=new T.Color(c).toArray();rgbCache.set(c,color)}
 buf.p.push(...a,...b,...d);buf.c.push(...color,...color,...color)
 }
 function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,d,e,a)}
 const xyz=(p,y)=>[p[0],y,p[1]],point=(p,h)=>xyz(p,ground(...p)+h)
 function cap(poly,c,h,floor=false){
 let pts=poly.map(p=>new T.Vector2(...p)),faces=T.ShapeUtils.triangulateShape(pts,[])
 for(let [a,b,d] of faces)tri(c,...[d,b,a].map(j=>floor?point(poly[j],h):xyz(poly[j],h)))}
 function ribbon(a,b,w,c,h,delta=0){
 let len=length2(a,b);if(len<.01)return
 let nx=(a[1]-b[1])/len,nz=(b[0]-a[0])/len,ct=Math.ceil(len/5)
 const side=(p,s)=>point([p[0]+nx*(delta+w*s),p[1]+nz*(delta+w*s)],h)
 for(let j=0;j<ct;j++){let p=mix2(a,b,j/ct),q=mix2(a,b,(j+1)/ct);tile(...p)
 quad(c,side(p,1),side(q,1),side(q,-1),side(p,-1))}
 }
 let pitch=zone===1?5:10;for(let x=-220;x<1080;x+=pitch)for(let z=-490;z<640;z+=pitch){tile(x,z);quad(zone===1?0x788e5e:0xadb297,point([x,z],0),point([x,z+pitch],0),point([x+pitch,z+pitch],0),point([x+pitch,z],0))}
 if(zone===2){category=11;tile(420,-12);cap(mapData.water,0x33788a,.052,true)}
 category=3;for(let p of mapData.parks){tile(...p[0]);cap(p,0x789853,.089,true)}
 category=0;for(let [line,type] of ways){
 for(let j=1;j<line.length;j++){
 let a=line[j-1],b=line[j],w=[1.69,3.37,5.9][type]
 ribbon(a,b,w+.56,0xede1c6,.13)
 ribbon(a,b,w,[0xdac9b5,0xa39f99,0x565f65][type],.19+type*.015)
 if(type===2){ribbon(a,b,.095,0xffd272,.3);for(let s of [-1,1])ribbon(a,b,.075,0xe7e8db,.33,s*(w-.4))}
 }}
 category=6;for(let line of mapData.walls)for(let i=1;i<line.length;i++){
 let a=line[i-1],b=line[i];tile(...a);quad(0xcdbda6,point(a,0),point(b,0),point(b,2.95),point(a,2.95));ribbon(a,b,.48,0x394753,3.05)}
 const windowPaint=[]
 for(let [poly,h,type] of blocks){
 category=type===1?9:6
 if(poly.length<3||zone===2&&poly[0][1]<-100)continue
 let c=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0])
 tile(...c)
 let top=ground(...c)+h,wall=pick(type===1?[0xf3e0bd,0xf7d5b1,0xe5c5a3]:[0xe9dac5,0xd3b39b,0xeed9c1,0xefd8b4,0xd7c9bd,0x9ab3ba])
 let lid=pick(type===1?[0x2f4556,0x384756,0x435565]:[0x809798,0xb2aca1,0xb2c2bd,0x957061])
 prepareCameraBlock(poly,top+(type===1?2.4:1));cap(poly,lid,top+.04)
 let longest=0,edge=0
 for(let j=0;j<poly.length;j++){
 let a=poly[j],b=poly[(j+1)%poly.length],l=length2(a,b)
 if(l>longest){longest=l;edge=j}
 quad(wall,point(a,-1.9),point(b,-1.9),xyz(b,top),xyz(a,top))
 if(l<2.4)continue
 const push=(p,s)=>[p[0]-(b[1]-a[1])*s/l,p[1]+(b[0]-a[0])*s/l]
 let A=push(a,.09),B=push(b,.09)
 quad(type===1?0x633824:lid,xyz(A,top-.34),xyz(B,top-.34),xyz(B,top),xyz(A,top))
 let m=Math.min(10,Math.max(1,Math.floor(l/3.5))),floors=Math.max(1,Math.min(8,Math.floor(h/3.1)))
 for(let r=0;r<floors;r++)for(let k=0;k<m;k++){
 let u=mix2(A,B,(k+.21)/m),w=mix2(A,B,(k+.79)/m),y=top-1.05-r*3.1
 if((k+2*r+j)%3!==0)buf.lamp.push(buf.c.length);let pane=type===1?0x805642:pick([0x527686,0x7496a0,0x3f6276,0xffd78a])
 quad(pane,xyz(u,y-1.3),xyz(w,y-1.3),xyz(w,y),xyz(u,y))
 if(type!==1&&r<3){
 const sill=push(u,.09),endSill=push(w,.09)
 const A1=push(mix2(u,w,.482),.04),B1=push(mix2(u,w,.518),.04)
 quad(0x394451,xyz(A1,y-1.31),xyz(B1,y-1.31),xyz(B1,y),xyz(A1,y))
 quad(0xc8c1ae,xyz(u,y-1.29),xyz(w,y-1.29),xyz(endSill,y-1.3),xyz(sill,y-1.3))
 quad(0x969089,xyz(sill,y-1.405),xyz(endSill,y-1.405),xyz(endSill,y-1.3),xyz(sill,y-1.3))
 }
 if(type===1){let q=mix2(u,w,.46),o=mix2(u,w,.55);quad(0xf8d290,xyz(push(q,.03),y-1.16),xyz(push(o,.03),y-1.16),xyz(push(o,.03),y-.1),xyz(push(q,.03),y-.1))}
 }}
 if(type===1&&longest<35){
 let a=poly[edge],b=poly[(edge+1)%poly.length],dx=(b[0]-a[0])/longest,dz=(b[1]-a[1])/longest
 // Form the eaves from the actual footprint, leaving narrow streets clear.
 function ridge(p){let u=((p[0]-c[0])*dx+(p[1]-c[1])*dz)*.59;return [c[0]+u*dx,top+1.75,c[1]+u*dz]}
 for(let j=0;j<poly.length;j++){
 let u=poly[j],w=poly[(j+1)%poly.length]
 let A=xyz(u,top+.06),B=xyz(w,top+.06)
 const mid=(p,q)=>[p[0]*.54+q[0]*.46,p[1]+.51,p[2]*.54+q[2]*.46]
 let e=mid(A,ridge(u)),f=mid(B,ridge(w))
 quad(lid,A,B,f,e);quad(lid,e,f,ridge(w),ridge(u))
 quad(0x796249,A,B,xyz(w,top-.15),xyz(u,top-.15))
 }
 }else if(h>=7&&longest>8){box(0xc3c3b5,c[0],top+.55,c[1],3,1.1,2)}
 }
 const grain=document.createElement('canvas');grain.width=grain.height=256
 const paper=grain.getContext('2d');paper.fillStyle='#efefec';paper.fillRect(0,0,256,256)
 let grit=526
 for(let j=0;j<24576;j++){
 grit=grit*16807%2147483647;paper.fillStyle='rgba(45,39,31,'+(.17*(grit%64)/64)+')'
 paper.fillRect(grit%256,(grit>>9)%256,1.6,1.5)
 }
 const surface=new T.CanvasTexture(grain);surface.wrapS=surface.wrapT=T.RepeatWrapping;surface.colorSpace=T.SRGBColorSpace
 const material=new T.MeshLambertMaterial({map:surface,vertexColors:true,side:T.DoubleSide,flatShading:true})
 material.userData.stone=true
 for(let {p,c,lamp:lit,kind} of tiles.values()){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();g.computeBoundingSphere();const uv=[]
 for(let j=0;j<p.length;j+=3)uv.push((p[j]+p[j+1]*.6)/5,(p[j+2]+p[j+1]*.73)/5)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const block=new T.Mesh(g,kind===undefined?material:stampMaterial(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),kind));block.receiveShadow=block.castShadow=true;sc.add(block);windowBuffers.push([g.attributes.color,lit,lit.map(j=>c.slice(j,j+3))])}
 // Position the original game models at the mapped gate and watchtower footprints.
 function landmark(drawFn,x,z,s,rotation=0){
 let orig=sc,holder=group();sc=holder;drawFn();flush();sc=orig;holder.position.copy(geoVec([x,z],.15));holder.rotation.y=rotation;holder.scale.setScalar(s)
 }
 flush()
 if(!zone){
 landmark(gate,-16.3,451.2,1.78,-.058)
 landmark(()=>{box(0xc5b7a6,0,2.25,0,10,4.5,10);for(let k=0;k<7;k++)for(let a of [-1,1])for(let j=-3;j<=3;j++)box(pick([0xd1c4a8,0xbfb498,0xc4bbac]),j*1.4,.32+k*.63,a*5,1.37,.6,.145);hall(0,4.5,0,7.5,7.5,3.45,3,true);roof(0,8,0,11.8,11.8,2.2)},214.1,431.8,1)
 // Street details and graphic signs are artistic additions.
 function sign(text,x,z,w,y,heading){
 let c=document.createElement('canvas');c.width=768;c.height=160
 let p=c.getContext('2d');p.fillStyle='#163850';p.fillRect(0,0,768,160);p.fillStyle='#ffe199';p.fillRect(0,0,19,160);p.fillStyle='#fff6d4';p.textAlign='center';p.font='bold 78px sans-serif';p.fillText(text,392,109,700)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 let m=new T.Mesh(new T.PlaneGeometry(w,w/4.8),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 m.position.set(x,ground(x,z)+y,z);m.rotation.y=heading;sc.add(m);signTextures.push([tex,p])
 }
 sign(L(99),350,110,10,6.2,1.47);for(let u of [-1,1])box(0x314548,350,ground(350,110)+2.55,110+u*3.2,.21,5.1,.21)
 sign(''+L(100)+'  →',454,4,6.7,4.6,-.54)
 for(let j of [-1,1])box(0x35495b,454+2.26*j,ground(454,4)+2,4+1.36*j,.18,4.45,.18)
 for(let j=0;j<6;j++){let a=j*Math.PI/3;box(0xb73b21,346+cos(a)*3,ground(346,104)+3.1,104+sin(a)*3,1,6,1.64,a,.52)}
 for(let s of [-1,1])for(let j=0;j<5;j++) {
 let x=-16+s*(25+j*5.4),z=468+Math.sin(j)*4
 box(0x79553a,x,ground(x,z)+2,z,.48,4,.48)
 for(let k=0;k<3;k++)ball([0x506e38,0x568951,0x6c9653][k],x+sin(k*2.9)*2,ground(x,z)+4.5+k*.84,z+cos(k*2.9)*1.2,3.6,1.31,2.44)
 }
 for(let j=0;j<6;j++){let x=597+j*2,z=-289-j*3.3;let y=ground(x,z)
 box(0x584330,x,y+2.19,z,.13,4.38,.13);ball(0xffc563,x,y+4.3,z,.47,.66,.47,null,true)}
 }
if(zone===1){
 landmark(()=>namsan(7),853,259,1.65)
 landmark(()=>namsan(8),900,308,5.25)
 for(let j=0;j<5;j++){
 let x=829+j*5.3,z=215-j*1.52,y=ground(x,z)
 cyl(0xb79178,x,y+2.6,z,2.7,6,.7,12);cyl(0x563c33,x,y+5.74,z,1.98,.45,1,12)
 for(let l=0;l<3;l++)box(0x38303c,x+1.75*cos(l*2.09),y+4.8,z+1.75*sin(l*2.09),.85,.78,.66,-l*2.09)
 }
 for(let i=85;i<470;i+=3){
 const a=full.at(i),b=full.at(i+3),r=Math.atan2(b[1]-a[1],b[0]-a[0]),x=a[0]-sin(r)*6,z=a[1]+cos(r)*6,y=ground(x,z)
 box(0xbdab92,x,y+.7,z,3.2,4.1,1.47,-r)
 for(let j=-1;j<=1;j++){let q=x+j*cos(r),s=z+j*sin(r);box(0xe6dac3,q,y+3.1,s,.92,.78,1.4,-r);box(0x48434a,q,y+3.54,s,.96,.14,1.52,-r)}
 }
 for(let j=0;j<1350;j++){
 let x=rnd()*1040,z=rnd()*450-138
 if(z>176&&x<520||z<0&&x<432||full.points.some(p=>length2(p,[x,z])<12)||length2([x,z],[860,249])<69||length2([x,z],[646,-21])<30)continue
 let y=ground(x,z),h=5+rnd()*7
 cyl(pick([0x719055,0x4b8057,0x619150,0xd99339,0x995b32,0x89ad59]),x,y+h*.43,z,h*.36,h*1.31,.05,6)
 }
 for(let j=0;j<105;j++){
 let x=rnd()*670+300,z=-245-rnd()*140,y=ground(x,z),h=rnd()*58+29
 box(pick([0x8a9dab,0xb6c1ce,0xbab8af]),x,y+h/2,z,18,h,19)
 for(let k=3;k<h;k+=4)box(0x4a686f,x,y+k,z+9.58,15,1.36,.14)
 }
}
if(zone===2){
 // Timber railings along the three island crossings.
 for(let [x,z,X,Z] of [[-87.56,333.75,-101.63,374.48],[119.44,324.92,133.94,359.82],[362.92,135.7,387.55,162.68]]){
 let a=Math.atan2(Z-z,X-x),l=Math.hypot(Z-z,X-x)
 box(0xb87b52,(x+X)/2,-28.88,(z+Z)/2,l, .22,4.5,-a)
 for(let s of [-1,1]){
 let dx=-sin(a)*s*2.14,dz=cos(a)*s*2.14
 for(let h of [1,1.81])box(0x8b4833,(x+X)/2+dx,-29+h,(z+Z)/2+dz,l,.2,.22,-a)
 for(let j=0;j<=16;j++){
 let px=x+(X-x)*j/16+dx,pz=z+(Z-z)*j/16+dz
 box(0x803823,px,-27.98,pz,.22,1.87,.22)
 ball(0xffd88e,px,-26.99,pz,.19,.19,.19,null,true)
 }
 }
 }
 for(let i=0;i<155;i++){
 let x=rnd()*1420-220,z=612+80*rnd(),h=21+rnd()*54
 box(pick([0x95acb1,0xd9cbaa,0x9491ad]),x,-29+h/2,z,15,h,16)
 for(let y=2;y<h-2;y+=5)box(0x455881,x,y-29,z-8.1,12,1.3,.15)
 }
 for(let j=0;j<55;j++){
 let x=315+rnd()*177,z=213+rnd()*47
 if(x+z<567||x+z>666)continue
 cyl(0x6a493b,x,-26,z,.26,6)
 ball(pick([0x7fa54a,0xcc7f36,0x599155]),x,-23,z,2.8,3,2.8)
 }

 // Island pavilions and architectural lighting use compressed decorative heights.
 for(let [x,z,r,h,c] of [[608,-188,31,25,0x6eeeff],[600,-282,19,19,0xee86fa],[701,-274,31,23,0xffbb70]]){
 let y=ground(x,z)
 cyl(0x2b5077,x,y+h/2,z,r*.81,h,1.23,28)
 for(let k=0;k<8;k++)cyl(c,x,y+k*h/8+.6,z,r*(.84+.024*k),.38,1,28,null,true)
 for(let j=0;j<24;j++){let a=2*pi*j/24;box(0xebdbd4,x+sin(a)*r*.916,y+h*.51,z+cos(a)*r*.916,.54,h*1.06,.48,a,0,-.17)}
 ball(0x639dbc,x,y+h,z,r,4,r)
 for(let k=0;k<85;k++)box(c,x+(rnd()-.5)*r*1.6,y+.116,z+r+56*rnd(),.4+rnd()*3,.02,.17,0,0,0,null,true)
 }
 for(let j=0;j<750;j++){
 let x=rnd()*1110-170,z=rnd()*600-460
 if(z>328-.62*x||z>70&&x<445)continue
 box(pick([0x88d3db,0xbfe1e4,0x6ebbc7]),x,-28.89,z,1.2+5*rnd(),.016,.3)
 }
 for(let j=0;j<30;j++){
 let z=53-j*20,x=945+.38*z,y=ground(x,z)
 box(0x687586,x,y+15,z,24,2,21.7,.363)
 box(0x52697e,x,y+5,z,11,1.33,21.7,.363)
 for(let side of [-1,1]){
 box(0xffd694,x+11.2*side,y+16,z-4.22*side,.46,.72,21.7,.363,0,0,null,true)
 box(0x85807c,x+side*4,y+6,z,3,17,4,.363)
 }
 }
 for(let i=0;i<66;i++){
 let z=-259-3.52*i,x=945+.38*z-11.5,y=ground(x,z)+14.8,col=[0xff98bb,0xffac74,0xfff398,0x77ffba,0x74dcfa,0x9290ff,0xe89dff][Math.floor(i/6)%7]
 let h=12+6*sin(i*.26),l=26+7*sin(i*.24)
 let f=t=>v(x-l*t,y+h*t*(1-t)-14.6*t*t,z+l*.38*t)
 for(let q=0;q<9;q++){let a=f(q/9),b=f((q+1)/9),o=new T.Object3D()
 o.position.copy(a).lerp(b,.5);o.scale.set(.29,a.distanceTo(b)+.08,.29);o.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize());o.updateMatrix()
 let k='jet';if(!batch.has(k))batch.set(k,{g:cube,lit:true,arr:[]});batch.get(k).arr.push([o.matrix,col])}
 }
 for(let i=0;i<165;i++){
 let x=rnd()*960+34,z=454+rnd()*118,y=ground(x,z),h=rnd()*83+22
 box(pick([0x8895a8,0xbec5ce,0x92879a]),x,y+h/2,z,18,h,16)
 }
 for(let j=0;j<170;j++){let x=rnd()*215+65,z=293-x*.45+rnd()*24
 ball(pick([0xffd130,0xffea8d,0xf9b548]),x,-28.4,z,1.5,.61,1.21)}
}

 for(let i=0;i<full.total;i+=11.7){
 let a=full.at(i),b=full.at(i+3),av=Math.atan2(b[1]-a[1],b[0]-a[0])
 for(let side of [-1,1]){
 if(i>870&&rnd()<.62)continue
 let x=a[0]-sin(av)*side*(i>888?4.8:6.1),z=a[1]+cos(av)*side*(i>888?4.8:6.1),y=ground(x,z)
 if(stageD.some(d=>Math.abs(i-d)<32)||zone===2&&(i>1650||i>490&&i<575))continue
 if(rnd()<.2){box(0x343e4a,x,y+2.25,z,.105,4.5,.105);ball(0xffe7a1,x,y+4.62,z,.35,.44,.35,null,true);continue}
 let s=.75+rnd()*.51,cl=pick([0xd56d37,0xeca533,0xeabe39,0x9eb14f,0x78a54b])
 box(0x784c30,x,y+s*2.2,z,.46*s,4.4*s,.46*s)
 ball(cl,x,y+s*5,z,2.02*s,2.67*s,2.02*s);ball(cl,x+.95*s,y+4.35*s,z+.63,1.64*s,1.76*s,1.52*s)
 }}
 if(!zone)for(let i=0;i<95;i++){
 let x=rnd()*206+281,z=261+rnd()*156;ball(pick([0x669753,0x97a842,0xe3a33b]),x,ground(x,z)+2,z,2.9,4,2.6)
 }
 if(zone!==2)for(let i=0;i<32;i++){let a=i*pi/16;ball(0x8fa897,390+cos(a)*824,-18,120+sin(a)*800,260,90+rnd()*100,175)}
 flush();person();cityHero=hero;cityLegs=limbs;cityHero.scale.setScalar(1.55)
 let motPaths=ways.filter(([p,k])=>k===2).map(([p])=>polyline(p)).filter(p=>p.total>72)
 for(let k=0;k<Math.min(38,motPaths.length);k++){
 let path=motPaths[k],bus=k%4===0,obj=group(),w=bus?9:4.1,c=bus?0x237bde:pick([0xeb5931,0xf9e8cc,0xf6b936,0x239b7f])
 box(c,0,bus?1.64:1,0,2.15,bus?2.55:1.22,w,0,0,0,obj)
 box(0x314854,0,bus?2.19:1.54,0,2.18,bus?.97:.62,bus?w+.03:2.75,0,0,0,obj)
 box(c,0,bus?2.79:1.89,0,2.13,.18,bus?w:2.86,0,0,0,obj)
 for(let s of [-1,1])for(let j of [-1,1])ball(0x24313e,s, .53,j*w*.34,.25,.45,.45,obj)
 actors.push({obj,path,pace:bus?7:10,shift:rnd()*path.total,car:true})
 }
 for(let k=0;k<26;k++){let obj=group()
 box(pick([0xea673d,0x497b9e,0xebb638,0xb44b73]),0,1.22,0,.64,.84,.42,0,0,0,obj);ball(0xffca8a,0,1.96,0,.33,.34,.34,obj);ball(0x3a3333,0,2.12,0,.35,.24,.37,obj)
 for(let j of [-1,1])box(navy,.19*j,.51,0,.24,.88,.28,0,0,0,obj)
 if(k<5){
 cyl([0xfd7451,0x2fbfb0,0xfdba39][zone],0,2.25,0,.45,.12,1,14,obj)
 box(0x73432d,0,1.38,.3,.58,.65,.3,0,0,0,obj)
 for(let s of [-1,1])ball(0x24212f,s*.117,1.98,-.31,.035,.057,.04,obj)
 obj.scale.setScalar(1.35)
 }
 actors.push({obj,path:full,pace:k<5?0:1.7,shift:k<5?Math.min(full.total-2,stageD[k]+3):k*full.total/26,car:false,npc:k<5})
 }
 const coords=[]
 for(let j=0;j<700;j++)coords.push(rnd()*110-55,rnd()*58-12,rnd()*110-55)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 weatherObj=new T.Points(geo,new T.PointsMaterial({size:.21,color:0xffffff,transparent:true,opacity:.82}));sc.add(weatherObj)
 ;[sc,mat,luminous,batch,hero,limbs,seed,route,night]=state
}
const mapBounds=[-165,-410,1180,1030]
function makeAtlas(){
 if(baseMap)return
 baseMap=document.createElement('canvas');let factor=innerWidth<640?1.3:2;baseMap.width=1180*factor;baseMap.height=1030*factor
 let c=baseMap.getContext('2d');c.scale(factor,factor);c.translate(165,410);c.fillStyle='#f6ecd9';c.fillRect(-165,-410,1180,1030)
 function drawLine(p,color,w=0){
 c.beginPath();p.forEach(([x,z])=>c.lineTo(x,z));if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}}
 if(zone===2)drawLine(mapData.water,'#99d3ec')
 if(zone===1){c.fillStyle='#d8e6c2';c.fillRect(-165,-410,1180,1030)}
 category=3;for(let p of mapData.parks)drawLine(p,'#d6e3ba')
 for(let [p,h,t] of blocks)drawLine(p,['#d4bdab','#b19683','#d1c4b8'][t])
 c.lineJoin='round';c.lineCap='round'
 for(let [p,t] of ways)drawLine(p,t===2?'#b4bdc1':'white',[2.1,5,9][t])
 for(let [a,b] of E)drawLine([N[a],N[b]],'#869992',1.2)
 if(zone)return
 c.fillStyle='#6e5745';c.fillRect(-42,444,50,14);c.fillRect(208,426,12,12)
 c.font='bold 17px sans-serif';c.textAlign='center';c.fillStyle='#6b6654'
 for(let [s,x,y] of [[L(101),12,231],[L(102),390,360],[L(103),323,-241],[L(1),725,-216],[L(104),784,371],[L(105),724,557]])c.fillText(s,x,y)
}
let mapTransform,atlasZoom=1
function atlas(el,big=false,fallback=false){
 if(!el)return
 let w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
 let c=el.getContext('2d'),r=Math.min(2,devicePixelRatio)
 if(el.width!==Math.round(w*r)||el.height!==Math.round(h*r)){el.width=Math.round(w*r);el.height=Math.round(h*r)}
 let s=big?Math.min(w/1140,h/1060)*atlasZoom:fallback?Math.min(w,h)/175:Math.max(w,h)/260
 let a=big&&atlasZoom===1?[378,98]:here
 let ox=w/2-s*a[0],oy=h/2-s*a[1];if(big)mapTransform={s,ox,oy}
 c.setTransform(r,0,0,r,0,0);c.fillStyle='#e1e7d6';c.fillRect(0,0,w,h);c.drawImage(baseMap,ox-165*s,oy-410*s,1180*s,1030*s)
 c.lineCap=c.lineJoin='round'
 function path(line,color,weight){c.beginPath();for(let [x,z] of line)c.lineTo(ox+x*s,oy+z*s);c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
 path(full.points,'#fffaf2',big?8:5);path(full.points,'#dd7232',big?4:2.8)
 if(roadMode==='guide')path([...full.points.filter((p,j)=>full.ds[j]<=dist),here],'#087c70',big?4:3)
 else{path(active.points,'#244a75',5);path(active.points,'#7fdafb',2)}
 const dot=(p,color,radius)=>{c.beginPath();c.arc(ox+p[0]*s,oy+p[1]*s,radius,0,pi*2);c.fillStyle=color;c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke()}
 stages.forEach((id,i)=>{let p=N[id];dot(p,trip.pics[i]?'#007d6e':'#b4512b',big?11:5)
 if(big){c.font='bold 12px sans-serif';c.fillStyle='white';c.textAlign='center';c.fillText(i+1,ox+p[0]*s,oy+p[1]*s+4)}})
 if(roadMode==='free')dot(active.at(active.total),'#2d579c',7)
 dot(here,'#176afb',big?6:7)
 if(fallback){
 c.fillStyle='#17415c';c.textAlign='center';c.font='bold 14px sans-serif'
  
 }
}
function closeTrip(){cityPanel=false;hold=0;pressed={};dragStart=null;$('.veil')?.remove();dirty=true}
const credit='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a> · <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen</a>'
function cityModal(t,cl=''){
 cityPanel=true;hold=0;pressed={};dragStart=null
 ui.insertAdjacentHTML('beforeend','<div class="veil"><div class="paper '+cl+'">'+t+'</div></div>');bind('close',closeTrip)
}
function showMap(){
 atlasZoom=1
 cityModal('<div class="spread"><div><div class="kicker">'+codes[zone]+'　/　'+kilometers()+'</div><h2>'+M('map')+'</h2></div><div class="row"><button class="round" id="zoomMap">2×</button>'+btn('close','round','x',L(41))+'</div></div><canvas id="atlas"></canvas><p id="selection">'+L(107)+'</p><div class="spread micro"><span>● '+L(108)+'</span><button id="export">'+L(109)+' ↓</button></div><div id="mapctrl"><button class="go" id="return">'+L(110)+'</button><button class="go" disabled id="detour">'+L(111)+'</button></div><div class="note">'+credit+'<br>'+L(112)+'</div>','atlasbox')
 let el=$('#atlas'),selected=null
 const render=()=>atlas(el,true)
 render();bind('zoomMap',()=>{atlasZoom=atlasZoom===1?2:1;$('#zoomMap').textContent=atlasZoom===1?'2×':'1×';render()})
 el.onclick=e=>{
 const r=el.getBoundingClientRect(),{s,ox,oy}=mapTransform,p=[(e.clientX-r.left-ox)/s,(e.clientY-r.top-oy)/s]
 let n=0;for(let i=1;i<N.length;i++)if(length2(p,N[i])<length2(p,N[n]))n=i
 selected=buildDetour(n);render()
 let c=el.getContext('2d');c.beginPath();c.arc(ox+N[n][0]*s,oy+N[n][1]*s,9,0,2*pi);c.fillStyle='#2d5278';c.fill();c.strokeStyle='white';c.stroke()
 $('#selection').textContent=''+L(113)+' '+Math.round(selected.total)+' m · '+L(114)+''
 $('#detour').disabled=selected.total<1
 }
 bind('export',()=>{let a=document.createElement('a');a.download=codes[zone]+'-odbl.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(mapData)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)})
 bind('detour',()=>{if(!selected)return;closeTrip();saveTrip();roadMode='free';active=selected;dist=0;running=true;focused=false;angle=tilt=0;saveTrip();paintNav();cityHUD()})
 bind('return',()=>{closeTrip();resumeGuide()})
}
function buildDetour(n){
 // Connect the current point to one end of its segment, staying on the mapped links.
 let j=active.ds.findIndex(d=>d>=dist)
 if(j<0)j=active.points.length-1
 let options=[]
 for(let i of [j-1,j]){
 let pt=active.points[i],id=N.indexOf(pt)
 if(id<0)continue
 let seq=shortest(id,n).map(t=>N[t]);if(length2(here,pt)>.001)seq.unshift(here)
 options.push(polyline(seq))}
 if(!options.length&&N.indexOf(active.points[1])>=0){let seq=shortest(N.indexOf(active.points[1]),n).map(j=>N[j]);return polyline([here,...seq])}
 if(!options.length){let id=N.reduce((k,a,i)=>length2(here,a)<length2(here,N[k])?i:k,0);return polyline([here,...shortest(id,n).map(t=>N[t])])}
 return options.sort((a,b)=>a.total-b.total)[0]
}
function resumeGuide(){
 if(roadMode==='guide'){running=!focused&&target<5;cityHUD();return}
 const id=stages[Math.min(4,target)]
 let back=buildDetour(id)
 if(back.total<1){connectGuide();return}
 active=back;dist=0;roadMode='return';focused=false;running=true;angle=tilt=0;paintNav();cityHUD()
}
function connectGuide(){roadMode='guide';active=full;dist=stageD[Math.min(target,4)];here=full.at(dist);running=false;focused=target<5;paintNav();cityHUD();saveTrip()}
function paintNav(){
 if(!gl)return
 if(navMesh){cityScene.remove(navMesh);navMesh.geometry.dispose();navMesh.material.dispose()}
 let pos=[]
 for(let d=0;d<active.total;d+=2.4){
 let a=active.at(d),b=active.at(Math.min(active.total,d+1.5)),th=Math.atan2(b[1]-a[1],b[0]-a[0])
 for(let s of [-1,1])for(let [u,w] of [[0,.67],[.97,0],[.12,.12]]){
 let x=a[0]+cos(th)*u-s*sin(th)*w,z=a[1]+sin(th)*u+s*cos(th)*w;pos.push(x,ground(x,z)+.54,z)
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 navMesh=new T.Mesh(g,new T.MeshBasicMaterial({color:roadMode==='guide'?0xff952b:0x1fc8ff,side:T.DoubleSide}));cityScene.add(navMesh)
}
function saveTrip(){
 if(!cityMode)return
 if(roadMode==='guide')trip.d=dist
 trip.target=target;trip.sky=skyMode;trip.time=timeOfDay
 tripSaved=persist(zone,trip)
}
function openCity(reset=false){
 remember('c'+zone)
 clean();mode='city';cityMode=true;cityPanel=false;document.body.className='play tour';makeAtlas();buildWorld()
 trip=readTrip();target=reset?0:trip.target;roadMode='guide';active=full;dist=reset?0:clamp(trip.d,0,stageD[Math.min(4,target)])
 here=full.at(dist);running=false;speed=1;hold=0;timeOfDay=trip.time||0;skyMode=trip.sky||0;angle=tilt=0;cityCam=1;dragStart=null
 focused=target<5&&Math.abs(dist-stageD[target])<.1
 heading=0;dirty=true;lastWrite=-1;cityHUD();paintNav();lightCity()
}
function exitCity(){saveTrip();cityMode=false;cityPanel=false;running=false;hold=0;dragStart=null;home(0)}
function cityHUD(){
 const off=roadMode!=='guide',ready=focused&&!off&&target<5
 ui.innerHTML=(soft?'<canvas id="fallback"></canvas>':'')+'<div class="top"><div class="place glass"><small id="stage"></small><strong id="dest"></strong><div class="track"><i id="prog"></i></div></div><div class="row triptools">'+(soft?'':btn('persp','round','eye',L(115)))+btn('guide','round','help',L(116))+btn('journal','round','book',L(117))+btn('leave','round','home',L(118))+'</div></div>'+
 '<button id="mini" class="glass" aria-label="'+L(119)+'"><canvas id="miniMap"></canvas><span>'+icon('pin')+' '+L(120)+'</span></button><div id="modes"><button class="pill" id="day"></button><button class="pill" id="climate"></button></div>'+
 '<div class="tripbottom">'+(ready?'<button id="meet" class="pill">'+(trip.stamp?'✓ '+M('name'+zone):'◉ '+M('guide'))+'</button>':'')+'<div class="distance"  id="distance"></div><div class="tctrl">'+(ready?'<button id="take" class="go">'+icon('cam')+' '+(target===0?L(121):L(77))+'</button>':target===5&&!off?'<button class="go" id="finish">'+L(122)+'</button>':'<button id="reverse" class="round" title="'+L(123)+'">◀</button><button id="pace" class="pill">1×</button><button id="move" class="go"></button><button id="forward" class="round" title="'+L(124)+'">▶</button>')+'</div></div><div id="attrib">'+credit+'</div>'
 bind('meet',conversation);bind('mini',showMap);bind('leave',exitCity);bind('guide',cityHelp);bind('journal',journal);bind('finish',journal);bind('take',takePic)
 bind('persp',()=>{cityCam=(cityCam+1)%3;angle=tilt=0;toast([L(125),L(126),L(61)][cityCam]);dirty=true})
 bind('day',()=>{timeOfDay=(timeOfDay+1)%3;lightCity();saveTrip()})
 bind('climate',()=>{skyMode=(skyMode+1)%3;lightCity();saveTrip()})
 bind('pace',()=>{speed=speed===1?2:speed===2?3:1;$('#pace').textContent=speed+'×'})
 bind('move',()=>{if(roadMode==='free'&&dist>=active.total-.01){resumeGuide();return}running=!running;hold=0;angle=tilt=0;cityReadout()})
 for(let id of ['forward','reverse']){
 let el=$('#'+id);if(!el)continue
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);hold=id==='reverse'?-1:1;running=false;cityReadout()}
 el.onlostpointercapture=()=>{hold=0}
 }
 lightCity();cityReadout();dirty=true
}
function cityReadout(){
 if(!$('#stage'))return
 let guide=roadMode==='guide',limit=guide?stageD[Math.min(4,target)]:active.total,remaining=Math.max(0,limit-dist)
 $('#stage').textContent=guide?(target===5?M('done'):''+region()+'　'+(target+1)+' / 5　·　'+Math.round(dist)+' m'):(roadMode==='return'?L(129):L(130))
 $('#dest').textContent=guide?(target===5?names[4]:names[target]):roadMode==='return'?names[Math.min(target,4)]:remaining<.01?L(131):L(132)
 $('#prog').style.width=100*dist/Math.max(1,active.total)+'%'
 $('#distance').textContent=target===5&&guide?kilometers()+' '+L(133)+'':focused&&guide?(soft?L(134):L(135)):remaining<.01?L(136):''+L(137)+' '+Math.ceil(remaining)+' m　·　'+(soft?'2D '+L(138)+'':(''+L(139)+' '+Math.round(ground(...here)+35)+' m'))
 if($('#move'))$('#move').textContent=remaining<.01?L(140):running?L(141):L(63)
 if($('#pace'))$('#pace').textContent=speed+'×'
 atlas($('#miniMap'));if(soft)atlas($('#fallback'),false,true)
}
function cityHelp(){
 cityModal(chooseLanguage()+'<div class="spread"><h2>'+M('help')+'</h2>'+btn('close','round','x',L(41))+'</div><h3>'+L(143)+'</h3><p>'+L(144)+'</p><h3>'+L(145)+'</h3><p>'+L(146)+'</p><h3>'+L(147)+'</h3><p>'+(soft?L(148):L(149))+'</p><div class="note">W/S '+L(150)+'<br>'+M('disclaimer')+'<br>SRTM data courtesy of the U.S. Geological Survey.<br>'+credit+'</div>')
}
function journal(){
 cityModal('<div class="spread"><div><div class="kicker">SEOUL　/　'+codes[zone]+'</div><h2>'+(target===5?''+M('done')+'!':L(153))+'</h2></div>'+btn('close','round','x',L(41))+'</div>'+
 names.map((n,i)=>'<div class="jitem">'+(validPhoto(trip.pics[i])?'<img alt="" src="'+trip.pics[i]+'">':'<div>'+icon('cam')+'</div>')+'<section><b>'+n+'</b><br><small>'+Math.round(stageD[i])+' m　'+(validPhoto(trip.pics[i])?L(154):L(155))+'</small></section>'+(validPhoto(trip.pics[i])?btn('p'+i,'round','save',L(58)):'')+'</div>').join('')+'<p class="note">'+(tripSaved?L(156):L(157))+' '+L(158)+'</p>'+metroButton()+'<button class="go" id="again">'+M('restart')+'</button>')
 bind('enterCity',metro);bind('again',()=>openCity(true));stages.forEach((n,i)=>bind('p'+i,()=>download(20+zone*5+i,trip.pics[i])))
}
function validPhoto(s){return typeof s==='string'&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s)}
function lightCity(){
 if(soft){$('#modes').style.display='none';dirty=true;return}
 if($('#day'))$('#day').textContent=['☀　'+L(160)+'','◒　'+L(161)+'','☾　'+L(162)+''][timeOfDay]
 if($('#climate'))$('#climate').textContent=[L(163),L(164),L(165)][skyMode]
 let hue=skyMode&&timeOfDay===0?0xadbecd:[0xc5e4ec,0xffc6a3,0x20335b][timeOfDay]
 cityScene.background?.dispose?.()
 if(gl){
 const dome=document.createElement('canvas');dome.width=256;dome.height=512
 const q=dome.getContext('2d'),ramp=q.createLinearGradient(0,0,0,320)
 const tones=(skyMode?['#607386','#94a6b2']: [['#2465a1','#88bce3'],['#374f80','#ee9a73'],['#070f22','#23365a']][timeOfDay])
 ramp.addColorStop(0,tones[0]);ramp.addColorStop(.55,tones[1]);ramp.addColorStop(1,'#'+hue.toString(16).padStart(6,'0'))
 q.fillStyle=ramp;q.fillRect(0,0,256,512)
 const skyTexture=new T.CanvasTexture(dome);skyTexture.colorSpace=T.SRGBColorSpace
 cityScene.background=skyTexture;keyLight.userData.refresh=true
 }else cityScene.background=new T.Color(hue)
 cityScene.fog=new T.Fog(hue,skyMode?48:zone?144:72,skyMode?225:zone?500:336)
 for(let [attr,lit,day] of windowBuffers){
 let a=attr.array
 for(let i=0;i<lit.length;i++){
 let color=timeOfDay===2?[3.5,1.38,.18]:timeOfDay===1?[1.1,.51,.15]:day[i]
 for(let k=0;k<6;k++)a.set(color,lit[i]+3*k)
 }
 attr.needsUpdate=true
 }
 hemi.intensity=[1.81,1.48,1.05][timeOfDay];hemi.color.set([0xfffaef,0xfab9bc,0x94adff][timeOfDay])
 keyLight.intensity=[1.82,2.14,1.04][timeOfDay]*(skyMode?.69:1);keyLight.color.set([0xffebc9,0xffab65,0x92adff][timeOfDay])
 if(weatherObj){weatherObj.visible=!!skyMode;weatherObj.material.size=skyMode===1?.16:.31}
 dirty=true
}
function focusOn(p){
 let d=clamp(dist,0,active.total),a=active.at(Math.max(0,d-3)),b=active.at(Math.min(active.total,d+9))
 if(focused&&target<5){
 const focal=[[[-16,451],[214,432],[350,110],[454,4],[582,-249]],[[253,4],[368,0],[645,-270],[837,215],[894,303]],[[216,171],[-102,375],[245,122],[810,-325],[624,-201]]][zone][target]
 return Math.atan2(focal[0]-p[0],p[1]-focal[1])
 }
 return Math.atan2(b[0]-a[0],a[1]-b[1])
}
function cityDraw(dt,force=false){
 if(!gl){if(force)atlas($('#fallback'),false,true);return}
 const t=cityClock,p=here,y=ground(...p)
 let desired=focusOn(p),moving=(hold||running)&&!cityPanel
 if(force)heading=desired
 heading+=Math.atan2(sin(desired-heading),cos(desired-heading))*(1-Math.exp(-dt*5))
 let yaw=heading+angle
 let close=focused&&target<5&&cityCam===0
 let d=close?[9,11,1,4,10][target]:[25,5.75,0][cityCam]
 let eye=close?[10,9,8,11,29][target]:[37,3.06,1.48][cityCam]
 let pitch=close?[.027,-.067,-.047,-.38,-.71][target]:[-.927,d<3?-.075:-.293,.062][cityCam]
 if(close&&zone===1){d=[13,18,15,13,112][target];eye=[21,18,28,13,26][target];pitch=[-.33,-.26,-.42,-.29,.186][target]}
 if(close&&zone===2){d=[48,12,21,31,29][target];eye=[80,12,50,28,25][target];pitch=[-.54,-.28,-.34,-.13,-.157][target]}
 if(!close&&cityCam===0&&innerWidth<innerHeight){d=23;eye=40}
 if(!close&&cityCam===1){let fit=safeOffset(p,y,d,yaw,eye);if(fit<d){d=fit;eye=1.83+d*.24}}
 const cameraAt=geoVec(p,.43)
 worldCam.position.copy(cameraAt).add(v(-sin(yaw)*d,eye,cos(yaw)*d))
 worldCam.rotation.set(pitch+tilt,-yaw,0,'YXZ')
 worldCam.aspect=innerWidth/innerHeight;worldCam.fov=close?(zone===1&&target===4?66:57):cityCam===2?68:52;worldCam.updateProjectionMatrix()
 cityHero.position.copy(cameraAt);cityHero.rotation.y=-desired;cityHero.scale.setScalar(cityCam===0?2.46:1.04);cityHero.visible=cityCam!==2&&!focused&&d>2.8
 cityHero.userData.stride(cityCam===0?cityClock*9:dist*4.08, moving?1:0)
 navMesh.visible=!focused&&target<5||roadMode!=='guide'
 for(let {path,obj,pace,shift,car,npc} of actors){
 let j=(t*pace+shift)%path.total,a=path.at(j),b=path.at(Math.min(path.total,j+.25))
 obj.visible=length2(a,p)<128;if(!obj.visible)continue
 let ang=Math.atan2(b[0]-a[0],a[1]-b[1]),side=car?2.3:1.25
 obj.position.copy(geoVec([a[0]+cos(ang)*side,a[1]+sin(ang)*side],.29));obj.rotation.y=npc?-ang+pi:-ang
 if(!car)obj.position.y+=.065*Math.abs(sin(t*6))
 }
 if(weatherObj.visible){
 weatherObj.position.copy(cameraAt);let pos=weatherObj.geometry.attributes.position
 for(let i=0;i<pos.count;i++){let y=pos.getY(i)-dt*(skyMode===1?35:4.2);pos.setY(i,y<-6?55:y)}
 pos.needsUpdate=true
 }
 // Update the fixed sun shadow only when the walker leaves the central patch.
 if(force||keyLight.target.position.distanceToSquared(cameraAt)>625||keyLight.userData.refresh){
  keyLight.target.position.copy(cameraAt)
  keyLight.position.copy(cameraAt).add(v(-68,timeOfDay===1?57:116,44))
  keyLight.userData.refresh=false;gl.shadowMap.needsUpdate=true
 }
 drawWithBudget(cityScene,worldCam,()=>gl.render(cityScene,worldCam))
}
function cityTick(dt,t){
 if(cityPanel)return
 cityClock+=dt
 let dir=hold||(running?1:0)
 if(dir&&!focused&&!(target>=5&&roadMode==='guide')){
 let max=roadMode==='guide'?stageD[target]:active.total
 dist=clamp(dist+dt*dir*speed*(cityCam===0||soft?(running?12:7):1.83),0,max)
 here=active.at(dist)
 if(dist>=max-.001&&dir>0){
 running=false;hold=0;angle=tilt=0;cityCam=0
 if(roadMode==='return'){connectGuide()}
 else{focused=roadMode==='guide';saveTrip();cityHUD()}
 heading=focusOn(here)
 }
 if(Math.abs(lastWrite-dist)>10){saveTrip();lastWrite=dist}
 }
 if(dirty||t-renderTime>(soft?80:32)){
 if(dirty||t-lastPose>112){cityReadout();lastPose=t}
 cityDraw(dt);dirty=false;renderTime=t
 }
}
function takePic(){
 if(!focused||target>=5||cityPanel)return
 let i=target;cityDraw(0,true)
 let shot=document.createElement('canvas'),src=gl?cv:$('#fallback')
 shot.width=innerWidth<innerHeight?570:870;shot.height=innerWidth<innerHeight?720:540
 let q=shot.getContext('2d'),w=shot.width,h=shot.height-68
 let k=Math.max(w/src.width,h/src.height)
 q.drawImage(src,(w-src.width*k)/2,(h-src.height*k)/2,src.width*k,src.height*k)
 q.fillStyle='#fff9ed';q.fillRect(0,h,w,68);q.fillStyle='#1b3742';q.font='bold 22px sans-serif';q.fillText(names[i],16,h+28,w-32)
 q.font='13px sans-serif';q.fillText('PLOMUS  /  '+codes[zone]+'    '+Math.round(stageD[i])+' m     © OpenStreetMap contributors · ODbL · Mapzen',16,h+52)
 const url=shot.toDataURL('image/jpeg',.86)
 trip.pics[i]=url;target++;focused=false;running=false;saveTrip()
 cityModal('<div class="kicker">'+codes[zone]+'　'+target+' / 5　·　'+(target===5?L(166):L(167))+'</div><h2>'+names[i]+'</h2><img src="'+url+'" alt="'+region()+'"><p>'+notes[i]+'</p><button id="continue" class="go">'+(target===5?L(122):L(169))+icon('go')+'</button><div class="row sub"><button id="saveCity">'+icon('save')+''+L(58)+'</button><button id="stayCity">'+L(170)+'</button></div>')
 bind('saveCity',()=>download(20+zone*5+i,url))
 function leavePic(go){closeTrip();cityCam=0;angle=tilt=0;heading=focusOn(here);running=go&&target<5;cityHUD();if(go&&target===5)journal()}
 bind('continue',()=>leavePic(true));bind('stayCity',()=>leavePic(false))
}
function cityKey(e){
 if(!cityMode)return
 if(e.code==='Escape'){if(cityPanel){if($('#stayCity'))$('#stayCity').click();else closeTrip()}else exitCity();return}
 if(cityPanel||e.repeat)return
 const choice={KeyF:'move',KeyV:'persp',KeyM:'mini',Space:'take'}
 if(choice[e.code]){e.preventDefault();$('#'+choice[e.code])?.click();return}
 if(['KeyS','ArrowDown','KeyW','ArrowUp'].includes(e.code)){hold=['KeyW','ArrowUp'].includes(e.code)?1:-1;running=false}
 if(e.code==='ArrowRight'||e.code==='KeyD')angle+=.24
 if(e.code==='ArrowLeft'||e.code==='KeyA')angle-=.24
}
ui.addEventListener('pointerdown',e=>{if(!cityMode||cityPanel||e.target.closest('a,button,.veil'))return;dragStart=[e.clientX,e.clientY,angle,tilt];ui.setPointerCapture(e.pointerId)})
ui.addEventListener('pointermove',e=>{if(cityMode&&dragStart&&!cityPanel){angle=dragStart[2]-(e.clientX-dragStart[0])*.007;tilt=clamp(dragStart[3]+(e.clientY-dragStart[1])*.004,-.51,.46);dirty=true}})
ui.addEventListener('lostpointercapture',()=>dragStart=null)
window.addEventListener('keyup',e=>{if(['KeyW','KeyS','ArrowDown','ArrowUp'].includes(e.code))hold=0})
window.addEventListener('pagehide',saveTrip)
window.addEventListener('blur',()=>{if(cityMode){hold=0;running=false;saveTrip()}})
window.addEventListener('resize',()=>{if(cityMode&&$('#atlas'))atlas($('#atlas'),true)})

function chooseLanguage(){
 return '<div class="langs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9.4"/><ellipse cx="12" cy="12" rx="4" ry="9.4"/><path d="M3 12h18"/></svg><select aria-label="Language · 언어 · 言語 · 语言" class="lang">'+locales.map((tag,i)=>'<option value="'+tag+'" '+(language===tag?'selected':'')+'>'+nativeNames[i]+'</option>').join('')+'</select></div>'
}
function switchTo(code){
 if(!locales.includes(code))return
 language=code;li=locales.indexOf(code);try{localStorage.setItem(langKey,code)}catch{}
 docLang();loadNames();renameRoute()
 if(baseMap){baseMap.width=0;baseMap.height=0;baseMap=null}
 signTextures.forEach(([tex,p],i)=>{p.fillStyle='#163850';p.fillRect(19,0,749,160);p.fillStyle='#fff6d4';p.fillText(i===0?L(99):L(100)+'  →',392,109,700);tex.needsUpdate=true})
 if(cityMode){
  saveTrip();closeTrip();makeAtlas();cityHUD();cityHelp()
 }else if(mode==='mission'){
  closeModal();missionHUD();$('#mhelp').click()
 }else if(overlay){
  closeModal()
  if(mode==='walk'){renderWalk();hudTime=0}else if(mode==='shot')renderShot();else home(route)
  help()
 }else home(route)
 dirty=true
}
ui.addEventListener('change',e=>{if(e.target.matches('select.lang'))switchTo(e.target.value)})

// Transfer locally, with a separate preview before merging two journals.
const fileType='plomus.walks.3'
function transferUI(){
 return mode==='home'?'<div class="carry"><button id="backup">'+icon('save')+L(173)+'</button><button id="recover">'+L(174)+'</button><input type="file" id="fileIn" hidden accept=".json,application/json"></div><div role="status" class="carryInfo" id="fileInfo"></div>':''
}
async function photoCheck(p,city){
 if(!validPhoto(p)||p.length>700000||!p.startsWith('data:image/jpeg;base64,/9j/'))throw Error()
 let img=new Image();img.src=p;await img.decode()
 if(!(city?['570x720','870x540']:['540x399','540x720']).includes(img.naturalWidth+'x'+img.naturalHeight))throw Error()
 return p
}
async function unpack(f){
 if(!f||f.size>21000000)throw Error()
 const x=JSON.parse(await f.text()),items=x.items
 if(!Array.isArray(items)||items.length!==12)throw Error()
 const cities=x.format==='plomus.walks.1'?[x.trip,...[1,2].map(i=>({pics:[],target:0,d:0,time:i===2?1:0,sky:0}))]:[fileType,'plomus.walks.2'].includes(x.format)?x.cities:null
 if(!Array.isArray(cities)||cities.length!==3)throw Error()
 const cleanItems={},result=[]
 for(let i=0;i<12;i++){
  let o=items[i];if(o===null)continue
  if(![1,2,3].includes(o.score))throw Error()
  cleanItems[i]={score:o.score,pic:await photoCheck(o.pic,false)}
 }
 for(let [i,t] of cities.entries()){
  if(!Array.isArray(t.pics)||t.pics.length>5||!Number.isInteger(t.target)||t.target<0||t.target>t.pics.length||![0,1,2].includes(t.time)||![0,1,2].includes(t.sky)||!Number.isFinite(t.d)||t.d<0||t.d>tracks[i].stops[Math.min(4,t.target)]+.01||(t.target===5&&Math.abs(t.d-tracks[i].line.total)>.01))throw Error()
  const pics=[];for(let p of t.pics)pics.push(await photoCheck(p,true))
  result.push({target:t.target,d:t.d,sky:t.sky,time:t.time,pics,stamp:t.stamp===true})
 }
 if(x.format===fileType&&!checkExtra(x.extra))throw Error()
 return {items:cleanItems,cities:result,extra:x.format===fileType?x.extra:null}
}
function mergeRoute(current,incoming){
 const later=incoming.target>current.target||(incoming.target===current.target&&incoming.d>current.d)
 const next={...(later?incoming:current),pics:incoming.pics.slice(),stamp:!!(current.stamp||incoming.stamp)}
 current.pics.forEach((p,i)=>next.pics[i]=p)
 return next
}
function transferButtons(){
 if(!$('#fileIn'))return
 const file=$('#fileIn'),msg=$('#fileInfo')
 bind('backup',()=>{
  const data={format:fileType,extra:extraRecord(),items:stops.map((_,i)=>records[i]||null),cities:maps.map((_,i)=>readTrip(i))}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='Seoul-Walks-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
 bind('recover',()=>file.click())
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return
  msg.textContent=L(175);$('#recover').disabled=true
  try{
   const fresh=await unpack(f)
   if(!file.isConnected)return
   const current=maps.map((_,i)=>readTrip(i)),next=current.map((r,i)=>mergeRoute(r,fresh.cities[i]))
   const total=a=>a.reduce((n,t)=>n+t.target,0)
   let combined={...records}
   for(let [i,o] of Object.entries(fresh.items))if(!combined[i]||o.score>combined[i].score)combined[i]=o
   closeModal()
   modal('<div class="spread"><h2>'+L(176)+'</h2>'+btn('close','round','x',L(41))+'</div><p>'+L(177)+'</p><h3>'+L(27)+'　'+count()+' → '+Object.keys(combined).length+' / 12</h3><h3>'+L(153)+'　'+total(current)+' → '+total(next)+' / 15</h3>'+(fresh.extra?'<h3>'+T5('quest')+'　'+score5()+' → '+milestones.reduce((n,t,i)=>n+Math.max(t,fresh.extra.steps[i]),0)+' / 9</h3>':'')+'<p>'+M('merge')+'</p><button class="go" id="applyFile">'+L(179)+'</button>')
   bind('applyFile',()=>{
    records=combined;store();trip=next[zone];tripSaved=next.map((t,i)=>persist(i,t)).every(Boolean)
    if(fresh.extra){milestones=mergeSteps(milestones,fresh.extra.steps);wear(fresh.extra.suit===3&&!victory()?0:fresh.extra.suit)}
    closeModal();home(route)
    modal('<div class="spread"><h2>'+L(180)+'</h2>'+btn('close','round','x',L(41))+'</div><p>'+(tripSaved&&canSave&&recordable?L(181):L(182))+'</p><button class="go" id="ok">'+L(50)+'</button>')
    bind('ok',closeModal)
   })
  }catch{msg.textContent=L(183)}
  finally{if(file.isConnected)$('#recover').disabled=false}
 }
}

// Three original miniature scenes. Dimensions are game units.
const neon=(c,x,y,z,w,h,d,r=0)=>box(c,x,y,z,w,h,d,r,0,0,null,true)
function label3D(txt,x,y,z,w,h,shade,ink,angle=0){
 if(soft){neon(shade,x,y,z,w,h,.05,angle);for(let j=-1;j<=1;j++)neon(ink,x+cos(angle)*w*j*.27+sin(angle)*.05,y,z-sin(angle)*j*w*.27+cos(angle)*.05,.18*w,.45*h,.03,angle);return}
 const c=document.createElement('canvas');c.width=512;c.height=144
 let p=c.getContext('2d');p.fillStyle='#'+shade.toString(16).padStart(6,'0');p.fillRect(0,0,512,144);p.fillStyle=p.strokeStyle='#'+ink.toString(16).padStart(6,'0')
 p.lineWidth=5;p.strokeRect(8,8,496,128);p.textAlign='center';p.font='bold 85px sans-serif';p.fillText(txt,256,102,466)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 let l=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));l.position.set(x,y,z);l.rotation.y=angle;sc.add(l)
}
function throneHall(){
 box(0xd9c9ae,0,-.21,7,90,.4,90)
 for(let k=0;k<13;k++)ball(0x6b9b7b,k*7-42,-7,-39,16,rnd()*14+14,16)
 for(let j=-3;j<=3;j++)for(let k=0;k<15;k++)box(pick([0xe9ddca,0xdccab7,0xdacdb8]),j*1.19,0,9+k*1.86,1.16,.07,1.82)
 for(const s of [-1,1]){
  for(let k=0;k<8;k++){let z=11+k*3.2,x=s*4.1
   box(0xc1b7a4,x,.58,z,.62,1.16,.37);ball(0xd4c8b3,x,1.12,z,.34,.21,.21);box(0x746f65,x,.8,z+.2,.13,.41,.025)}
  for(let k=0;k<5;k++)tree(13*s,8+k*6,0,1.18)
  box(red,s*8,3.8,-3,.38,7.6,22)
  for(let j=0;j<5;j++){
   let z=7-j*5
   for(let x of [s*3.75,s*7.71]){
    cyl(0xb33325,x,3.26,z,.34,6.6,.86,12);cyl(0xeee1cd,x,.23,z,.53,.46)
    for(let k=0;k<3;k++)box([0x2a8870,0xffae41,red][k],x,5.84+k*.28,z,1.05+.42*k,.26,1.06+.23*k)
   }
   for(let a=0;a<3;a++)box([red,jade,gold][a],0,6.73+a*.25,z,16.6,.26,.57)
   if(j<4){box(0xfbe3ae,7.73*s,3.1,z-2.5,.14,4.77,4.8)
    for(let a=0;a<12;a++)box(0x93482a,7.62*s,3.1,z-a*.42,.11,4.86,.082)
    for(let a=0;a<4;a++)box(red,7.58*s,1.36+a,z-2.5,.1,.09,5)
    cyl(gold,2.84*s,5.96,z,.027,1.58);ball(0xffc05c,s*2.84,5.17,z,.32,.47,.32,null,true)
   }
  }
 }
 box(0x996144,0,0,-3,16,.135,22)
 for(let j=0;j<=16;j++)box(0x74432d,j-8,.071,-3,.03,.015,22)
 box(0xb22d27,0,.075,-3,3,.02,22)
 for(let x of [-1.4,1.4])box(gold,x,.089,-3,.05,.02,22)
 box(0x184e43,0,7.75,-3,16,.36,22)
 for(let i=-3;i<=3;i++)for(let j=0;j<8;j++){let x=i*2.2,z=6-j*2.45
 box(0xad5b39,x,7.51,z,2.13,.14,2.21);box(0x18715b,x,7.4,z,1.94,.1,1.96);cyl(0xf0b548,x,7.28,z,.69,.17,1,8)}
 roof(0,7.51,-3,21,25,2.4);hall(0,8.67,-3,14,16,3.2,7);roof(0,11.9,-3,18,19,2.3)
 label3D('勤政殿',0,6.45,8.14,3.04,.99,0x132d36,0xfcd15e)
 box(0x702e24,0,3.6,-13.3,16,7.2,.38);box(0x174871,0,3.5,-12.94,10,5.8,.28)
 for(let i=-2;i<=2;i++){let h=2.6+(2-Math.abs(i))*.79
 cyl(0x277a65,i*1.8,h/2+.5,-12.62,1.56,h,.06,7)}
 for(let x of [-3.2,3.2])ball(x<0?0xff5638:0xfff6ce,x,5,-12.4,.62,.62,.11,null,true)
 for(let j=0;j<4;j++)box(0x973224,0,.2+j*.24,-10,7-j*.59,.29,4.6-j*.62)
 box(0x751513,0,1.92,-10.7,2.4,2,.24);box(0xbb291c,0,1.42,-10.1,2.55,.76,1.46)
 for(let s of [-1,1]){box(gold,s*1.16,2.14,-10,.2,.24,1.49);cyl(gold,s*1.16,2,-9.4,.1,.62);ball(gold,s*1.16,2.41,-9.4,.18,.18,.18)}
 cyl(gold,0,2.5,-10.52,.33,.16);neon(0xffd881,0,3,-10.7,2.6,.12,.36)
}
function districtLights(){
 const tones=[0xff6586,0x57f6e4,0xffb73b,0x92a1ff]
 box(0x454361,0,-.2,9,38,.38,92)
 for(let j=-4;j<=4;j++)box(0xa1968b,j*1.2,0,8,.044,.02,62)
 for(let j=0;j<30;j++)box(0x686578,0,0,35-2*j,11,.03,.044)
 for(let s of [-1,1])for(let j=0;j<9;j++){
  let z=35-7*j,x=s*9.3,h=9+rnd()*14,c=tones[(j+(s>0?0:1))%4]
  box(pick([0x28426b,0x73425a,0x514f82,0x34596c]),x,h/2,z,7,h,6.96)
  for(let y=6;y<h-1;y+=2.77)for(let k=-1;k<=1;k++)neon(pick([0xffbd73,0x96c4cd,0x414365]),5.75*s,y,z+k*1.89,.1,1.45,1.24)
  neon(c,5.54*s,3.81,z,.15,.13,6.8)
  label3D(['명동','오늘','달빛','서울','다방','별밤'][j%6],5.45*s,2.9,z,5.48,1.4,0x192243,c,-s*pi/2)
  for(let k=-2;k<=2;k++)box(0x986056,5.56*s,1.13,z+k*1.34,.18,2.21,.12)
  neon(0xffcd87,5.72*s,1.02,z,.09,2,6.8)
  if(j%2){neon(c,5*s,6.15,z,1.3,3.82,.3);for(let l=0;l<3;l++)neon(0x132544,5*s,5+l*1.1,z+.18,.74,.69,.1)}
  if(s>0){
   box(navy,0,5.16,z,11,.056,.076)
   for(let a=-4;a<=4;a++){ball(a%2?0xffac56:0xff556d,a,4.84,z,.21,.3,.21,null,true);cyl(navy,a,4.53,z,.09,.1)}
  }
 }
 for(let j=0;j<3;j++){
  let s=j===1?1:-1,z=17-j*12,x=s*3.35,c=[0xf59a38,0xf24858,0x16bda6][j]
  box(0x82392e,x,.6,z,3.3,1.2,1.5);neon(0xffdb86,x,1.26,z,3.5,.11,1.65)
  for(let a of [-1,1])box(navy,x+1.54*a,1.89,z,.08,3.78,.09)
  for(let i=-4;i<=4;i++)box(i%2?c:cream,x+i*.4,3.34,z,.4,.25,2.6,0,0,.21)
  label3D(['호떡','떡볶이','붕어빵'][j],x,2.75,z+1.38,3.15,.8,0x281733,c)
  for(let k=-2;k<=2;k++){
   if(j===0)cyl(0xe49d33,x+k*.6,1.4,z,.27,.14,1,12,null,true)
   if(j===1)for(let a=-2;a<=2;a++)neon(0xff572b,x+k*.57,1.39,z+a*.23,.48,.14,.16)
   if(j===2){ball(0xe9a83f,x+k*.57,1.49,z,.23,.175,.4);box(0xb76a22,x+k*.57,1.49,z-.4,.36,.13,.21)}
  }
  for(let a=0;a<18;a++)neon(c,(rnd()-.5)*2+x,.039,z+.9+rnd()*2,.05+rnd()*.33,.012,.055)
 }
 label3D('MYEONGDONG',0,5,-21,12,2.1,0x14355a,0xffc76e)
}
function nightBoat(){
 neon(0x18395c,0,-.18,0,205,.21,239)
 for(let j=0;j<(soft?200:680);j++)neon(pick([0x376798,0x285284,0x5ba7bc]),rnd()*120-60,-.051,rnd()*140-87,.18+rnd()*2,.012,.067)
 for(let j=0;j<65;j++){
  let x=j%2?32+rnd()*15:-32-rnd()*16,z=47-j*1.9,h=rnd()*14+6
  box(pick([0x1f3456,0x263353,0x392e57]),x,h*.48,z,4,h,5.11)
  for(let k=2;k<h;k+=soft?4:2.5)neon(pick([0xffbd75,0x77c7ff,0x776bbb]),x-Math.sign(x)*2.03,k,z,.1,.62,3)
 }
 ball(0xffad72,-6,8,-96,7,7,7,null,true)
 for(let i=0;i<56;i++)neon(0xff9e6e,-6+10*rnd()-5,-.04,-82+100*rnd(),rnd()*3,.03,.1)
 // illuminated bank and fountain on the starboard side
 box(0x574464,18,4.8,-7,4,.72,53);neon(0xffd684,15.97,5.15,-7,.15,.13,53)
 for(let j=-5;j<=4;j++)box(0x826477,18,2,j*5-6,.9,4.5,1.6)
 for(let j=0;j<56;j++){
  let z=13-j*.78,c=[0xff6881,0xffc653,0x45efbb,0x4bbcff,0xbb81fb][Math.floor(j/5)%5],y=5+sin(j*.34)*1.5
  function p(t){return [16-9*t,4.37*(1-t*t)+y*1.8*t*(1-t)]}
  for(let k=0;k<8;k++){let [x1,y1]=p(k/8),[x2,y2]=p((k+1)/8)
   box(c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1)+.05,.088,.097,0,Math.atan2(y2-y1,x2-x1),0,null,true)}
  neon(c,6+rnd(),0,z,.34,.03,.4)
 }
 for(let j=0;j<15;j++)ball(0x283858,j*6-42,-4,-77,8,7+rnd()*5,9)
 flush()
 const old=sc,top=group();sc=top;namsan(8);flush();sc=old;top.position.set(0,3,-69)
 const vessel=group()
 const part=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,0,0,0,vessel)
 part(0x18344f,0,.34,0,4.3,.86,7.5);part(cream,0,.79,0,4.46,.24,7.67);part(0xc18e60,0,.94,0,4.18,.12,7.4)
 for(let s of [-1,1]){
  part(cream,2.1*s,1.89,0,.085,.11,7.49)
  for(let j=-3;j<=3;j++)part(cream,2.1*s,1.39,j,.066,.91,.066)
  part(0xd3333a,s*2.1,.52,0,.23,.24,7.54)
  ball(0xffd467,s*2.1,1.94,-3,.12,.12,.12,vessel,true)
 }
 part(cream,0,1.92,-3.61,4.17,.1,.11)
 craft=vessel
}

import tourCopy from './tour.json'
const T5=k=>tourCopy[k][li],tourKey='plomus:extra:05'
const stampCount=()=>maps.filter((m,i)=>readTrip(i).stamp).length
let milestones=[0,0,0],suit=0,area=0,sceneStep=0,craft=null,arrived=false,flow=0,travelTime=0,recordable=true
const score5=()=>milestones.reduce((a,b)=>a+b,0),victory=()=>score5()===9&&stampCount()===3&&totalPhotos()===27
const checkExtra=validExtra
function extraRecord(){return {steps:milestones,suit}}
function saveExtra(){try{localStorage.setItem(tourKey,JSON.stringify(extraRecord()));recordable=true}catch{recordable=false}}
function getExtra(){
 try{let saved=JSON.parse(localStorage.getItem(tourKey));if(checkExtra(saved)){milestones=saved.steps;suit=saved.suit}}catch{recordable=false}
 if(suit===3&&!victory())suit=0
}
const swatches=[[0xf04d28,0xffb729,0x385267],[0x13967f,0x253948,0xf1ce8d],[0x264778,0xfff4dd,0xe34c36],[0xffb91b,0xf7e19f,0x62345d]]

function outfit(model){
 if(!model)return
 model.userData.colorize(swatches[suit])
 if(!model.userData.gear){
  const chest=model.children[0].children[0]
  model.userData.gear=swatches.map((c,i)=>{
   let g=group(i===3?chest.children[0]:chest)
   if(i===1){cyl(0x0f736c,0,.028,0,.297,.257,.62,14,g);box(cream,0,.425,-.142,.34,.036,.023,0,.35,0,g);box(0xff9377,.09,.32,-.161,.032,.16,.018,0,.21,0,g)}
   if(i===2){box(cream,0,.36,-.147,.36,.071,.043,0,0,0,g);box(red,0,.2,-.163,.33,.037,.023,0,0,0,g);box(navy,0,.32,.37,.19,.043,.021,0,0,0,g)}
   if(i===3){cyl(gold,0,.191,0,.124,.062,1,16,g,true);for(let a=0;a<10;a++)cyl(gold,sin(a*pi/5)*.102,.232,cos(a*pi/5)*.102,.04,a%2?.079:.129,0,6,g,true)}
   return g
  })
 }
 model.userData.gear.forEach((g,j)=>g.visible=suit===j)
}

function wear(i){suit=i;outfit(hero);outfit(cityHero);saveExtra();dirty=true}
const panelTitle=(label,sub)=>'<div class="spread"><div><div class="kicker">'+sub+'</div><h2>'+label+'</h2></div>'+btn('close','round','x',L(41))+'</div>'
function wardrobe(){
 if(overlay)closeModal()
 modal(panelTitle(T5('ward'),'SEOUL　/　STUDIO')+'<div class="suits">'+swatches.map(([a,b,c],i)=>{
 const color=n=>'#'+n.toString(16).padStart(6,'0')
 return '<button id="wear'+i+'" '+(i===suit?'class="on"':'')+(i===3&&!victory()?' disabled':'')+'><svg viewBox="0 0 96 90"><ellipse cx="48" cy="81" rx="27" ry="4" fill="#b8c5ba"/><path d="M39 61v16m18-16v16" stroke="#1d3856" stroke-width="12"/><rect x="32" y="37" width="32" height="28" rx="7" fill="'+color(a)+'"/><path d="M31 44l-6 15m40-15 6 15" stroke="'+color(a)+'" stroke-width="10" stroke-linecap="round"/><circle cx="48" cy="29" r="15" fill="#452e32"/><path d="M30 22Q30 5 48 5T66 22" fill="'+color(b)+'"/><rect x="25" y="20" width="46" height="5" rx="2" fill="'+color(b)+'"/><rect x="36" y="42" width="24" height="19" rx="4" fill="'+color(c)+'"/><path d="M37 51h22" stroke="#fff0c4" stroke-width="2"/></svg>'+T5('out'+i)+'<small>'+(i===suit?'✓ '+T5('equip'):i===3&&!victory()?T5('lock'):'')+'</small></button>'
 }).join('')+'</div><button class="go" id="closetDone">'+L(50)+'</button>','wardrobe')
 swatches.forEach((c,i)=>bind('wear'+i,()=>{wear(i);wardrobe()}));bind('closetDone',closeModal)
}
function medal(){
 const out=document.createElement('canvas');out.width=1280;out.height=820
 const c=out.getContext('2d');c.fillStyle='#fff6dd';c.fillRect(0,0,1280,820)
 for(let i of [26,36]){c.strokeStyle='#b88338';c.lineWidth=i===26?6:1;c.strokeRect(i,i,1280-i*2,820-i*2)}
 function line(text,y,size,color){c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.textAlign='center';c.fillText(text,640,y,1100)}
 line('P L O M U S     /     S E O U L    W A L K S',128,30,'#087d6d')
 line(T5('medal'),270,96,'#16314a')
 line(T5('reward'),359,34,'#345459')
 for(let j=0;j<3;j++){let x=340+300*j;c.fillStyle=colors4[j];c.beginPath();c.arc(x,517,94,0,pi*2);c.fill();c.strokeStyle='#fff4de';c.lineWidth=3;c.beginPath();c.arc(x,517,83,0,pi*2);c.stroke();c.fillStyle='#fff4de';c.font='bold 24px sans-serif';c.fillText(region(j),x,526,150);c.fillText('★',x,486);c.fillText('05 / 05',x,566)}
 line(T5('pics')+'  27    ·    '+M('stamps')+'  3    ·    '+T5('quest')+'  9',716,32,'#16314a')
 const a=document.createElement('a');a.href=out.toDataURL();a.download='Seoul-Explorer.png';a.click()
}
function missionMenu(){
 if(overlay)closeModal()
 const done=victory()
 modal(panelTitle(T5('quest'),'PLOMUS　/　'+score5()+' OF 9')+
 '<div class="missionList">'+milestones.map((n,i)=>'<button id="tour'+i+'"><i>'+icon(['gate','house','wave'][i])+'</i><span>'+T5('t'+i)+'<small>'+T5('b'+i)+'</small></span><em>'+(n===3?'✓ ':'')+n+'/3</em></button>').join('')+'</div>'+
 '<div class="seal"><strong>'+T5('all')+'</strong><p>'+T5('pics')+' '+totalPhotos()+'/27　'+M('stamps')+' '+stampCount()+'/3　'+T5('quest')+' '+score5()+'/9</p><p>'+T5(done?'reward':'earn')+'</p></div>'+
 (done?'<button class="go" id="award">'+T5('award')+'</button>':'')+'<button class="go plain" id="outfits">'+T5('ward')+'</button>'+(!recordable?'<p>'+L(182)+'</p>':''),'missions')
 for(let i=0;i<3;i++)bind('tour'+i,()=>launch(i))
 bind('outfits',wardrobe);bind('award',medal)
}
const marks=[[[-2.6,19],[1.65,4],[0,-5]],[[-1.7,20],[1.7,8],[-1.7,-4]],[[0,32],[0,4],[0,-24]]]
function launch(i){
 remember('m'+i)
 clean();area=i;sceneStep=milestones[i]%3
 const prev=sceneStep?marks[i][sceneStep-1]:[0,i===2?51:32]
 px=prev[0];pz=prev[1];mode='mission';document.body.className='play adventure'
 makeScene(i+12);arrived=false;travelTime=flow=0;first=false;missionHUD()
}
function missionHUD(){
 let boat=area===2,cur=area*3+sceneStep
 ui.innerHTML='<div class="top"><div class="glass place"><small>'+T5('t'+area)+'　'+(sceneStep+1)+'/3</small><strong>'+T5((cur<6?'goal':'s')+cur)+'</strong><div class="track"><i style="width:'+Math.max(sceneStep,milestones[area])*100/3+'%"></i></div></div><div class="row">'+btn('mhelp','round','help',L(28))+btn('mlist','round','book',T5('back'))+btn('mhome','round','home',L(60))+'</div></div><div class="mcontrols">'+
 (!boat&&!arrived?'<div class="stick" id="pad"><b id="knob"></b></div>':'')+'<div class="mact">'+(arrived&&boat?'<div class="timing">'+T5('hint')+'<div class="meter"><b></b><i id="needle"></i></div></div>':'')+
 '<button id="mAction" class="go"></button></div></div>'
 bind('mhelp',()=>{auto=false;buttonText();modal(chooseLanguage()+'<br>'+panelTitle(T5('quest'),T5('t'+area))+'<p>'+T5('info')+'</p><p>'+T5('cue')+'</p><button class="go" id="ok">'+L(50)+'</button>');bind('ok',closeModal)})
 bind('mlist',()=>{home(0);missionMenu()});bind('mhome',()=>home(0));bind('mAction',act);buttonText()
 let pad=$('#pad');if(pad){
 const update=e=>{if(!pad.hasPointerCapture(e.pointerId))return;let r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.max(1,Math.hypot(x,y)/33);joy=[x/k/33,y/k/33];$('#knob').style.transform='translate('+x/k+'px,'+y/k+'px)'}
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);auto=false;buttonText();update(e)};pad.onpointermove=update;pad.onlostpointercapture=()=>{joy=[0,0];if($('#knob'))$('#knob').style.transform='none'}
 }
}
function buttonText(){
 const el=$('#mAction');if(!el)return
 el.innerHTML=arrived?(area===2?icon('cam')+L(77):T5(area?'order':'look')):auto?T5('pause'):icon(area===2?'wave':'walk')+T5(area===2?'sail':'go')
}
function act(){
 if(overlay)return
 if(!arrived){auto=!auto;look=head=0;buttonText();return}
 if(area===2){
 if(Math.abs(Math.sin(flow))>.33)return toast(T5('miss'))
 return success()
 }
 let options=area===0?[[T5('a0'),T5('s0')],[T5('a1'),T5('a2')],[T5('a3'),T5('a4')]][sceneStep]:[T5('s4'),T5('s5'),T5('s3')]
 let answer=(area?[2,0,1]:[1,0,1])[sceneStep]
 modal(panelTitle(T5(area?'order':'look'),area?T5('shop'):T5('t0'))+'<p>'+T5('q'+(area*3+sceneStep))+'</p><div class="answers">'+options.map((text,i)=>'<button id="pick'+i+'">'+text+'</button>').join('')+'</div><p id="feedback" role="status"></p>','quiz')
 options.forEach((o,i)=>bind('pick'+i,()=>{if(i!==answer){$('#feedback').textContent=M('retry');return}closeModal();success()}))
}
function success(){
 milestones[area]=Math.max(sceneStep+1,milestones[area]);saveExtra()
 const photo=document.createElement('canvas');photo.width=Math.min(840,cv.width);photo.height=Math.round(photo.width*cv.height/cv.width)
 const q=photo.getContext('2d'),bg=q.createLinearGradient(0,0,0,photo.height)
 bg.addColorStop(0,area===0?'#51a8df':'#0d2142');bg.addColorStop(1,area===0?'#ffebc2':area===1?'#a35579':'#f39d73')
 q.fillStyle=bg;q.fillRect(0,0,photo.width,photo.height);q.drawImage(cv,0,0,photo.width,photo.height)
 let pic=photo.toDataURL('image/jpeg',.88)
 modal('<div class="kicker">✓　'+T5('done')+'　/　'+(sceneStep+1)+' OF 3</div><h2>'+T5('s'+(area*3+sceneStep))+'</h2><img alt="" src="'+pic+'"><button class="go" id="advance">'+T5(sceneStep===2?'back':'more')+icon('go')+'</button><div class="row sub"><button id="mSave">'+icon('save')+L(58)+'</button></div>')
 bind('mSave',()=>download(39+area*3+sceneStep,pic))
 bind('advance',()=>{closeModal();if(sceneStep===2){home(0);missionMenu();return}sceneStep++;arrived=false;look=head=0;auto=false;dirty=true;missionHUD()})
}
function missionKey(e){
 if(e.code==='Escape'){if($('#advance'))$('#advance').click();else if(overlay)closeModal();else home(0);return}
 if(overlay)return
 if(['Space','KeyF','Enter'].includes(e.code)){if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();if(!e.repeat)act();return}
 pressed[e.code]=true
}
function missionTick(dt,t){
 if(overlay||document.hidden)return
 travelTime+=dt
 const [x,z]=marks[area][sceneStep],boat=area===2
 let dx=joy[0]+Number(!!(pressed.KeyD||pressed.ArrowRight))-Number(!!(pressed.KeyA||pressed.ArrowLeft)),dz=joy[1]+Number(!!(pressed.KeyS||pressed.ArrowDown))-Number(!!(pressed.KeyW||pressed.ArrowUp))
 let len=Math.hypot(x-px,z-pz)
 if(!arrived){
 if(auto){dx=(x-px)/Math.max(1,len);dz=(z-pz)/Math.max(1,len)}
 if(boat){dx=0;dz=Math.min(0,dz)}
 let k=dt*(boat?8:2.06)/Math.max(1,Math.hypot(dx,dz))
 if(!boat)step+=Math.hypot(dx,dz)*k*4.08;px=clamp(px+dx*k,area===0?-3:-2.2,area===0?3:2.2);pz=clamp(pz+dz*k,boat?-24:-6,boat?51:33)
 if(Math.hypot(x-px,z-pz)<.9){
  arrived=true;auto=false;joy=[0,0];pressed={};px=x;pz=z;dx=dz=look=head=0;flow=-1.45;dirty=true;missionHUD()
 }
 }
 if(arrived&&boat){flow+=dt*2.05;$('#needle').style.left='calc('+(50+Math.sin(flow)*50)+'% - 2px)'}
 if(!dirty&&t-lastDraw<(soft?74:32))return
 if(!dirty&&!boat&&(arrived||!dx&&!dz)&&!drag&&!walking)return
 lastDraw=t;walking=!arrived&&(Math.abs(dx)+Math.abs(dz)>.03)

 let height=boat?1.03+sin(travelTime*2)*.08:area===0?.1:.04
 if(craft){craft.position.set(0,height-1,pz);craft.rotation.z=sin(travelTime*1.8)*.016}
 hero.position.set(px,height,pz);hero.visible=!arrived||boat;hero.rotation.y=walking&&!boat?Math.atan2(-dx,-dz):0
 hero.userData.stride(step,walking&&!boat?1:0)
 beacon.visible=!boat&&!arrived;beacon.position.set(x,.17,z);beacon.rotation.y=travelTime*1.7
 let cameraX=px,camY=3.15,camZ=pz+5,focusX=px,focusY=1.73,focusZ=pz-5
 if(area===0&&arrived){cameraX=0;camZ=pz+2.8;camY=2.2;focusX=[-4.1,3.75,0][sceneStep];focusY=[1,3.2,2.85][sceneStep];focusZ=[17,2,-12][sceneStep]}
 if(area===1&&arrived){cameraX=0;camY=2.08;camZ=pz+1.75;focusX=sceneStep===1?3.35:-3.35;focusY=2;focusZ=pz-3}
 if(boat){camY=height+3.5;camZ=pz+7.2;focusX=sceneStep===1?12:0;focusZ=sceneStep===1?pz-8:pz-34;focusY=sceneStep===2?11:sceneStep===1?3.8:5.9}
 cam.fov=innerWidth<innerHeight?72:60;cam.position.set(cameraX,camY,camZ)
 cam.lookAt(focusX,focusY,focusZ);cam.rotation.reorder('YXZ');cam.rotateY(look);cam.rotateX(head)
 cam.updateProjectionMatrix();cam.updateMatrixWorld();draw();dirty=false
}

import {summarize,mergeSteps,validExtra} from './passport-core.js'
import passCopy from './pass.json'
const B=k=>passCopy[k][li]
const resumeKey='plomus:seoul:last:6'
let lastRoute='',offlineLabel=location.protocol==='file:'?'local':''
try{lastRoute=localStorage.getItem(resumeKey)||''}catch{}
function remember(code){
 lastRoute=code
 try{localStorage.setItem(resumeKey,code)}catch{canSave=false}
}
function status6(){
 return summarize(maps.map((_,i)=>{const t=readTrip(i);return {photos:t.pics.map(validPhoto),stamp:t.stamp}}),records,milestones,lastRoute)
}
function passLink(){
 const summary=status6()
 return '<button id="passport">'+icon('book')+B('name')+' <b>'+summary.achieved+'/39</b>'+icon('go')+'</button>'
}
function entryName(row){return row.kind==='c'?region(row.i):row.kind==='m'?T5('t'+row.i):routes[row.i]}
function entryTip(row){
 if(row.complete)return row.kind==='m'?B('retry'):B('view')
 const i=row.i,j=row.next
 if(row.kind==='w')return stops[i*3+j][0]
 if(row.kind==='m')return T5((i<2?'goal':'s')+(i*3+j))
 return j===5?B('stamp'):i===0?L([0,91,92,93,13][j]):M((i===1?'n':'h')+j)
}
function openEntry(row){
 if(!row)return
 const {kind,i,complete,next}=row
 closeModal()
 if(kind==='m'){launch(i);return}
 if(kind==='w'){
  if(complete){album();$('#s'+(3*i))?.scrollIntoView({block:'center'});return}
  start(3*i+next);return
 }
 setDistrict(i);openCity();cityDraw(0,true)
 if(complete)journal()
 else if(next===5)conversation()
 else if(target>next){target=next;dist=stageD[next];here=full.at(dist);focused=true;cityHUD();paintNav()}
}
function passport(tab){
 if(overlay)closeModal()
 const {rows,next,achieved,complete}=status6()
 tab=tab||next?.kind||'c'
 const line=next?entryName(next)+' · '+entryTip(next):T5('reward')
 const tabs=[['c',B('city')],['w',L(35)],['m',T5('quest')]]
 let view='<div class="pHead">'+panelTitle(B('name'),'SEOUL　/　PASSPORT')+
 '<div class="pstat"><b>'+achieved+' <small>/ 39</small></b><div class="pbar"><i style="width:'+achieved*100/39+'%"></i></div></div>'+
 '<div class="ptot">'+T5('pics')+' '+totalPhotos()+'/27　'+M('stamps')+' '+stampCount()+'/3　'+T5('quest')+' '+score5()+'/9</div></div>'+
 '<button id="pickup"><span><small>'+(complete?T5('award'):B(lastRoute||achieved?'next':'first'))+'</small>'+line+'</span>'+icon('go')+'</button>'+
 '<div class="ptabs">'+tabs.map(([id,name])=>'<button id="tab'+id+'" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('')+'</div>'
 for(let row of rows.filter(r=>r.kind===tab)){
  const c=row.complete?'#087663':tab==='c'?colors4[row.i]:tab==='w'?'#bb512e':'#814786'
  view+='<button class="pitem" id="jump'+row.id+'" style="--t:'+c+'"><i>'+(row.complete?'✓':String(row.i+1).padStart(2,'0'))+'</i><span>'+entryName(row)+'<small>'+entryTip(row)+'</small></span><div>'+row.done+'/'+row.total+'<div class="pdots">'+row.flags.map(f=>'<b class="'+(f?'yes':'')+'"></b>').join('')+'</div></div>'+icon('go')+'</button>'
 }
 view+='<p class="phint">'+(complete?T5('reward'):B('goal'))+'</p>'+
 '<div class="pfoot"><button id="passAlbum">'+icon('cam')+L(27)+'</button><button id="passWard">'+T5('ward')+'</button></div>'+
 '<div id="offline" role="status">'+(offlineLabel?B(offlineLabel):'')+'</div>'
 if(!recordable||!canSave||!tripSaved)view+='<p>'+L(182)+'</p>'+transferUI()
 modal(view,'passport')
 if($('#fileIn'))transferButtons()
 for(let [id] of tabs)bind('tab'+id,()=>passport(id))
 for(let row of rows)bind('jump'+row.id,()=>openEntry(row))
 bind('pickup',complete?medal:()=>openEntry(next))
 bind('passAlbum',()=>{closeModal();album()});bind('passWard',wardrobe)
}
function pauseTrip(){
 pressed={};drag=null;joy=[0,0];hold=0;dragStart=null
 if(cityMode){running=false;saveTrip();if(!cityPanel)cityReadout()}
 if(mode==='mission'){auto=false;buttonText()}
 if(mode==='walk'&&$('#auto')){auto=false;updateAuto()}
 if($('#knob'))$('#knob').style.transform='none'
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseTrip();else{prev=performance.now();dirty=true}})
window.addEventListener('pageshow',()=>{prev=performance.now();dirty=true})
if(document.querySelector('meta[name="seoul-pwa"]')){
 const status=id=>{offlineLabel=id;if($('#offline'))$('#offline').textContent=B(id)}
 if(!('serviceWorker' in navigator))status('web')
 else navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>status('ready'),()=>status('web'))
}

readSurfaces();setDistrict(0);getExtra();home(0);requestAnimationFrame(cycle)
