// Conditional DTC publication race, current FCC ROM.
import {readFileSync} from 'node:fs';
function audit(m){
 const check=(v,s)=>{if(!v)throw Error(s)},w=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
 const masks=[...m.slice(0xd9e3,0xda0b)];check(masks.length===40,"masks");
 let enabled=[];for(let g=0;g<10;g++)for(let j=0;j<16;j++){let off=2*g+(j<8?1:0),bit=1<<(j&7);if(masks[off]&masks[20+off]&bit)enabled.push({idx:g*16+j,off,bit,code:w(0xd4e3+(g*16+j)*8+6)})}
 check(enabled.length===46&&enabled.every(x=>x.code!==0),"mask domain");
 function page(ram){
 let p=0x1f62,A=3,B=0,X=0,Y=0,Z=false,C=false,stack=[],t=0,peak=0,scan=0,groups=0,emit=0,maxTable=0,readsOutside=0;
 const rd=q=>q>=0x1200?m[q]:(ram[q]??0),rw=q=>rd(q)*256+rd(q+1),wr=(q,v)=>{check(q<0x1200,"ROM write");ram[q]=v&255},sw=(q,v)=>{wr(q,v>>8);wr(q+1,v)},nz=(v,mask=255)=>Z=(v&mask)===0,cmp=(a,b,mask=255)=>{C=a<b;nz(a-b,mask)},byte=()=>m[p++],word=()=>byte()*256+byte(),d=()=>A*256+B,setD=v=>{A=v>>8&255;B=v&255;nz(v,65535)},push=v=>{stack.push(v&255);peak=Math.max(peak,stack.length)},pop=()=>{check(stack.length,"underflow");return stack.pop()};
 for(let step=0;step<5000;step++){
  let pc=p,o=byte(),dt=0,v,q,k,pg=0;if(o===0x18){pg=1;o=byte()}
  if(pc===0x2006)scan++;if(pc===0x2014)groups++;if(pc===0x2029){emit++;maxTable=Math.max(maxTable,(rd(0x499)&240)+B)}
  if([0x1fea,0x1ff8,0x1fbc].includes(pc)&&X>=0x149)readsOutside++;
  switch(o){
   case 0x8a:A|=byte();nz(A);dt=2;break;
   case 0x84:A&=byte();nz(A);dt=2;break;
   case 0xc4:B&=byte();nz(B);dt=2;break;
   case 0x8b:A=(A+byte())&255;nz(A);dt=2;break;
   case 0xc0:v=byte();C=B<v;B=B-v&255;nz(B);dt=2;break;
   case 0x81:cmp(A,byte());dt=2;break;
   case 0xc1:cmp(B,byte());dt=2;break;
   case 0x8c:cmp(pg?Y:X,word(),65535);dt=4+pg;break;
   case 0xc6:B=byte();nz(B);dt=2;break;
   case 0xcc:setD(word());dt=3;break;
   case 0xce:v=word();if(pg)Y=v;else X=v;nz(v,65535);dt=3+pg;break;
   case 0xb6:A=rd(word());nz(A);dt=4;break;
   case 0xf6:B=rd(word());nz(B);dt=4;break;
   case 0xb7:wr(word(),A);nz(A);dt=4;break;
   case 0xf7:wr(word(),B);nz(B);dt=4;break;
   case 0xfd:sw(word(),d());nz(d(),65535);dt=5;break;
   case 0x7f:wr(word(),0);Z=true;C=false;dt=6;break;
   case 0xa6:A=rd((pg?Y:X)+byte());nz(A);dt=4+pg;break;
   case 0xa4:A&=rd((pg?Y:X)+byte());nz(A);dt=4+pg;break;
   case 0xec:setD(rw((pg?Y:X)+byte()));dt=5+pg;break;
   case 0xed:sw((pg?Y:X)+byte(),d());nz(d(),65535);dt=5+pg;break;
   case 0xc3:v=d()+word();C=v>65535;setD(v);dt=4;break;
   case 0x3a:if(pg)Y=(Y+B)&65535;else X=(X+B)&65535;dt=3+pg;break;
   case 0x08:if(pg){Y=Y+1&65535;Z=Y===0}else{X=X+1&65535;Z=X===0}dt=3+pg;break;
   case 0x16:B=A;nz(B);dt=2;break;
   case 0x1b:v=A+B;C=v>255;A=v&255;nz(A);dt=2;break;
   case 0x44:C=!!(A&1);A>>>=1;nz(A);dt=2;break;
   case 0x5a:B=B-1&255;nz(B);dt=2;break;
   case 0x4a:A=A-1&255;nz(A);dt=2;break;
   case 0x5c:B=B+1&255;nz(B);dt=2;break;
   case 0x3d:v=A*B;C=!!(v&128);A=v>>8;B=v&255;dt=10;break;
   case 0x36:push(A);dt=3;break;
   case 0x37:push(B);dt=3;break;
   case 0x32:A=pop();dt=4;break;
   case 0x33:B=pop();dt=4;break;
   case 0x3c:v=pg?Y:X;push(v);push(v>>8);dt=4+pg;break;
   case 0x38:v=pop()*256+pop();if(pg)Y=v;else X=v;dt=5+pg;break;
   case 0x8f:v=pg?Y:X;if(pg)Y=d();else X=d();A=v>>8;B=v&255;dt=3+pg;break;
   case 0x20:case 0x27:case 0x26:case 0x23:case 0x22:case 0x24:case 0x25:k=sx(byte());if(o===0x20||o===0x27&&Z||o===0x26&&!Z||o===0x23&&(C||Z)||o===0x22&&!C&&!Z||o===0x24&&!C||o===0x25&&C)p+=k;dt=3;break;
   case 0x7e:q=word();check(q===0x1f17&&X===0x498&&!stack.length,"exit");return {cycles:t+3,peak,scan,groups,emit,maxTable,readsOutside,out:[rw(0x492),rw(0x494),rw(0x496)].filter(Boolean),cursor:rd(0x499),remaining:rd(0x49a)};
   default:throw Error("opcode "+hex(pc)+" "+hex(o));
  }t+=dt;check(p>=0x1f62&&p<0x20a7,"range "+hex(p))
 }throw Error("steps")
 }
 
const sig=(p,s)=>check(s.split(" ").every((v,i)=>m[p+i]===parseInt(v,16)),"signature "+hex(p));
sig(0x5b9c,"f6 01 0d 5c 24 02 c6 ff f7 01 0d aa 00 a7 00");
sig(0x5ebf,"0e ce 5e 8d f6 04 4e 3a 1a ee 00 c6 89 12 71 80 02 c6 20 bd 5b 0a");
let active=enabled.filter(e=>(m[0xd4e3+8*e.idx+3]&0xc0)===0xc0);
let producer=Array.from({length:4},(_,i)=>(w(0x5e8d+2*i)-0xd4e3)/8);
check(producer.every(i=>active.some(e=>e.idx===i)),"injector producer");
let cases=0,miss=0,correct=0,emptyContinuation=0,witness=null,by={};
for(let idx of producer){
 let added=active.find(e=>e.idx===idx),other=active.filter(e=>e.idx!==idx),row={cases:0,miss:0,correct:0};
 for(let i=0;i<other.length;i++)for(let j=i+1;j<other.length;j++)for(let k=j+1;k<other.length;k++){
  let existing=[other[i],other[j],other[k]],ram={0x10d:4,0x49a:0,0x499:0};
  for(let e of existing)ram[0x135+e.off]=(ram[0x135+e.off]??0)|e.bit;
  // Count already incremented by main, bitmap store pending; valid ISO
  // service-03 response occurs now. Resume main before next response.
  let first=page(ram);check(first.emit===3&&first.remaining===1,"first");
  ram[0x135+added.off]=(ram[0x135+added.off]??0)|added.bit;
  let second=page(ram);let exp=[...existing,added].sort((a,b)=>a.idx-b.idx).map(e=>e.code),out=[...first.out,...second.out];
  let lost=added.idx<existing[2].idx;
  check(lost?(out.join(",")===existing.map(e=>e.code).join(",")&&second.out.length===0):out.join(",")===exp.join(","),"oracle");
  cases++;row.cases++;if(lost){miss++;row.miss++;emptyContinuation++;if(!witness)witness={newIndex:idx,existing:existing.map(e=>e.idx),expected:exp,first,second,out}}else{correct++;row.correct++}
 }
 by[idx]=row;
}
return {cases,miss,correct,emptyContinuation,by,witness,scope:"Selected actual DTC response instructions; injected main count-before-bitmap publication gap at an unmasked caller. Initial existing bitmap triplets not proved jointly reachable. Not full scheduling, peripheral or engine execution."};
}

for(let p of process.argv.slice(2)){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));}
