import {machine} from './verify_fcc_binary_isr.mjs';
// Ordinary CPU-only byte transfers with logical peripheral callbacks.
// No ECU ROM, actual device, or physical bus timing claim.
export function auditByteHooks(machine){
 let cases=0,checks=0;const ck=(v,m)=>{checks++;if(!v)throw Error(m)};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const forms=[
  {name:'direct',page:0,delta:0x10,src:0x80,dst:0x82,oper:p=>[p],cost:3},
  {name:'extended',page:0,delta:0x30,src:0x3000,dst:0x3002,oper:p=>[p>>8,p&255],cost:4},
  {name:'indexed-X',page:0,delta:0x20,src:0x3000,dst:0x3002,oper:p=>[p-0x2ff0],cost:4},
  {name:'indexed-Y',page:0x18,delta:0x20,src:0x3000,dst:0x3002,oper:p=>[p-0x2ff0],cost:5}
 ];
 for(const f of forms)for(const reg of ['a','b'])for(const overrideRead of [false,true])for(const consumeWrite of [false,true]){
  const entry=0x2000,load=(reg==='a'?0x86:0xc6)+f.delta,store=load+1,prefix=f.page?[f.page]:[],ls=[...prefix,load,...f.oper(f.src)],ss=[...prefix,store,...f.oper(f.dst)],seq=[...ls,...ss,1];
  let events=[],q,supplied=0,accepted=null;
  q=machine({cpuOnly:true,chunks:[{start:entry,bytes:seq}]},{
   read:(p,m)=>{if(p===f.src){events.push(['read',p,m[p]]);if(overrideRead)return supplied;}},
   write:(p,v)=>{events.push(['write',p,v]);if(consumeWrite){accepted=v;return true;}return false;},
   readWord:()=>{throw Error('unexpected aggregate read');},writeWord:()=>{throw Error('unexpected aggregate write');},
   afterCycles:(m,total,cost,t)=>events.push(['cycles',total,cost,t.kind,t.loc,t.page,t.op,q.state().pc]),
   afterInstruction:(m,n)=>events.push(['step',n,q.clock()])
  });
  const init={a:0x12,b:0x34,x:0x2ff0,y:0x2ff0,sp:0x4ff};
  for(const v of [0,1,0x3f,0x7f,0x80,0x81,0xfe,0xff])for(let cc=0;cc<256;cc++){
   const raw=overrideRead?v^255:v;supplied=v;accepted=null;
   q.m[f.src]=raw;q.m[f.dst]=0x55;q.m[f.src-1]=0xa5;q.m[f.dst+1]=0x5a;
   q.start(entry,{...init,cc});events=[];q.tick();q.tick();q.tick();cases++;
   const p2=entry+ls.length,p3=p2+ss.length,c=f.cost;
   const expected=[['read',f.src,raw],['cycles',c,c,'instruction',entry,f.page,load,p2],['step',1,c],['write',f.dst,v],['cycles',2*c,c,'instruction',p2,f.page,store,p3],['step',2,2*c],['cycles',2*c+2,2,'instruction',p3,0,1,p3+1],['step',3,2*c+2]];
   ck(eq(events,expected),'callback sequence '+[f.name,reg,overrideRead,consumeWrite,v,cc]);
   const st=q.state();ck(st[reg]===v&&st[reg==='a'?'b':'a']===init[reg==='a'?'b':'a'],'accumulators');
   ck(st.cc===((cc&0xf1)|(v&128?8:0)|(v===0?4:0)),'CCR');
   ck(st.pc===p3+1&&st.steps===3&&q.clock()===2*c+2,'progress');
   ck(st.x===init.x&&st.y===init.y&&st.sp===init.sp,'context');
   ck(q.m[f.dst]===(consumeWrite?0x55:v)&&accepted===(consumeWrite?v:null),'write ownership');
   ck(q.m[f.src]===raw&&q.m[f.src-1]===0xa5&&q.m[f.dst+1]===0x5a,'source and canaries');
  }
 }
 return {cases,checks,failures:0,scope:'ordinary byte access callback and aggregate instruction timing, not physical bus timing'};
}
console.log(JSON.stringify(auditByteHooks(machine),null,2));
