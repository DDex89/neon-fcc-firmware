// Resource survey only, exact hash-gated existing composite. Reuses FCC IRQ decoder, not an allocation proof.
import fs from 'node:fs';
import crypto from 'node:crypto';
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const [manifest,pointers,seeds]=process.argv.slice(3,6).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw){let b=raw.slice();put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}







function audit(m){
const word=p=>m[p]*256+m[p+1],sx=x=>x<128?x:x-256,hex=x=>x.toString(16).padStart(4,"0");
let dtcCost=0;function decode(pc){let p=pc,pg=0,o=m[p++];if([0x18,0x1a,0xcd].includes(o)){pg=o;o=m[p++]}
let len=0,t=0,type="next";const fixed={1:2,2:41,3:41,4:3,5:3,6:2,7:2,8:3,9:3,10:2,11:2,12:2,13:2,14:2,15:2,16:2,17:2,22:2,23:2,25:2,27:2,48:3,49:3,50:4,51:4,52:3,53:3,54:3,55:3,56:5,57:5,58:3,59:12,60:4,61:10,143:3};
if(!pg&&o>=0x20&&o<=0x2f){len=1;t=3;type=o===0x20?"bra":o===0x21?"next":"cond"}
else if(!pg&&[0x12,0x13,0x14,0x15].includes(o)){len=o<0x14?3:2;t=6;if(o<0x14)type="cond"}
else if((!pg||pg===0x18)&&[0x1c,0x1d,0x1e,0x1f].includes(o)){len=o>=0x1e?3:2;t=7+Number(!!pg);if(o>=0x1e)type="cond"}
else if(!pg&&[0x7e,0xbd,0x8d,0x9d].includes(o)){len=[0x8d,0x9d].includes(o)?1:2;t=o===0x7e?3:o===0x9d?5:6;type=o===0x7e?"jmp":"call"}
else if((!pg||pg===0x18)&&[0xad,0x6e].includes(o)){len=1;t=(o===0xad?6:3)+Number(!!pg);type=o===0xad?"icall":"ijmp"}
else if(!pg&&fixed[o]){t=fixed[o];if(o===0x39)type="rts";if(o===0x3b)type="rti"}
else if(pg===0x18&&[8,9,48,53,56,58,60,143].includes(o))t=fixed[o]+1;
else if(!pg&&(o>>4===4||o>>4===5)&&[0,3,4,6,7,8,9,10,12,13,15].includes(o&15))t=2;
else if((!pg||pg===0x18)&&(o>>4===6||o>>4===7)&&[0,3,4,6,7,8,9,10,12,13,15].includes(o&15)){len=o>>4===7?2:1;t=6+Number(!!pg)}
else if(o>=0x80){let mode=(o>>4)&3,lo=o&15,g=o>=0xc0;len=mode===3?2:1;
if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&(!g&&[3,12].includes(lo)||g&&lo===3)){if(!mode)len=2;t=[4,5,6,6][mode]+Number(!!pg)}
else if((!pg||pg===0x18||pg===0x1a||pg===0xcd)&&((g&&[12,13,14,15].includes(lo))||(!g&&[14,15].includes(lo)))){if(!mode)len=2;t=[3,4,5,5][mode]+Number(!!pg)}
else if((!pg||pg===0x18)&&[0,1,2,4,5,6,7,8,9,10,11].includes(lo))t=[2,3,4,4][mode]+Number(!!pg);
}
if(!t)throw Error("opcode "+hex(pc)+" "+hex(pg)+":"+hex(o));let next=p+len,dest=type==="cond"||type==="bra"||o===0x8d?next+sx(m[next-1]):type==="jmp"||type==="call"?o===0x9d?m[p]:word(p):null;return {pc,o,pg,t,next,type,dest}}

return decode;}



