// Exact selected ISO request validation, current CONFIG2=80.
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(v,s)=>{if(!v)throw Error(s)},w=p=>m[p]*256+m[p+1],hex=x=>x.toString(16).padStart(4,"0"),sx=x=>x<128?x:x-256;
 const sig=(p,s)=>check(s.split(" ").every((v,i)=>m[p+i]===parseInt(v,16)),"signature "+hex(p));
 sig(0x1e18,"b6 04 8e 81 68 27 03 7e 1e a7 b6 04 8f 81 6a 26 7e b6 04 90 84 f0 81 f0 26 75 ce 04 8e 4f bc 04 87 27 6c ab 00 08 bc 04 87 26 f8");
 sig(0x1f34,"8a 40 b7 04 91 ce 1a ea f6 04 92 f7 04 92 58 3a ee 00 6e 00");
 sig(0x1f48,"8a 40 b7 04 91 ce 1b 16 f6 04 92 f7 04 92 b6 04 93 b7 04 93 58 3a ee 00 6e 00");
 const t1=Array.from({length:22},(_,i)=>w(0x1aea+2*i)),t2=Array.from({length:14},(_,i)=>w(0x1b16+2*i));
 check(m[0xb812]===128,"CONFIG2");
 function validate(service,pid,frame,len,dtc,overflow,header,good){
  let ram={0x487:4,0x488:0x8e+len,0x48e:header===1?0x69:0x68,0x48f:header===2?0x6b:0x6a,0x490:header===3?0xe1:0xf1,0x491:service,0x492:pid,0x493:frame,0x10d:dtc,0x5d:overflow};
  let sum=0;for(let i=0;i<len;i++)sum+=ram[0x48e+i]??0;ram[0x48e+len]=(sum+Number(!good))&255;
  // End bytes overlap request fields at shorter lengths; oracle reads same bytes.
  let pc=0x1e18,A=0,B=0,X=0,C=false,Z=false,cycles=0,steps=0,scans=0;
  let rd=q=>q>=0x1200?m[q]:(ram[q]??0),rw=q=>rd(q)*256+rd(q+1),nz=(v,mask=255)=>Z=(v&mask)===0;
  let cmp=(a,b,mask=255)=>{C=a<b;nz(a-b,mask)},byte=()=>m[pc++],word=()=>byte()*256+byte();
  for(;steps<200;steps++){
   let p=pc,o=byte(),dt=0,v,q,d;
   if(p===0x1e3b)scans++;
   switch(o){
    case 0xb6:A=rd(word());nz(A);dt=4;break;
    case 0xf6:B=rd(word());nz(B);dt=4;break;
    case 0x96:A=rd(byte());nz(A);dt=3;break;
    case 0x81:cmp(A,byte());dt=2;break;
    case 0x84:A&=byte();nz(A);dt=2;break;
    case 0x85:nz(A&byte());dt=2;break;
    case 0x27:case 0x26:case 0x22:case 0x23:case 0x20:d=sx(byte());if(o===0x20||o===0x27&&Z||o===0x26&&!Z||o===0x22&&!C&&!Z||o===0x23&&(C||Z))pc+=d;dt=3;break;
    case 0x7e:pc=word();dt=3;break;
    case 0xce:X=word();nz(X,65535);dt=3;break;
    case 0x4f:A=0;Z=true;C=false;dt=2;break;
    case 0xbc:cmp(X,rw(word()),65535);dt=6;break;
    case 0xab:v=A+rd(X+byte());C=v>255;A=v&255;nz(A);dt=4;break;
    case 0x08:X=(X+1)&65535;nz(X,65535);dt=3;break;
    case 0xa1:cmp(A,rd(X+byte()));dt=4;break;
    case 0x05:v=(A*256+B)*2;C=v>65535;A=v>>8&255;B=v&255;nz(v,65535);dt=3;break;
    case 0xc3:v=A*256+B+word();C=v>65535;A=v>>8&255;B=v&255;nz(v,65535);dt=4;break;
    case 0x1a:check(byte()===0x83,"CPD");cmp(A*256+B,word(),65535);dt=5;break;
    case 0x8f:v=X;X=A*256+B;A=v>>8;B=v&255;dt=3;break;
    case 0xee:X=rw(X+byte());nz(X,65535);dt=5;break;
    case 0x8c:cmp(X,word(),65535);dt=4;break;
    case 0x0c:C=false;dt=2;break;
    case 0x0d:C=true;dt=2;break;
    case 0x39:return {carry:C,cycles:cycles+5,scans,ram};
    default:throw Error("opcode "+hex(p)+" "+hex(o));
   }cycles+=dt;check(pc>=0x1e18&&pc<0x1eeb,"range")
  }throw Error("step limit")
 }
 let cases=0,accepted=0,max=0,maxScan=0,by={};
 for(let service of [0,1,2,3,4,5,6,255])for(let pid=0;pid<256;pid++)for(let frame of [0,1,2,255])for(let len=0;len<=6;len++)for(let dtc of [0,1])for(let overflow of [80,81])for(let header of [0,1,2,3])for(let good of [false,true]){
  let r=validate(service,pid,frame,len,dtc,overflow,header,good),v=r.ram;
  let s=v[0x491],p=v[0x492],f=v[0x493],valid=len>0&&v[0x48e]===0x68&&v[0x48f]===0x6a&&(v[0x490]&240)===240&&good;
  valid=valid&&(s===1?len===5&&!!t1[p]&&p!==18:s===2?len===6&&!!t2[p]&&f===0:s===3?len===4&&dtc!==0:s===4?len===4&&overflow>80:s===5?len===6&&(f===1||f===2):false);
  check(r.carry===valid,"oracle "+JSON.stringify({service,pid,frame,len,dtc,overflow,header,good,r,valid}));cases++;accepted+=Number(valid);max=Math.max(max,r.cycles);maxScan=Math.max(maxScan,r.scans);let k=String(s);if(s>=1&&s<=5){let z=by[k]??={max:0,accepted:0};z.max=Math.max(z.max,r.cycles);z.accepted+=Number(valid)}
 }
 // Every legal RX pointer starts at 048E and advances no further than 0494.
 const rx=Array.from({length:7},(_,i)=>0x48e+i);
 for(let p of rx)check(rx.includes(p===0x494?p:p+1),"RX closure");
 return {cases,accepted,maxCycles:max,maxChecksumIterations:maxScan,by,pid1:t1.map(hex),pid2:t2.map(hex),enabledService1:t1.flatMap((v,i)=>v&&i!==18?[i]:[]),enabledService2:t2.flatMap((v,i)=>v?[i]:[]),rx:rx.map(hex),scope:"Actual selected validator instructions. Header/payload fixtures and valid RX pointer domain only; no asynchronous writes, full response or IRQ execution."}
}
for(let p of process.argv.slice(2)){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2))}
