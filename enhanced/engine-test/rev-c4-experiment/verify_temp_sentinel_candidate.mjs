// Selected opcode-signature-backed temperature scan equivalence, not full CPU execution.
import {readFileSync} from 'node:fs';
function verify(old,candidate){
 const hex=p=>p.toString(16),word=(m,p)=>m[p]*256+m[p+1],sig=(m,p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+hex(p));};
 for(let m of [old,candidate]){sig(m,0x2480,"f6 01 fd c4 c0 54 54 ce 24 3c 3a 96 90 08 08 08 08 1a ee 00 18 a1 00 25 f4 b6 01 fd 84 3f aa 03 b7 01 fd 39");sig(m,0x24e4,"b6 b8 12 85 40 27 22 f6 01 fd c4 30 ce 24 a0 3a b6 01 dc 08 08 08 08 1a ee 00 18 a1 00 25 f4 b6 01 fd 84 cf aa 03 b7 01 fd 39");}
 const allowed=new Set([0xff50]);for(let base of [0x2440,0x24a4])for(let g=0;g<4;g++){let x=base+g*16+12;sig(old,x,"00 00 00 00");if(word(candidate,x)!==x+2||candidate[x+2]||candidate[x+3])throw Error("new pointer");allowed.add(x);allowed.add(x+1);}
 let changed=0;for(let p=0x1200;p<65536;p++)if(old[p]!==candidate[p]){if(!allowed.has(p))throw Error("changed outside");changed++;}
 const checksum=m=>{let s=0;for(let p=0x1200;p<65536;p++)if(p<0xb600||p>=0xb800)s+=m[p];return s&255;};if(checksum(candidate)!==candidate[0xb805]||checksum(old)!==old[0xb805])throw Error("checksum");
 // Selected instruction-derived execution, with flags retained as input and
 // carry/zero/negative/overflow outputs recomputed. LDY NZV are overwritten by CMPA.
 // X,Y entry values overwritten on enabled paths. No CPU IRQ/peripheral model.
 function exec(m,which,temp,status,cause,enabled=true){
  let b=status&(which?0x30:0xc0),x=(which?0x24a0:0x243c)+(which?b:b>>>2),a=temp,y=0,steps=0,t=which?25:21,reads0=0,c=0;
  if(which&&!enabled)return {disabled:true,cycles:14,status};
  for(;;){x+=4;y=word(m,x);steps++;t+=26;if(y===0)reads0++;let v=y===0?cause:m[y];c=Number(a<v);if(!c)break;if(steps>=4)throw Error("cross group");}
  a=(status&(which?0xcf:0x3f))|m[x+3];t+=19;
  return {a,b:which?b:b>>>2,x,y,steps,cycles:t,status:a,reads0,c,n:!!(a&128),z:a===0,v:false};
 }
 let out=[];for(let which=0;which<2;which++){let min=Infinity,max=0,n=0,sentinels=0,yDiff=0;for(let status=0;status<256;status++)for(let temp=0;temp<256;temp++){let ref=exec(old,which,temp,status,0),now=exec(candidate,which,temp,status,255);if(now.reads0||ref.a!==now.a||ref.b!==now.b||ref.x!==now.x||ref.steps!==now.steps||ref.cycles!==now.cycles||ref.c!==now.c||ref.n!==now.n||ref.z!==now.z||ref.v!==now.v)throw Error("equivalence");if(ref.y!==now.y){if(ref.y!==0||now.y!==now.x+2)throw Error("Y");yDiff++;}if(ref.reads0)sentinels++;min=Math.min(min,now.cycles);max=Math.max(max,now.cycles);n++;}
  // Byte00 independence is exhaustive for all terminal pointer loads:
  // all 8 group sentinels address ROM, not RAM. Test every cause with
  // 256 temperatures and each group, plus varied preserved flag bits.
  let causes=0;for(let c=0;c<256;c++)for(let g=0;g<4;g++)for(let a=0;a<256;a++){let flags=(g<<(which?4:6))|((c^a)&(which?0xcf:0x3f));let ref=exec(old,which,a,flags,0),now=exec(candidate,which,a,flags,c);if(now.status!==ref.status||now.steps!==ref.steps||now.reads0)throw Error("cause dependence");causes++;}
  out.push({which,n,causes,min,max,sentinels,yDiff});
 }
 return {changed,checksum:checksum(candidate),out};
}
const paths=process.argv.slice(2);if(paths.length!==2)throw Error('provide original C4+DTC and sentinel candidate');const images=paths.map(p=>{let b=readFileSync(p);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);return m;});console.log(JSON.stringify(verify(...images),null,2));
