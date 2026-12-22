// Stable ISO service 03 regression for offline stock FCC images only.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
const pins=[
 ['5007033','21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 ['5269718','62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const paths=process.argv.slice(2);check(paths.length===2,'two Enhanced-255 image paths required');
let micro=0;
const rows=[];
for(let ri=0;ri<pins.length;ri++){
 const [part,enh,stock]=pins[ri],raw=fs.readFileSync(paths[ri]);
 check(raw.length===60928&&sha(raw)===enh,'image identity '+part);
 const bytes=restoreStock(raw);check(sha(bytes)===stock,'stock identity '+part);
 if(ri===0){
  const c=machine({chunks:[{start:0x1200,bytes},{start:0x1100,bytes:[0x18,0xa4,0x05]}]});
  for(let a of [0,1,127,128,255])for(let v of [0,1,127,128,255])for(let cc of [0,255]){
   c.m[0x205]=v;c.m[0x305]=v^255;c.start(0x1100,{a,b:77,x:0x300,y:0x200,cc});c.tick();
   const s=c.state(),w=a&v,e=(cc&~14)|(w===0?4:0)|(w&128?8:0);
   check(s.a===w&&s.b===77&&s.x===0x300&&s.y===0x200&&s.cc===e&&c.clock()===5&&s.pc===0x1103,'ANDA indexed Y');
   micro++;
  }
 }
 const cpu=machine({chunks:[{start:0x1200,bytes}]});const m=cpu.m,w=p=>m[p]*256+m[p+1];
 let enabled=[];
 for(let g=0;g<10;g++)for(let j=0;j<16;j++){
  let off=2*g+(j<8?1:0),bit=1<<(j&7);
  if(m[0xd9e3+off]&m[0xd9e3+20+off]&bit)enabled.push({idx:g*16+j,off,bit,code:w(0xd4e3+(g*16+j)*8+6)});
 }
 const fixtures=enabled.map(e=>[e]);
 for(let n of [2,3,4,5,6,7,10,16,32,enabled.length])fixtures.push(enabled.slice(0,n),enabled.slice(-n));
 let pages=0,passed=0;
 for(const es of fixtures){
  m.fill(0,0,0x1200);m[0x10d]=es.length;
  for(const e of es)m[0x135+e.off]|=e.bit;
  let out=[],n=0;
  do{
   m[0x491]=3;cpu.runSlice(0x1eeb,0x1200,{cc:16},true);n++;pages++;
   check(m[0x491]===0x43&&w(0x489)===0x48e&&w(0x48b)===0x498,'response frame');
   let sum=0;for(let p=0x48e;p<0x498;p++)sum=(sum+m[p])&255;
   check(sum===m[0x498],'checksum');
   out.push(...[w(0x492),w(0x494),w(0x496)].filter(Boolean));
   check(n<=20,'page limit');
  }while(m[0x49a]);
  check(out.join()===es.map(e=>e.code).join(),'stable code sequence');passed++;
 }
 rows.push({part,eligible:enabled.length,fixtures:fixtures.length,passed,pages});
}
console.log(JSON.stringify({micro,rows},null,2));
