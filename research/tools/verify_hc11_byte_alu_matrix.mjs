import {machine} from './verify_fcc_binary_isr.mjs';

export function auditByteALU(machine){
 const groups=[0x80,0xc0], kinds=[0,1,2,4,5,6,8,9,10,11];
 const modes=[{name:"IMM",page:0,delta:0,operand:[0],address:null,cycles:2},
 {name:"DIR",page:0,delta:0x10,operand:[0x81],address:0x81,cycles:3},
 {name:"INDX",page:0,delta:0x20,operand:[0xff],address:0x30ff,cycles:4},
 {name:"EXT",page:0,delta:0x30,operand:[0x31,0x02],address:0x3102,cycles:4},
 {name:"INDY",page:0x18,delta:0x20,operand:[0xff],address:0x40ff,cycles:5}];
 const fixture=seq=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:seq}]});
 const signed=n=>n<128?n:n-256,all=Array.from({length:256},(_,i)=>i),edge=[0,1,2,7,8,15,16,31,63,64,126,127,128,129,191,254,255];
 let cases=0,checks=0,failures=0;const examples=[],byMode={};
 const ck=(ok,ctx,what)=>{checks++;if(!ok){failures++;if(examples.length<16)examples.push({ctx,what});}};
 for(const mode of modes){const begin=cases;for(const base of groups)for(const kind of kinds){
  const op=base+mode.delta+kind,isB=base===0xc0,seq=[...(mode.page?[mode.page]:[]),op,...mode.operand],cpu=machine(fixture(seq));
  for(const rhs of all){if(mode.address===null)cpu.m[0x8001]=rhs;else cpu.m[mode.address]=rhs;
   for(const lhs of mode.name==="IMM"?all:edge)for(const seed of [0x00,0x21,0xde,0xff]){
    const i={a:isB?0x39:lhs,b:isB?lhs:0x72,x:0x3000,y:0x4000,sp:0x4ff,cc:seed};
    let result=lhs,carry=seed&1,half=seed&32,overflow=0;
    if([0,1,2,9,11].includes(kind)){
     const sub=kind<=2,cin=kind===2||kind===9?seed&1:0,raw=sub?lhs-rhs-cin:lhs+rhs+cin;
     result=(raw+256)%256;carry=+(raw<0||raw>255);
     const sr=sub?signed(lhs)-signed(rhs)-cin:signed(lhs)+signed(rhs)+cin;overflow=+(sr< -128||sr>127);
     if(!sub)half=((lhs%16+rhs%16+cin)>=16)?32:0;
    }else if(kind===4||kind===5)result=lhs&rhs;else if(kind===6)result=rhs;else if(kind===8)result=lhs^rhs;else if(kind===10)result=lhs|rhs;
    const expected=(seed&0xd0)|half|(result>=128?8:0)|(result===0?4:0)|overflow*2|carry;
    cpu.start(0x8000,i);cpu.tick();const st=cpu.state();cases++;
    const ctx=[mode.name,op,lhs,rhs,seed];
    ck((isB?st.b:st.a)===(kind===1||kind===5?lhs:result),ctx,"result");
    ck(st.cc===expected,ctx,"CCR");
    ck((isB?st.a:st.b)===(isB?i.a:i.b)&&st.x===i.x&&st.y===i.y&&st.sp===i.sp,ctx,"context");
    ck(st.pc===0x8000+seq.length&&st.steps===1,ctx,"PC/steps");
    ck(cpu.clock()===mode.cycles,ctx,"cycles");
    ck(cpu.m[mode.address===null?0x8001:mode.address]===rhs,ctx,"operand unchanged");
   }
  }
 }byMode[mode.name]=cases-begin;}
 return {cases,checks,failures,examples,byMode,encodings:100};
}

const r=auditByteALU(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
