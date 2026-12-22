import {machine} from './verify_fcc_binary_isr.mjs';

export function auditInherent(machine){
 const fixture=seq=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:seq}]});
 let cases=0,checks=0,failures=0;const examples=[],groups={};
 const ck=(v,ctx,what)=>{checks++;if(!v){failures++;if(examples.length<12)examples.push({ctx,what})}};
 const ctxCheck=(s,e)=>["a","b","x","y","sp","cc"].every(k=>s[k]===e[k]);
 const signed=n=>n<128?n:n-256;
 for(const op of [0x10,0x11,0x1b,0x3d]){const begin=cases,q=machine(fixture([op]));
  for(let a=0;a<256;a++)for(let b=0;b<256;b++)for(const cc of [0,0x21,0xde,0xff]){
   const i={a,b,x:0x1234,y:0x5678,sp:0x4ff,cc},e={...i};
   if(op===0x3d){const p=a*b;e.a=p>>8;e.b=p&255;e.cc=(cc&254)|((p&128)?1:0);}
   else{const add=op===0x1b,raw=add?a+b:a-b,v=(raw+256)%256,sr=add?signed(a)+signed(b):signed(a)-signed(b);
    e.cc=(cc&0xf0)|(v>=128?8:0)|(v===0?4:0)|(sr< -128||sr>127?2:0)|(raw<0||raw>255?1:0);
    if(add)e.cc=(e.cc&~32)|((a%16+b%16>=16)?32:0);
    if(op!==0x11)e.a=v;
   }
   q.start(0x8000,i);q.tick();cases++;const s=q.state(),ctx=[op,a,b,cc];
   ck(ctxCheck(s,e),ctx,"registers and CCR");ck(s.pc===0x8001&&s.steps===1,ctx,"PC");ck(q.clock()===(op===0x3d?10:2),ctx,"cycles");
  }groups[op.toString(16)]=cases-begin;
 }
 for(const op of [0x06,0x07,0x16,0x17]){const begin=cases,q=machine(fixture([op]));
  for(let v=0;v<256;v++)for(let cc=0;cc<256;cc++){
   const i={a:op===0x17?0x12:v,b:op===0x17?v:0x34,x:0x1234,y:0x5678,sp:0x4ff,cc},e={...i};
   if(op===6)e.cc=(v&~64)|(v&cc&64);
   else if(op===7)e.a=cc;
   else {if(op===0x16)e.b=v;else e.a=v;e.cc=(cc&0xf1)|(v>=128?8:0)|(v===0?4:0);}
   q.start(0x8000,i);q.tick();cases++;const s=q.state(),ctx=[op,v,cc];ck(ctxCheck(s,e),ctx,"registers and CCR");ck(s.pc===0x8001&&s.steps===1,ctx,"PC");ck(q.clock()===2,ctx,"cycles");
  }groups[op.toString(16)]=cases-begin;
 }
 const ops=[[0,0x30,"tsx"],[0x18,0x30,"tsy"],[0,0x35,"txs"],[0x18,0x35,"tys"],[0,0x31,"ins"],[0,0x34,"des"],[0,0x8f,"xgdx"],[0x18,0x8f,"xgdy"]];
 for(const [page,op,name] of ops){const begin=cases,seq=[...(page?[page]:[]),op],q=machine(fixture(seq));for(let v=0;v<65536;v++)for(const cc of [0,255]){
  const i={a:v>>8,b:v&255,x:v,y:(v+0x1234)&65535,sp:v,cc},e={...i};
  if(name==="tsx")e.x=(v+1)&65535;if(name==="tsy")e.y=(v+1)&65535;
  if(name==="txs")e.sp=(v+65535)&65535;if(name==="tys")e.sp=(i.y+65535)&65535;
  if(name==="ins")e.sp=(v+1)&65535;if(name==="des")e.sp=(v+65535)&65535;
  if(name==="xgdx"||name==="xgdy"){const k=name==="xgdx"?"x":"y";i[k]=(v+0x1357)&65535;e[k]=v;e.a=i[k]>>8;e.b=i[k]&255;}
  q.start(0x8000,i);q.tick();cases++;const s=q.state(),ctx=[name,v,cc];ck(ctxCheck(s,e),ctx,"registers and CCR");ck(s.pc===0x8000+seq.length&&s.steps===1,ctx,"PC");ck(q.clock()===(page?4:3),ctx,"cycles");
 }groups[name]=cases-begin;}
 return {cases,checks,failures,examples,groups,encodings:16};
}

const r=auditInherent(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
