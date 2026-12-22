import {machine} from './verify_fcc_binary_isr.mjs';

export function auditWord(machine){
 const edge=[0,1,2,0x7f,0x80,0xff,0x100,0x101,0x7ffe,0x7fff,0x8000,0x8001,0xff00,0xfffe,0xffff];
 const all=Array.from({length:65536},(_,i)=>i),rhsEdge=[0,1,0xff,0x100,0x7fff,0x8000,0x8001,0xffff];
 const modes=[["IMM",0,[0,0],null,4],["DIR",0x10,[0xff],0xff,5],["INDX",0x20,[0xff],0xffff,6],["EXT",0x30,[0xff,0xff],0xffff,6],["INDY",0x20,[0xff],0xffff,6]];
 const arith=[["ADDD","d",0xc3,[0,0,0,0,0x18],false],["SUBD","d",0x83,[0,0,0,0,0x18],true],["CPD","d",0x83,[0x1a,0x1a,0x1a,0x1a,0xcd],true],["CPX","x",0x8c,[0,0,0,0,0xcd],true],["CPY","y",0x8c,[0x18,0x18,0x1a,0x18,0x18],true]];
 const ls=[["d",0xcc,[0,0,0,0,0x18]],["sp",0x8e,[0,0,0,0,0x18]],["x",0xce,[0,0,0,0,0xcd]],["y",0xce,[0x18,0x18,0x1a,0x18,0x18]]];
 const fixture=seq=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:seq}]});
 let cases=0,checks=0,failures=0;const examples=[],byGroup={};
 const ck=(v,ctx,what)=>{checks++;if(!v){failures++;if(examples.length<16)examples.push({ctx,what})}};
 const signed=n=>n<32768?n:n-65536;
 const set=(i,k,v)=>{if(k==="d"){i.a=v>>8;i.b=v&255;}else i[k]=v;};
 const get=(i,k)=>k==="d"?i.a*256+i.b:i[k];
 const wordAt=(cpu,p)=>cpu.m[p]*256+cpu.m[(p+1)&65535];
 const write=(cpu,p,v)=>{cpu.m[p]=v>>8;cpu.m[(p+1)&65535]=v&255;};
 function setup(mode,reg,lhs,seed,operand){
  const i={a:0x12,b:0x34,x:0x3200,y:0x4200,sp:0x4ff,cc:seed};
  if(mode==="INDX")i.x=0xff00;if(mode==="INDY")i.y=0xff00;
  set(i,reg,lhs);let addr=operand;
  if(mode==="INDX")addr=(i.x+255)&65535;
  if(mode==="INDY")addr=(i.y+255)&65535;
  return {i,addr};
 }
 function safe(p){return p!==null&&[p,(p+1)&65535].every(a=>!(a>=0x8000&&a<=0x8005)&&!(a>=0x9000&&a<=0x900b)&&!(a>=0x9100&&a<=0x9107)&&a!==0xffee&&a!==0xffef&&a!==0x1023&&a!==0x1025);}
 let skipped=0;
 for(const [name,reg,base,pages,sub] of arith){const begin=cases;
 for(let mi=0;mi<modes.length;mi++){const [mode,delta,oper,addr0,cyc]=modes[mi],page=pages[mi],seq=[...(page?[page]:[]),base+delta,...oper],cpu=machine(fixture(seq));
  for(const lhs of mi===0?all:edge)for(const rhs of mi===0?rhsEdge:edge)for(const seed of [0x00,0xff]){
   const {i,addr}=setup(mode,reg,lhs,seed,addr0),p=mi===0?0x8000+(page?2:1):addr;
   if(mi!==0&&!safe(p)){skipped++;continue;}
   write(cpu,p,rhs);const raw=sub?lhs-rhs:lhs+rhs,v=(raw+65536)%65536,sr=sub?signed(lhs)-signed(rhs):signed(lhs)+signed(rhs);
   const expected={...i,cc:(seed&0xf0)|(v>=32768?8:0)|(v===0?4:0)|(sr< -32768||sr>32767?2:0)|(raw<0||raw>65535?1:0)};
   if(!name.startsWith("CP"))set(expected,reg,v);
   cpu.start(0x8000,i);cpu.tick();const st=cpu.state(),ctx=[name,mode,lhs,rhs,seed];cases++;
   ck(["a","b","x","y","sp"].every(k=>st[k]===expected[k]),ctx,"registers");
   ck(st.cc===expected.cc,ctx,"CCR");ck(st.pc===0x8000+seq.length&&st.steps===1,ctx,"PC");
   ck(cpu.clock()===cyc+(page?1:0),ctx,"cycles");ck(wordAt(cpu,p)===rhs,ctx,"operand unchanged");
  }
 }byGroup[name]=cases-begin;}
 for(const [reg,base,pages] of ls)for(const store of [false,true]){const begin=cases;
 for(let mi=store?1:0;mi<modes.length;mi++){const [mode,delta,oper,addr0,cyc]=modes[mi],page=pages[mi],seq=[...(page?[page]:[]),base+delta+(store?1:0),...oper],cpu=machine(fixture(seq));
  for(const val of mi===0?all:edge)for(const seed of [0,0x21,0xde,0xff]){
   const {i,addr}=setup(mode,reg,store?val:0x1234,seed,addr0),p=mi===0?0x8000+(page?2:1):addr;
   if(mi!==0&&!safe(p)){skipped++;continue;}
   write(cpu,p,store?val^0xffff:val);const expected={...i,cc:(seed&0xf1)|(val>=32768?8:0)|(val===0?4:0)};if(!store)set(expected,reg,val);
   cpu.start(0x8000,i);cpu.tick();const st=cpu.state(),ctx=[reg,store,mode,val,seed];cases++;
   ck(["a","b","x","y","sp"].every(k=>st[k]===expected[k]),ctx,"registers");
   ck(st.cc===expected.cc,ctx,"CCR");ck(st.pc===0x8000+seq.length&&st.steps===1,ctx,"PC");
   ck(cpu.clock()===cyc-1+(page?1:0),ctx,"cycles");ck(wordAt(cpu,p)===val,ctx,"word");
  }
 }byGroup[(store?"ST":"LD")+reg.toUpperCase()]=cases-begin;}
 return {cases,checks,failures,examples,skipped,byGroup,encodings:61};
}

const r=auditWord(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
