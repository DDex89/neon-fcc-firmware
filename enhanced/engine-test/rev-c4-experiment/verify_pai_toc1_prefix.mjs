// Exact selected PAI execution and TOC1 rearm arithmetic; no hardware simulation.
// node verify_pai_toc1_prefix.mjs <C3-or-compatible-C4.bin>
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(v,s)=>{if(!v)throw Error(s)},hex=x=>x.toString(16).padStart(4,"0"),sx=x=>x<128?x:x-256;
 const sig=(p,s)=>check(s.split(" ").every((v,i)=>m[p+i]===parseInt(v,16)),"signature "+hex(p));
 sig(0x78ec,"ce 10 00 a6 26 48 48 48 16 e8 00 c4 80 26 49 85 80 27 1b 1e 00 04 07 14 74 03 86 0f 20 08 15 74 02 14 74 01 86 07 b7 04 49 14 75 c0 20 10 15 74 01 15 75 80 b6 04 49 84 f8 8a 03 b7 04 49 12 75 20 10 86 ff b7 01 4e 5f d7 d1 96 d2 81 0a 26 02 d7 d2 15 75 04 14 75 23 86 10 a7 25 96 f3 16 c4 0f c1 04 25 04 80 04 97 f3 3b");
 sig(0x1219,"ce 10 00 18 ce 04 00 86 80 a7 23 ec 0e c3 03 b9 ed 16 1d 22 80 7c 00 b4");
 function pai(edge,cam,crank,sync,ptr,f3,event){
  let ram={0x1026:edge?16:0,0x1000:(cam?128:0)|(crank?4:0),0x74:0xa2,0x75:sync?0x24:4,0x449:event,0x14e:17,0xd1:37,0xd2:ptr?10:9,0xf3:f3,0x1025:0xff};
  let p=0x78ec,A=0,B=0,X=0,Z=false,C=false,t=12,trace=[],port1=null,port2=null,clear=null;
  function rd(q){return ram[q]??0}function wr(q,v){ram[q]=v&255}function nz(v){Z=(v&255)===0}
  const byte=()=>m[p++],word=()=>byte()*256+byte();
  for(let step=0;step<60;step++){
   let pc=p,o=byte(),dt=0,v,q,k,d,taken=false;
   switch(o){
    case 0xce:X=word();dt=3;break;
    case 0xa6:A=rd(X+byte());nz(A);dt=4;break;
    case 0x48:C=!!(A&128);A=A<<1&255;nz(A);dt=2;break;
    case 0x16:B=A;nz(B);dt=2;break;
    case 0xe8:B^=rd(X+byte());nz(B);dt=4;port1=t+dt;break;
    case 0xc4:B&=byte();nz(B);dt=2;break;
    case 0x85:nz(A&byte());dt=2;break;
    case 0x81:v=byte();C=A<v;nz(A-v);dt=2;break;
    case 0xc1:v=byte();C=B<v;nz(B-v);dt=2;break;
    case 0x26:case 0x27:case 0x25:case 0x20:d=sx(byte());taken=o===0x26?!Z:o===0x27?Z:o===0x25?C:true;if(taken)p+=d;dt=3;break;
    case 0x12:case 0x1e:q=byte()+(o===0x1e?X:0);k=byte();d=sx(byte());if((rd(q)&k)===k)p+=d;dt=o===0x1e?7:6;if(o===0x1e)port2=t+dt;break;
    case 0x14:case 0x15:q=byte();k=byte();v=o===0x14?rd(q)|k:rd(q)&~k;wr(q,v);nz(v);dt=6;break;
    case 0x86:A=byte();nz(A);dt=2;break;
    case 0x96:A=rd(byte());nz(A);dt=3;break;
    case 0xb6:A=rd(word());nz(A);dt=4;break;
    case 0x84:A&=byte();nz(A);dt=2;break;
    case 0x8a:A|=byte();nz(A);dt=2;break;
    case 0x80:v=byte();C=A<v;A=A-v&255;nz(A);dt=2;break;
    case 0xb7:wr(word(),A);nz(A);dt=4;break;
    case 0x97:wr(byte(),A);nz(A);dt=3;break;
    case 0xd7:wr(byte(),B);nz(B);dt=3;break;
    case 0x5f:B=0;Z=true;C=false;dt=2;break;
    case 0xa7:q=X+byte();if(q===0x1025){wr(q,rd(q)&~A);clear=t+4}else wr(q,A);nz(A);dt=4;break;
    case 0x3b:trace.push(pc);return {ram,t:t+12,trace,port1,port2,clear};
    default:throw Error("unknown "+hex(pc)+" "+hex(o));
   }t+=dt;trace.push(pc);check(p>=0x78ec&&p<=0x7955,"PC range")
  }throw Error("budget")
 }
 let groups={},paths=new Set(),cases=0;
 for(let edge of [0,1])for(let cam of [0,1])for(let crank of [0,1])for(let sync of [0,1])for(let ptr of [0,1])for(let f3=0;f3<256;f3++)for(let event=0;event<16;event++){
  let r=pai(edge,cam,crank,sync,ptr,f3,event),match=edge===cam;
  let f74=0xa2,f75=sync?0x24:4,evt=event;
  if(match){if(edge){f74=crank?(f74&~2)|1:f74|3;evt=crank?7:15;f75|=0xc0}else{f74&=~1;f75&=~0x80;evt=(event&0xf8)|3}f75=(f75&~4)|0x23;}
  let refresh=match&&!sync;
  check(r.ram[0x74]===f74&&r.ram[0x75]===f75&&r.ram[0x449]===evt,"sync semantics");
  check(r.ram[0x14e]===(refresh?255:17)&&r.ram[0xd1]===(refresh?0:37)&&r.ram[0xd2]===(refresh&&ptr?0:ptr?10:9),"refresh");
  check(r.ram[0xf3]===((f3&15)>=4?f3-4:f3)&&r.ram[0x1025]===0xef,"F3 / W1C");
  check(r.ram[0x1026]===(edge?16:0),"PACTL unexpectedly changed");
  let key=match?(edge?(crank?"match-high-crank-high":"match-high-crank-low"):"match-low"):"level-mismatch";
  let g=groups[key]??={cases:0,min:1e9,max:0,flagClearMin:1e9,flagClearMax:0,camSample:r.port1,crankSample:r.port2};
  g.cases++;g.min=Math.min(g.min,r.t);g.max=Math.max(g.max,r.t);g.flagClearMin=Math.min(g.flagClearMin,r.clear);g.flagClearMax=Math.max(g.flagClearMax,r.clear);check(g.camSample===r.port1&&g.crankSample===r.port2,"sample offset");paths.add(r.trace.join(","));cases++;
 }
 let wraps=0,min=Infinity,max=0,fixtures=0;
 for(let counter=0;counter<65536;counter++)for(let sub=0;sub<4;sub++){
  let read=counter*4+sub,write=read+9,target=(counter+953)&65535;
  let next=(counter+953)*4;check(((next/4)&65535)===target&&next>write,"target");
  let gap=next-read+30;min=Math.min(min,gap);max=Math.max(max,gap);wraps+=Number(counter+953>=65536);fixtures++;
 }
 return {pai:{cases,paths:paths.size,groups},toc1:{fixtures,wraps,entryToFlagClear:25,entryToRead:30,entryToWrite:39,entryToMaskClear:46,nextMatchFromEntry:[min,max]},notes:"Ideal instruction-end timing; PAI fixed GPIO level, full selected routine. TOC1 prefix and counter arithmetic only, not full ISR or hardware."};
}
const b=readFileSync(process.argv[2]);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));
