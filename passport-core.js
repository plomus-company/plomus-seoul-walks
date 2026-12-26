// Shared by the game and the JavaScriptCore test. Never trust a saved jump target.
export function summarize(cities,walks,missions,last){
 const rows=[]
 function add(kind,i,flags){
  const id=kind+i, done=flags.filter(Boolean).length, total=flags.length
  rows.push({id,kind,i,flags,done,total,complete:done===total,next:flags.indexOf(false)})
 }
 cities.forEach((c,i)=>add('c',i,[...Array.from({length:5},(_,j)=>!!c.photos[j]),!!c.stamp]))
 for(let i=0;i<4;i++)add('w',i,Array.from({length:3},(_,j)=>!!walks[3*i+j]))
 missions.forEach((m,i)=>add('m',i,[m>=1,m>=2,m>=3]))
 const todo=rows.filter(row=>!row.complete)
 const next=todo.find(row=>row.id===last)||todo.find(row=>row.done)||todo[0]||null
 const achieved=rows.reduce((v,row)=>v+row.done,0)
 return {rows,next,achieved,complete:achieved===39}
}
export function mergeSteps(a,b){return a.map((n,i)=>Math.max(n,b[i]))}
export function validExtra(x){return !!(x&&Array.isArray(x.steps)&&x.steps.length===3&&x.steps.every(i=>Number.isInteger(i)&&i>=0&&i<=3)&&Number.isInteger(x.suit)&&x.suit>=0&&x.suit<=3)}
