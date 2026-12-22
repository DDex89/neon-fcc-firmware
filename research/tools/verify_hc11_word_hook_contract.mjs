import {machine} from './verify_fcc_binary_isr.mjs';
// Generic CPU-only word-transfer timing contract. No ECU ROM or device model.
export function auditWordHooks(machine){
 let cases=0,checks=0;const ck=(v,msg)=>{checks++;if(!v)throw Error(msg)};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const forms=[
  {reg:"d",page:0,load:0xfc,store:0xfd,cost:5},
  {reg:"x",page:0,load:0xfe,store:0xff,cost:5},
  {reg:"y",page:0x18,load:0xfe,store:0xff,cost:6}
 ];
 for(const f of forms)for(const aggregateRead of [false,true])for(const aggregateWrite of [false,true]){
  const entry=0x2000,src=0x3000,dst=0x3002,seq=[...(f.page?[f.page]:[]),f.load,0x30,0,...(f.page?[f.page]:[]),f.store,0x30,2,1],len=f.page?4:3;
  let events=[],q;
  const meta=m=>[m.loc,m.page,m.op,m.start,m.end,m.cost];
  q=machine({cpuOnly:true,chunks:[{start:entry,bytes:seq}]},{
   read:(p,m)=>{if(p>=src&&p<=dst+1)events.push(["r",p,m[p]]);},
   write:(p,v)=>{if(p>=src&&p<=dst+1)events.push(["w",p,v]);return false;},
   readWord:(p,m,t)=>{events.push(["rw",p,meta(t)]);if(aggregateRead)return (m[p]<<8)|m[p+1];},
   writeWord:(p,v,m,t)=>{events.push(["ww",p,v,meta(t)]);if(aggregateWrite){m[p]=v>>8;m[p+1]=v&255;return true;}return false;},
   afterCycles:(m,total,cost,t)=>events.push(["cycle",total,cost,t.kind,t.loc,t.page,t.op,q.state().pc]),
   afterInstruction:(m,n)=>events.push(["step",n,q.clock()])
  });
  for(const v of [0,1,0xff,0x100,0x7fff,0x8000,0xff00,0xffff])for(let cc=0;cc<256;cc++){
   q.m.set([v>>8,v&255,0x55,0xaa],src);q.m[src-1]=0xa5;q.m[dst+2]=0x5a;
   q.start(entry,{a:0x12,b:0x34,x:0x4567,y:0x89ab,sp:0x4ff,cc});events=[];q.tick();q.tick();q.tick();cases++;
   const m1=[entry,f.page,f.load,0,f.cost,f.cost],m2=[entry+len,f.page,f.store,f.cost,2*f.cost,f.cost];
   const expected=[["rw",src,m1],...(!aggregateRead?[["r",src,v>>8],["r",src+1,v&255]]:[]),["cycle",f.cost,f.cost,"instruction",entry,f.page,f.load,entry+len],["step",1,f.cost],
    ["ww",dst,v,m2],...(!aggregateWrite?[["w",dst,v>>8],["w",dst+1,v&255]]:[]),["cycle",2*f.cost,f.cost,"instruction",entry+len,f.page,f.store,entry+2*len],["step",2,2*f.cost],
    ["cycle",2*f.cost+2,2,"instruction",entry+2*len,0,1,entry+2*len+1],["step",3,2*f.cost+2]];
   ck(eq(events,expected),"logical callbacks "+[f.reg,aggregateRead,aggregateWrite,v,cc]);
   const st=q.state(),expectedCC=(cc&0xf1)|(v&0x8000?8:0)|(v===0?4:0);
   ck(st.cc===expectedCC,"CCR");ck(st.pc===entry+2*len+1&&st.steps===3&&q.clock()===2*f.cost+2,"progress");
   ck((f.reg==="d"?st.a*256+st.b:st[f.reg])===v,"loaded value");
   ck(q.m[dst]===v>>8&&q.m[dst+1]===(v&255),"stored word");
   ck(q.m[src]===v>>8&&q.m[src+1]===(v&255)&&q.m[src-1]===0xa5&&q.m[dst+2]===0x5a,"source and canaries");
   ck(st.sp===0x4ff&&(f.reg==="d"||st.a===0x12&&st.b===0x34)&&(f.reg==="x"||st.x===0x4567)&&(f.reg==="y"||st.y===0x89ab),"unrelated context");
  }
 }
 return {cases,checks,failures:0,scope:"logical instruction-boundary callback and aggregate cycles, not physical bus timing"};
}

console.log(JSON.stringify(auditWordHooks(machine),null,2));
