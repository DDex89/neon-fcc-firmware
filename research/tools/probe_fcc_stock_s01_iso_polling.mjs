// Stable read-only ISO service 03 exchange after a supplied session-ready state.
// One idle dispatcher call between RX bytes; this is not a wall-clock model.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {restoreStock} from './compare_fcc_stock_enhanced.mjs';
import {sciPolling} from './fcc_sci_polling_model.mjs';
const pins=[
 ['5007033','21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6'],
 ['5269718','62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef','db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7']
];
const sha=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const paths=process.argv.slice(2);check(paths.length===2,'two Enhanced-255 image paths required');
const rows=[];
for(let i=0;i<pins.length;i++){
 const [rom,enh,stock]=pins[i],raw=fs.readFileSync(paths[i]);
 check(raw.length===60928&&sha(raw)===enh,'input identity '+rom);
 const bytes=restoreStock(raw);check(sha(bytes)===stock,'stock identity '+rom);
 for(const [label,n,invalid,gap] of [['single',1,false,1],['three',3,false,1],['four',4,false,1],['seven',7,false,1],['empty',0,false,1],['bad-checksum',1,true,1],['rx-error',1,false,1],['no-idle-gap',1,false,0]]){
  const dev=sciPolling(),cpu=machine({chunks:[{start:0x1200,bytes}]},dev),m=cpu.m,w=p=>m[p]*256+m[p+1];let eligible=[];
  for(let g=0;g<10;g++)for(let j=0;j<16;j++){let off=2*g+(j<8?1:0),bit=1<<(j&7);if(m[0xd9e3+off]&m[0xd9e3+20+off]&bit)eligible.push({off,bit,code:w(0xd4e3+(g*16+j)*8+6)})}
  const es=eligible.slice(0,n);for(let e of es)m[0x135+e.off]|=e.bit;
  m[0x10d]=n;m[0x486]=15;m[0x48d]=227;
  let calls=0,states=[15];const poll=()=>{cpu.runSlice(0x1aba,0x1200,{cc:16},true);calls++;if(states.at(-1)!==m[0x486])states.push(m[0x486])};
  const req=[0x68,0x6a,0xf1,3];req.push((req.reduce((a,b)=>a+b,0)+(invalid?1:0))&255);
  if(label==='rx-error'){dev.receive(req[0],2);poll();for(let j=0;j<12;j++)poll()}
  else {for(let v of req){dev.receive(v);poll();for(let j=0;j<gap;j++)poll()}for(let j=0;j<130;j++)poll()}
  const out=[];let checksums=true,headers=true;
  for(let j=0;j<dev.tx.length;j+=11){const p=dev.tx.slice(j,j+11);if(p.length!==11||p[10]!==p.slice(0,10).reduce((a,b)=>a+b,0)%256)checksums=false;if(p.slice(0,4).join()!=='72,107,64,67')headers=false;for(let k=4;k<10;k+=2){let c=p[k]*256+p[k+1];if(c)out.push(c)}}
  const positive=n>0&&!invalid&&!['rx-error','no-idle-gap'].includes(label);const expected=positive?es.map(e=>e.code):[];
  const pass=checksums&&headers&&out.join()===expected.join()&&dev.tx.length===(positive?Math.ceil(n/3)*11:0)&&m[0x486]===15;
  check(pass,rom+' '+label);rows.push({rom,label,calls,states,tx:dev.tx.length,codes:out,pass,end:m[0x486]});
 }
}
console.log(JSON.stringify(rows,null,2));
