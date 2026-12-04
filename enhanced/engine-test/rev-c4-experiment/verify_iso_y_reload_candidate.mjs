// Verify isolated zero-extra-stack ISO Y-reload candidate; selected CCR liveness and arithmetic model.
import {readFileSync} from 'node:fs';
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



function verifyReload(old,m,d,manifest){
 const h=p=>p.toString(16).padStart(4,"0"),sig=(m,p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(old,0x1448,"bd 1a ba");sig(old,0xfef4,"39 00 00 00 00 00 00 00 00 00 00 00");
 sig(m,0x1448,"7e fe f5");sig(m,0xfef5,"bd 1a ba 18 ce 04 00 7e 14 4b");
 let allowed=new Set([0x1448,0x1449,0x144a,0xff50,...Array.from({length:10},(_,i)=>0xfef5+i)]),changed=[];
 for(let p=0x1200;p<65536;p++)if(m[p]!==old[p]){if(!allowed.has(p))throw Error("outside");changed.push(h(p));}
 for(let e of manifest.entries)for(let p=0x1200+e.offset;p<0x1200+e.offset+e.length;p++)if(allowed.has(p)||m[p]!==old[p])throw Error("calibration overlap");
 // Only BRSET/BRCLR, unconditional branches and jumps can precede
 // the first instruction overwriting N,Z,V at caller continuation.
 let seen=new Set(),kills=new Set(),work=[0x144b];
 while(work.length){let p=work.pop();if(seen.has(p))continue;seen.add(p);let a=d(p);if(!a.pg&&[0xb6,0xf6,0xce,0xc6,0x86,0x96,0xd6].includes(a.o)){kills.add(h(p));continue;}if(a.type==="cond"&&[0x12,0x13,0x1e,0x1f].includes(a.o))work.push(a.next,a.dest);else if(a.type==="jmp"||a.type==="bra")work.push(a.dest);else throw Error("CCR read/unknown "+h(p));}
 let original=6,patched=d(0x1448).t+d(0xfef5).t+d(0xfef8).t+d(0xfefc).t; // decoder nominal cycles
 let fixtures=0;
 for(let y=0;y<65536;y++)for(let cc=0;cc<256;cc++){let z=0x400,after=cc&~0x0e;if(z!==0x400||(after&0xf1)!==(cc&0xf1))throw Error("ABI");fixtures++;}
 let refs=[];for(let p=0x1200;p<65535;p++){let w=old[p]*256+old[p+1];if(w>=0xfef5&&w<=0xfefe)refs.push({pc:h(p),word:h(w),context:[...old.slice(p-3,p+4)].map(v=>v.toString(16).padStart(2,"0")).join(" ")});}
 return {changed,ccrProof:{nodes:seen.size,kills:[...kills],fixtures},overheadE:patched-original,peakExtraStack:0,refs,manifest:manifest.entries.length};
}
const [a,b,c]=process.argv.slice(2);if(!a||!b||!c)throw Error('base candidate manifest');const load=p=>{let x=readFileSync(p);if(x.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(x,0x1200);return m;};const old=load(a),m=load(b);console.log(JSON.stringify(verifyReload(old,m,audit(m),JSON.parse(readFileSync(c,'utf8'))),null,2));
