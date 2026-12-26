"""Execute the actual shared JS module in WebKitGTK's JavaScriptCore, without a DOM."""
from pathlib import Path
from ctypes import CDLL,c_void_p as V,c_char_p as C,c_int as I,POINTER,byref,c_size_t as S,create_string_buffer
from ctypes.util import find_library
j=CDLL(find_library('javascriptcoregtk-4.1') or 'libjavascriptcoregtk-4.1.so.0')
def fn(name,ret,*args):
 f=getattr(j,name);f.restype=ret;f.argtypes=args;return f
ctx=fn('JSGlobalContextCreate',V,V)(None)
source=Path('passport-core.js').read_text().replace('export function','function')+'''
(()=>{
 function check(ok,s){if(!ok)throw Error(s)}
 const cities=[0,1,2].map(i=>({photos:[],stamp:false})),walks={},ms=[0,0,0]
 const status=last=>summarize(cities,walks,ms,last)
 check(status('junk').next.id==='c0','fallback')
 check(status('m2').next.id==='m2','resume')
 check(validExtra({steps:ms,suit:3})&&!validExtra({steps:[-1,1,2],suit:0})&&!validExtra({steps:ms,suit:8}),'validate')
 check(mergeSteps([0,3,1],[1,0,3]).join()==='1,3,3','merge')
 let n=0
 function measure(){let s=status();check(s.achieved===n&&s.complete===(n===39),'progress'+n);n++}
 measure()
 for(const c of cities){
  for(let i=0;i<5;i++){c.photos.push(true);measure()}
  check(status().next.next===5,'stamp only')
  c.stamp=true;measure()
 }
 for(let i=0;i<12;i++){walks[i]=true;measure()}
 for(let i=0;i<3;i++)for(let m=1;m<=3;m++){ms[i]=m;measure()}
 check(!status().next,'unlock')
 return 'PASS JavaScriptCore 0..39, resume, missing stamp, merge and validation'
})()
'''
s=fn('JSStringCreateWithUTF8CString',V,C)(source.encode())
error=V()
value=fn('JSEvaluateScript',V,V,V,V,V,I,POINTER(V))(ctx,s,None,None,1,byref(error))
t=fn('JSValueToStringCopy',V,V,V,V)(ctx,error.value or value,None)
buf=create_string_buffer(2048);fn('JSStringGetUTF8CString',S,V,C,S)(t,buf,len(buf))
print(buf.value.decode());assert not error.value and buf.value.startswith(b'PASS')
fn('JSGlobalContextRelease',None,V)(ctx)
