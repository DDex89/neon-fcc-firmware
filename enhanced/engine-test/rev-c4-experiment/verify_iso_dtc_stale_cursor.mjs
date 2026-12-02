// Conditional ISO continuation cursor witness after an intervening DTC erase.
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
  if(o===0xa6&&!pg&&X>=0x149&&X<0x160)readsOutside++;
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
 
// Compare descriptor enable/emission flags against scan masks.
let active=enabled.filter(e=>(m[0xd4e3+8*e.idx+3]&0xc0)===0xc0),maskedOnly=enabled.filter(e=>!active.includes(e));
check(active.length===45&&maskedOnly.length===1&&maskedOnly[0].idx===2,"descriptor gate");
let expected="4f 5f dd 1b dd 1d dd 1f dd 21 97 58 97 59 97 5a 97 23 97 24 97 25 b7 01 1a b7 01 0f b7 01 10 b7 01 1b b7 01 1c b7 01 1d b7 01 49 b7 01 0d 97 35 b7 01 27 b7 01 28 ce 01 35 a7 00 08 8c 01 49 25 f8";
check(expected.split(" ").every((v,i)=>m[0x542c+i]===parseInt(v,16)),"erase prefix");
// Simulate only selected effect of EraseErrorCodes on DTC count/bitmap;
// actual producer interleaving and concurrent diagnostic access unproved.
let cases=[];
for(let count=7;count<=45;count++){
 let ram={0x10d:count,0x49a:0,0x499:0};
 for(let e of active.slice(0,count))ram[0x135+e.off]=(ram[0x135+e.off]??0)|e.bit;
 let first=page(ram);check(first.out.length===3&&first.remaining===count-3,"first");
 ram[0x10d]=0;for(let i=0;i<20;i++)ram[0x135+i]=0;
 let second=page(ram);check(second.cursor>=0xa0&&second.remaining===count-6,"exhausted cursor");
 let third=page(ram);check(third.readsOutside>0,"no out-of-bitmap witness");
 cases.push({count,first,second,third});
}
return {descriptorActive:active.length,maskedOnly:maskedOnly.map(x=>x.idx),cases:cases.length,witness:cases[0],scope:"Actual selected DTC page instructions; erase effects injected between pages. Not full scheduling or proof that erase is reachable during a real ISO exchange."};
}

for(let p of process.argv.slice(2)){let b=readFileSync(p);if(b.length!==60928)throw Error('ROM size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(audit(m),null,2));}
