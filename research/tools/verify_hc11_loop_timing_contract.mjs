import {machine} from './verify_fcc_binary_isr.mjs';
// CPU-only ordinary array summation; no device model or external I/O.
export function auditLoopTiming(machine){
 let cases=0,checks=0,instructions=0;
 const ck=(v,label)=>{checks++;if(!v)throw Error(label);};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const nz=v=>(v===0?4:0)|(v&128?8:0);
 const entry=0x2000,data=0x3000,dest=0x3200;
 for(const index of ['x','y'])for(const count of [1,2,3,7,16,31,64,128,255])for(const pattern of [0,1,127,255]){
  const y=index==='y',prefix=y?[0x18]:[],add=[...prefix,0xab,0],inc=[...prefix,8],dec=[0x5a],span=add.length+inc.length+dec.length+2;
  const seq=[...add,...inc,...dec,0x26,(-span)&255,0xb7,dest>>8,dest&255,1];
  let events=[],q;
  q=machine({cpuOnly:true,chunks:[{start:entry,bytes:seq}]},{
   read:(p,m)=>{if(p>=data&&p<data+count)events.push(['data',p,m[p]]);},
   write:(p,v)=>{events.push(['write',p,v]);return false;},
   afterCycles:(m,t,c,k)=>events.push(['cycle',t,c,k.kind,k.loc,k.page,k.op,q.state().pc]),
   afterInstruction:(m,n)=>events.push(['step',n,q.clock()])
  });
  const bytes=Array.from({length:count},(_,i)=>(pattern+37*i)&255);
  for(let seed=0;seed<256;seed++){
   q.m.set(bytes,data);q.m[dest]=0x55;q.m[dest-1]=0xa5;q.m[dest+1]=0x5a;
   const s={a:(pattern^seed)&255,b:count,x:y?0x4000:data,y:y?data:0x4000,sp:0x4ff,pc:entry,cc:seed,steps:0};
   q.start(entry,s);let time=0;cases++;
   function verify(cost,page,op,next,extra=[]){
    const loc=s.pc;s.pc=next;s.steps++;time+=cost;events=[];q.tick();instructions++;
    ck(eq(q.state(),s),'state '+[index,count,pattern,seed,s.steps]);
    ck(q.clock()===time,'clock');
    ck(eq(events,[...extra,['cycle',time,cost,'instruction',loc,page,op,next],['step',s.steps,time]]),'callback metadata');
   }
   for(const value of bytes){
    const old=s.a,p=s[index],raw=old+value,result=raw&255;
    const overflow=(old<128&&value<128&&result>=128)||(old>=128&&value>=128&&result<128);
    s.a=result;s.cc=(s.cc&0xd0)|nz(result)|(raw>255?1:0)|(overflow?2:0)|((old%16+value%16)>15?32:0);
    verify(y?5:4,y?0x18:0,0xab,entry+add.length,[['data',p,value]]);
    s[index]=(p+1)&65535;s.cc=(s.cc&~4)|(s[index]===0?4:0);
    verify(y?4:3,y?0x18:0,8,entry+add.length+inc.length);
    const before=s.b;s.b=(before-1)&255;s.cc=(s.cc&0xf1)|nz(s.b)|(before===128?2:0);
    verify(2,0,0x5a,entry+span-2);
    verify(3,0,0x26,s.b!==0?entry:entry+span);
   }
   s.cc=(s.cc&0xf1)|nz(s.a);verify(4,0,0xb7,entry+span+3,[['write',dest,s.a]]);
   verify(2,0,1,entry+span+4);
   ck(q.m[dest]===s.a&&q.m[dest-1]===0xa5&&q.m[dest+1]===0x5a,'result and neighbors');
   ck(bytes.every((v,i)=>q.m[data+i]===v),'source array unchanged');
   ck(s.b===0&&s[index]===data+count&&time===count*(y?14:12)+6,'final loop contract');
  }
 }
 return {cases,checks,instructions,failures:0,scope:'ordinary array summation, instruction-boundary callbacks and aggregate cycles; no physical bus timing'};
}
console.log(JSON.stringify(auditLoopTiming(machine),null,2));
