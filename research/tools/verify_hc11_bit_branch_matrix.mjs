import {machine} from './verify_fcc_binary_isr.mjs';

export function auditBitsAndBranch(machine){
 const fixture=(seq,entry=0x8000)=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},...seq.map((v,i)=>({start:(entry+i)&65535,bytes:[v]}))]});
 let cases=0,checks=0,failures=0;const examples=[],groups={};
 const ck=(v,ctx,what)=>{checks++;if(!v){failures++;if(examples.length<16)examples.push({ctx,what})}};
 const signed8=n=>n<128?n:n-256;
 const i0={a:0x12,b:0x34,x:0x3000,y:0x4000,sp:0x4ff};
 const same=s=>Object.keys(i0).every(k=>s[k]===i0[k]);
 for(const [mode,page,prefix,addr,disp,cost] of [["DIR",0,0x12,0xff,0xff,6],["X",0,0x1c,0x30ff,0xff,7],["Y",0x18,0x1c,0x40ff,0xff,8]]){
  const begin=cases;
  for(const kind of ["BRSET","BRCLR","BSET","BCLR"]){
   const index=["BRSET","BRCLR","BSET","BCLR"].indexOf(kind),op=prefix+(mode==="DIR"?index:(index+2)%4),branch=index<2;
   const seq=[...(page?[page]:[]),op,disp,0,...(branch?[0]:[])],maskAt=0x8000+seq.length-(branch?2:1),q=machine(fixture(seq));
   for(let mask=0;mask<256;mask++){q.m[maskAt]=mask;
    for(let val=0;val<256;val++)for(const cc of [0,0x21,0xde,0xff]){
     const offset=(val+mask)&255;if(branch)q.m[maskAt+1]=offset;
     q.m[addr]=val;q.m[addr-1]=0xa5;q.m[addr+1]=0x5a;
     const result=branch?val:index===2?val|mask:val&~mask,take=branch&&(index===0?(val&mask)===mask:(val&mask)===0);
     const expCC=branch?cc:(cc&0xf1)|(result>=128?8:0)|(result===0?4:0);
     q.start(0x8000,{...i0,cc});q.tick();const s=q.state(),ctx=[mode,kind,mask,val,cc];cases++;
     ck(s.pc===((0x8000+seq.length+(take?signed8(offset):0))&65535)&&s.steps===1,ctx,"PC");
     ck(s.cc===expCC&&same(s),ctx,"CCR/context");ck(q.m[addr]===result&&q.m[addr-1]===0xa5&&q.m[addr+1]===0x5a,ctx,"memory/canaries");ck(q.clock()===cost,ctx,"cycles");
    }
   }
  }groups[mode]=cases-begin;
 }
 const begin=cases;
 for(const entry of [0,0xff,0xfffe,0xffff])for(let op=0x20;op<=0x2f;op++){
  const q=machine(fixture([op,0],entry));
  for(let off=0;off<256;off++){q.m[(entry+1)&65535]=off;for(let cc=0;cc<256;cc++){
   const C=cc&1,V=(cc>>1)&1,Z=(cc>>2)&1,N=(cc>>3)&1;
   // Truth tables independent of model's array of logical expressions.
   const conditionMasks=[0xffff,0,0x0505,0xfafa,0x5555,0xaaaa,0x0f0f,0xf0f0,0x3333,0xcccc,0x00ff,0xff00,0xcc33,0x33cc,0x0c03,0xf3fc];
   const take=(conditionMasks[op-0x20]>>(cc&15))&1;
   q.start(entry,{...i0,cc});q.tick();const s=q.state(),ctx=[entry,op,off,cc];cases++;
   ck(s.pc===((entry+2+(take?signed8(off):0))&65535),ctx,"branch PC");ck(s.cc===cc&&same(s),ctx,"context");ck(s.steps===1&&q.clock()===3,ctx,"steps/cycles");
  }}
 }groups.relative=cases-begin;
 return {cases,checks,failures,examples,groups,encodings:28};
}

const r=auditBitsAndBranch(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
