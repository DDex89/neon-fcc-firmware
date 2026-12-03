// Selected IC3/TOF machine instructions, static TCNT/capture samples; repeat model conditional.
import {readFileSync} from 'node:fs';
function verify(m){
 const check=(v,s)=>{if(!v)throw Error(s)};
 const sig="ce 10 00 7f 04 78 86 80 a7 25 1c 24 80 ec 0e 1a a3 14 24 03 7c 04 78 3b ce 10 00 86 80 a7 25 a6 0e 81 3f 24 03 7c 04 78 3b";
 check(sig.split(" ").every((v,i)=>m[0x7965+i]===parseInt(v,16)),"minor signatures");
 function run(pc,tc,cap,count,flags=0x81,mask=0x11){
  let A=0,B=0,X=0,C=false,t=12,trace={},ic3flag=1;
  const read=a=>a===0x100e?tc>>8:a===0x100f?tc&255:a===0x1014?cap>>8:a===0x1015?cap&255:a===0x1024?mask:a===0x1025?flags:a===0x0478?count:0;
  const write=(a,v)=>{v&=255;if(a===0x1025)flags&=~v;else if(a===0x1024)mask=v;else if(a===0x0478)count=v;else if(a===0x1023)ic3flag&=~v;else throw Error("write")};
  const byte=()=>m[pc++],word=()=>byte()*256+byte(),rw=a=>read(a)*256+read(a+1);
  for(let i=0;i<32;i++){let at=pc,o=byte(),a,v,dt;switch(o){
   case 0xce:X=word();dt=3;break;
   case 0x7f:write(word(),0);dt=6;break;
   case 0x86:A=byte();dt=2;break;
   case 0xa7:write(X+byte(),A);dt=4;break;
   case 0x1c:a=X+byte();write(a,read(a)|byte());dt=7;break;
   case 0xec:v=rw(X+byte());A=v>>8;B=v&255;dt=5;break;
   case 0x1a:check(byte()===0xa3,"CPD");C=A*256+B<rw(X+byte());dt=7;break;
   case 0x24:v=byte();if(!C)pc+=v<128?v:v-256;dt=3;break;
   case 0x7c:a=word();write(a,read(a)+1);dt=6;break;
   case 0xa6:A=read(X+byte());dt=4;break;
   case 0x81:C=A<byte();dt=2;break;
   case 0x3b:return {cycles:t+12,count,flags,mask,ic3flag,trace};
   default:throw Error("opcode "+o.toString(16)+" at "+at.toString(16)+" trace "+JSON.stringify(trace));
  }t+=dt;trace[at.toString(16)]=t;}throw Error("steps")
 }
 let ic3=0,tof=0,ic3cycles=new Set(),tofcycles=new Set(),mismatches=0;
 for(let tc=0;tc<65536;tc++){
  for(let cap of [0,65535,tc,(tc-1)&65535,(tc+1)&65535]){
   let z=run(0x7965,tc,cap,123);ic3++;ic3cycles.add(z.cycles);
   if(z.count!==Number(tc<cap)||z.flags!==1||z.mask!==0x91||z.ic3flag!==1)mismatches++;
  }
  for(let count of [0,1,3,254,255]){
   let z=run(0x797d,tc,0,count);tof++;tofcycles.add(z.cycles);
   if(z.count!==((count+Number(tc<0x3f00))&255)||z.flags!==1||z.mask!==0x11)mismatches++;
  }
 }
 let repeat=[];for(let dur of [100,1000,4000,10000]){
  let t=0,k=0,tc=0x2000,cap=tc,count=0;
  while(t<dur){let z=run(0x7965,(tc+Math.floor((t+34)/4))&65535,cap,count);t+=z.cycles;k++;count=z.count;}
  repeat.push({durationCycles:dur,services:k,firstReleaseAtOrAfter:t,count});
 }
 let underflow=0,valid=0;for(let cap=0xff00;cap<=0xffff;cap++)for(let rise=0;rise<256;rise++){
   let d=(rise-cap)&65535;if(((0-Number(rise<cap))&255)===255)underflow++;
   if(((1-Number(rise<cap))&255)===0&&d===65536+rise-cap)valid++;
 }
 check(!mismatches,"mismatch "+mismatches);return {ic3,tof,mismatches,ic3cycles:[...ic3cycles],tofcycles:[...tofcycles],ic3Trace:run(0x7965,0,65535,0),tofTrace:run(0x797d,0,0,0),repeat,underflow,valid};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(verify(m),null,2));}
