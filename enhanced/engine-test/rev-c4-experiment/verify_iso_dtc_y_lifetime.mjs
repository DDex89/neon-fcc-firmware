// Selected DTC Y-register lifetime witness and bounded clear loops.
import {readFileSync} from 'node:fs';
function selected(m){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0x1fe3,"ce 01 35 18 ce d9 e3");sig(0x2014,"08 08 18 08 18 08 b6 04 99 8b 10 b7 04 99 7e 8a 1d");sig(0x2029,"36 37 b6 04 99 84 f0 1b c6 08 3d c3 d4 e3 18 3c 18 8f");sig(0x205e,"18 38 b6 04 99 16 84 03 4a c4 f0 1b b7 04 99 33 b6 04 99 84 0f 27 03 32 20 91");sig(0x20a1,"ce 04 98 7e 1f 17");sig(0x1f17,"ff 04 8b ce 04 8e 4f bc 04 8b 27 10 ab 00 08 bc 04 8b 26 f8 a7 00 ce 04 8e ff 04 89 39");sig(0x1db2,"bd 1e eb 7c 04 86 20 08");sig(0x1448,"bd 1a ba 13 d5 80 0a");sig(0x1459,"20 76");sig(0x14d1,"7e 15 63");sig(0x1563,"13 ea 10 72");sig(0x15d9,"c6 b8 13 69 10 0e");sig(0x15ed,"f7 01 65 ce 10 00 18 1f 03 01 03 7e 16 af 18 1c 00 08");sig(0x16af,"18 1c 03 01 1c 22 80 3b");
 sig(0x5462,"ce 01 35 a7 00 08 8c 01 49 25 f8 ce 01 1e a7 00 08 8c 01 27 25 f8");
 let cases=[],loopRanges=[];
 for(let g=0;g<10;g++)for(let bit=0;bit<16;bit++){let y=0xd9e3+2*g,ofs=bit<8?1:0,mask=1<<(bit&7),allowed=m[y+ofs]&m[y+ofs+20];if(!(allowed&mask))continue;
 let desc=0xd4e3+8*(16*g+bit),code=word(desc+6);if(!code)continue;let branch=!!(m[y+3]&1);cases.push({group:g,bit,code:h(code),bitmap:h(0x135+2*g+ofs),mask,exitY:h(y),testAddr:h(y+3),romBit:+branch,next:branch?"16af":"15fb",firstIndexedWrite:h(branch?y+3:y)});}
 for(let [p,a,b] of [[0x5465,0x135,0x149],[0x5470,0x11e,0x127]]){let arr=[];for(let x=a;x<b;x++)arr.push(x);if(arr.some(v=>[0x5b,0xf4,0xf5,0xf6,0xf7,0xf8,0x486].includes(v)))throw Error("alias");loopRanges.push({pc:h(p),lo:h(a),hi:h(b-1),count:arr.length});}
 return {cases:cases.length,romBitSet:cases.filter(x=>x.romBit).length,romBitClear:cases.filter(x=>!x.romBit).length,examples:[cases.find(x=>!x.romBit),cases.find(x=>x.romBit)],loopRanges,scope:"Selected valid single-bit DTC response path (count1, cursor0, no DRB fast mode, AIS request and status gates clear); byte anchored register/address model, not full CPU execution or hardware proof. No assertion of actual ROM write behavior."};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(selected(m),null,2));}
