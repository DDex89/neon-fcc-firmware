import {machine} from './verify_fcc_binary_isr.mjs';

export function auditStackControl(machine){
 const fixture=(seq,entry=0x8000,extra=[])=>({cpuOnly:true,chunks:[...seq.map((v,i)=>({start:(entry+i)&65535,bytes:[v]})),...extra]});
 const base={a:0x12,b:0x34,x:0x3000,y:0x4000,sp:0x4ff,cc:0};
 let cases=0,checks=0,failures=0;const examples=[],groups={};
 const ck=(v,ctx,what)=>{checks++;if(!v){failures++;if(examples.length<16)examples.push({ctx,what})}};
 const same=(s,e)=>Object.keys(base).every(k=>s[k]===e[k]);
 const put=(q,p,v)=>{q.m[p&65535]=v;};
 const get=(q,p)=>q.m[p&65535];
 let begin=cases;
 for(const isB of [false,true])for(const [pg,op,oper,addr,cost] of [[0,0x97,[0xff],0xff,3],[0,0xa7,[0xff],0x30ff,4],[0,0xb7,[0xff,0xff],0xffff,4],[0x18,0xa7,[0xff],0x40ff,5]]){
  const seq=[...(pg?[pg]:[]),op+(isB?0x40:0),...oper],q=machine(fixture(seq));
  for(let v=0;v<256;v++)for(let cc=0;cc<256;cc++){
   const i={...base,[isB?"b":"a"]:v,cc},e={...i,cc:(cc&0xf1)|(v>=128?8:0)|(v===0?4:0)};put(q,addr,255-v);put(q,addr-1,0xa5);put(q,addr+1,0x5a);
   q.start(0x8000,i);q.tick();cases++;const s=q.state(),ctx=[isB,pg,op,v,cc];
   ck(same(s,e),ctx,"registers/CCR");ck(get(q,addr)===v&&get(q,addr-1)===0xa5&&get(q,addr+1)===0x5a,ctx,"memory/canaries");ck(s.pc===0x8000+seq.length&&s.steps===1&&q.clock()===cost,ctx,"PC/cycles");
  }
 }groups.byteStores=cases-begin;
 begin=cases;
 for(const [op,mask,on] of [[1,0,0],[0x0a,2,0],[0x0b,2,1],[0x0c,1,0],[0x0d,1,1],[0x0e,16,0],[0x0f,16,1]]){
  const q=machine(fixture([op]));for(let cc=0;cc<256;cc++){
   const i={...base,cc},e={...i,cc:on?cc|mask:cc&~mask};q.start(0x8000,i);q.tick();cases++;const s=q.state();
   ck(same(s,e),[op,cc],"flag only");ck(s.pc===0x8001&&s.steps===1&&q.clock()===2,[op,cc],"PC/cycles");
  }
 }groups.flags=cases-begin;
 begin=cases;
 const stack=[["a",0,0x36,0x32,1,3,4],["b",0,0x37,0x33,1,3,4],["x",0,0x3c,0x38,2,4,5],["y",0x18,0x3c,0x38,2,5,6]];
 for(const [reg,pg,push,pull,n,cp,cl] of stack){
  const seq=[...(pg?[pg]:[]),push,...(pg?[pg]:[]),pull],q=machine(fixture(seq));
  for(const sp of [0,1,0xff,0x100,0x4ff,0xfffe,0xffff])for(const val of n===1?[0,1,0x7f,0x80,0xff]:[0,1,0xff,0x100,0x7fff,0x8000,0xffff])for(let cc=0;cc<256;cc++){
   const i={...base,[reg]:val,sp,cc};put(q,sp+1,0xa5);put(q,sp-n,0x5a);for(let j=0;j<n;j++)put(q,sp-j,0xcc);
   q.start(0x8000,i);q.tick();cases++;const s=q.state(),ctx=[reg,sp,val,cc];
   ck(same(s,{...i,sp:(sp-n)&65535}),ctx,"push registers");ck(get(q,sp)===(val&255)&&(n===1||get(q,sp-1)===(val>>8)),ctx,"push order");
   ck(s.pc===0x8000+(pg?2:1)&&q.clock()===cp,ctx,"push timing");
   // Replace the stacked value to ensure PUL is not merely a no-op.
   const v=val^(n===1?255:65535);put(q,sp,v&255);if(n===2)put(q,sp-1,v>>8);q.tick();
   ck(same(q.state(),{...i,[reg]:v}),ctx,"pull result");ck(q.state().pc===0x8000+seq.length&&q.state().steps===2&&q.clock()===cp+cl,ctx,"pull timing");ck(get(q,sp+1)===0xa5&&get(q,sp-n)===0x5a,ctx,"stack canaries");
  }
 }groups.stackPairs=cases-begin;
 begin=cases;
 for(const [name,seq,target,cost,isCall] of [["JMPext",[0x7e,0x20,0x00],0x2000,3,false],["JMPx",[0x6e,0xff],0x30ff,3,false],["JMPy",[0x18,0x6e,0xff],0x40ff,4,false],["JSRdir",[0x9d,0x42],0x42,5,true],["JSRext",[0xbd,0x20,0x00],0x2000,6,true],["JSRx",[0xad,0xff],0x30ff,6,true],["JSRy",[0x18,0xad,0xff],0x40ff,7,true]]){
  for(const entry of [0x8000,0xfffe,0xffff]){const q=machine(fixture(seq,entry,[{start:target,bytes:[0x39]}]));
   for(const sp of [0x4ff,0x6000])for(let cc=0;cc<256;cc++){
    const i={...base,sp,cc},ret=(entry+seq.length)&65535;q.start(entry,i);put(q,sp+1,0xa5);put(q,sp-2,0x5a);q.tick();cases++;const ctx=[name,entry,sp,cc];
    ck(q.state().pc===target&&same(q.state(),{...i,sp:(sp-(isCall?2:0))&65535}),ctx,"destination/context");ck(q.clock()===cost,ctx,"timing");
    if(isCall){ck(get(q,sp)===(ret&255)&&get(q,sp-1)===(ret>>8),ctx,"return stack");q.tick();ck(q.state().pc===ret&&same(q.state(),i)&&q.clock()===cost+5,ctx,"RTS");ck(get(q,sp+1)===0xa5&&get(q,sp-2)===0x5a,ctx,"canaries");}
   }
  }
 }groups.jumpsCalls=cases-begin;
 begin=cases;
 for(const entry of [0x8000,0xfffe,0xffff]){const q=machine(fixture([0x8d,0],entry));for(let off=0;off<256;off++){put(q,entry+1,off);for(const sp of [0x4ff,0x6000])for(const cc of [0,255]){
  const i={...base,sp,cc},ret=(entry+2)&65535,target=(ret+(off<128?off:off-256))&65535;q.start(entry,i);q.tick();cases++;const ctx=[entry,off,sp,cc];
  ck(q.state().pc===target&&same(q.state(),{...i,sp:sp-2}),ctx,"BSR destination");ck(get(q,sp)===(ret&255)&&get(q,sp-1)===(ret>>8),ctx,"BSR frame");ck(q.clock()===6&&q.state().steps===1,ctx,"BSR timing");
 }}}groups.bsr=cases-begin;
 return {cases,checks,failures,examples,groups,encodings:32};
}

const r=auditStackControl(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
