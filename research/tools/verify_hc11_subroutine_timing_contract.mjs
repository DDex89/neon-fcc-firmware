import {machine} from './verify_fcc_binary_isr.mjs';
// Ordinary, bounded subroutine calls in a synthetic CPU-only fixture.
export function auditSubroutineTiming(machine){
 let cases=0,checks=0,instructions=0;
 const ck=(v,m)=>{checks++;if(!v)throw Error(m);};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const nz8=v=>(v===0?4:0)|(v&128?8:0);
 const nz16=v=>(v===0?4:0)|(v&32768?8:0);
 // Main calls a function preserving X/Y and B, which calls an arithmetic helper.
 const entry=0x2000,outer=0x2100,inner=0x2200;
 const chunks=[{start:entry,bytes:[0xbd,0x21,0,1]},{start:outer,bytes:[0x3c,0x18,0x3c,0x37,0xce,0x12,0x34,0x18,0xce,0x56,0x78,0xbd,0x22,0,0x33,0x18,0x38,0x38,0x39]},{start:inner,bytes:[0x8b,0x35,0x88,0xa5,0x39]}];
 let events=[],q;
 q=machine({cpuOnly:true,chunks},{afterCycles:(m,t,c,k)=>events.push(['cycle',t,c,k.kind,k.loc,k.page,k.op,q.state().pc]),afterInstruction:(m,n)=>events.push(['step',n,q.clock()])});
 for(const sp of [0x100,0x4ff,0x7000])for(const initialA of [0,1,0x35,0x4a,0x7f,0x80,0xcb,0xff])for(const initialX of [0,1,0x8000,0xffff])for(let cc=0;cc<256;cc++){
  const initial={a:initialA,b:0x69,x:initialX,y:initialX^0xffff,sp,pc:entry,cc,steps:0};
  const s={...initial};let elapsed=0;
  q.start(entry,initial);q.m[sp+1]=0xa5;q.m[sp-9]=0x5a;cases++;
  const tick=(page,op,cost,next,change=()=>{})=>{const loc=s.pc;change();s.pc=next;s.steps++;elapsed+=cost;events=[];q.tick();instructions++;
   ck(eq(q.state(),s),'state '+[sp,initialA,initialX,cc,s.steps]);
   ck(q.clock()===elapsed,'cycles');
   ck(eq(events,[['cycle',elapsed,cost,'instruction',loc,page,op,next],['step',s.steps,elapsed]]),'callbacks');};
  tick(0,0xbd,6,outer,()=>s.sp-=2);
  tick(0,0x3c,4,outer+1,()=>s.sp-=2);
  tick(0x18,0x3c,5,outer+3,()=>s.sp-=2);
  tick(0,0x37,3,outer+4,()=>s.sp--);
  tick(0,0xce,3,outer+7,()=>{s.x=0x1234;s.cc=(s.cc&0xf1)|nz16(s.x);});
  tick(0x18,0xce,4,outer+11,()=>{s.y=0x5678;s.cc=(s.cc&0xf1)|nz16(s.y);});
  tick(0,0xbd,6,inner,()=>s.sp-=2);
  tick(0,0x8b,2,inner+2,()=>{const old=s.a,raw=old+0x35,v=raw&255;s.a=v;s.cc=(s.cc&0xd0)|nz8(v)|(raw>255?1:0)|((old<128&&v>=128)?2:0)|((old%16+5>15)?32:0);});
  tick(0,0x88,2,inner+4,()=>{s.a^=0xa5;s.cc=(s.cc&0xf1)|nz8(s.a);});
  tick(0,0x39,5,outer+14,()=>s.sp+=2);
  tick(0,0x33,4,outer+15,()=>{s.sp++;s.b=initial.b;});
  tick(0x18,0x38,6,outer+17,()=>{s.sp+=2;s.y=initial.y;});
  tick(0,0x38,5,outer+18,()=>{s.sp+=2;s.x=initial.x;});
  tick(0,0x39,5,entry+3,()=>s.sp+=2);
  tick(0,1,2,entry+4);
  ck(s.sp===sp&&s.x===initial.x&&s.y===initial.y&&s.b===initial.b,'preserved context');
  ck(s.a===(((initialA+0x35)&255)^0xa5),'arithmetic result');
  ck(q.m[sp+1]===0xa5&&q.m[sp-9]===0x5a,'adjacent ordinary stack data unchanged');
 }
 return {cases,checks,instructions,failures:0,scope:'ordinary bounded subroutine composition, instruction boundary state and aggregate cycles'};
}
console.log(JSON.stringify(auditSubroutineTiming(machine),null,2));