function survey(m,d,manifest,pointers,seeds){
 const h=x=>x.toString(16).padStart(4,"0"),rw=p=>(m[p]<<8)|m[p+1],inCode=p=>p>=0x1200&&p<0xb600||p>=0xda0c&&p<0xe000||p>=0xe229&&p<0xffd6;
 if(!Array.isArray(pointers))throw Error("pointer list");
 const pp=[...new Set([...pointers.map(x=>parseInt(x,16)),...Array.from({length:128},(_,i)=>0x44bf+2*i)])];
 const all=new Set(),open=new Set(),work=[0x8deb,0x9280,0xa74b,0xdf00,0xdeda,0xdfe0,0x52df,0x52e4,0x52e9,...Array.from({length:21},(_,i)=>rw(0xffd6+2*i)),...Object.keys(seeds).map(x=>parseInt(x,16)),...pp.map(rw)].filter(inCode);
 let refs=[],idx=0,phase=Array.from({length:4},(_,i)=>rw(0x78e4+2*i));const targets=[0x464,0x465,0x466,0x467,0x46a,0x46b,0x46c,0x181,0x18d,0xc8];
 while(work.length){let p=work.pop();if(all.has(p))continue;all.add(p);if(!inCode(p)){open.add(h(p)+":outside");continue}let a;try{a=d(p)}catch(e){open.add(h(p)+":decode");continue}let op=a.o,b=p+1+!!a.pg,mode=(op>>4)&3,lo=op&15,adr=null,width=1,write=false;
 if(!a.pg&&[0x12,0x13,0x14,0x15].includes(op)){adr=m[b];write=op>=0x14}
 else if((op>=0x60&&op<0x80)&&[0,3,4,6,7,8,9,10,12,13,15].includes(lo)){write=lo!==13;if(op>=0x70)adr=rw(b);else idx++}
 else if([0x1c,0x1d,0x1e,0x1f].includes(op)){idx++}
 else if(op>=0x80&&a.type==="next"&&mode){width=([3,12,13,14,15].includes(lo)&&(lo!==13||op>=0xc0))?2:1;write=lo===7||lo===15||op>=0xc0&&lo===13;if(mode===1)adr=m[b];if(mode===3)adr=rw(b);if(mode===2)idx++}
 if(adr!==null&&targets.some(t=>t>=adr&&t<adr+width))refs.push({pc:h(p),adr:h(adr),width,write,bytes:[...m.slice(p,a.next)].map(x=>x.toString(16).padStart(2,"0")).join(" ")});
 if(a.type==="call"||a.type==="cond")work.push(a.dest,a.next);else if(a.type==="jmp"||a.type==="bra")work.push(a.dest);else if(p===0x7ac4)work.push(...phase,a.next);else if(a.type==="icall"||a.type==="ijmp"){open.add(h(p)+":"+a.type);if(a.type==="icall")work.push(a.next)}else if(a.type==="next")work.push(a.next);
 }
 const ranges=[[0xe11e,0xe127],[0xd167,0xd17a],[0xd190,0xd1a9],[0xd206,0xd216],[0x6e3d,0x6e59],[0x8a04,0x8a25],[0x8a25,0x8a40],[0xfef5,0xff00]];
 let caves=ranges.map(([lo,hi])=>({range:h(lo)+"-"+h(hi-1),len:hi-lo,fill:[...new Set(m.slice(lo,hi))],manifest:manifest.entries.filter(e=>e.offset+0x1200<hi&&e.offset+0x1200+e.length>lo).map(e=>e.name),decodedStarts:[...all].filter(p=>p>=lo&&p<hi).map(h),annotatedPtrs:pp.filter(p=>rw(p)>=lo&&rw(p)<hi).map(h),rawWords:Array.from({length:0xee00-1},(_,i)=>i+0x1200).filter(p=>rw(p)>=lo&&rw(p)<hi).length}));
 const fast=Array.from({length:223},(_,i)=>({address:h(0xe026+2*i),value:h(rw(0xe026+2*i))}));return {nodes:all.size,openCount:open.size,open:[...open].sort(),idx,pointerCount:pp.length,refs:refs.sort((a,b)=>a.pc.localeCompare(b.pc)),caves,fastAliases:fast.filter(x=>["046a","046b","046c"].includes(x.value)),fastOverlaps:fast.filter(x=>parseInt(x.address,16)>=0xe11e&&parseInt(x.address,16)<=0xe13f)};
}
const m=new Uint8Array(65536);m.set(patch(bytes),0x1200);console.log(JSON.stringify(survey(m,audit(m),manifest,pointers,seeds),null,2));
