// Selected local stack-frame writes and injector pointer input inventory.
import {readFileSync} from 'node:fs';
function stackLocal(m){
 const h=p=>p.toString(16).padStart(4,"0"),word=p=>m[p]*256+m[p+1],sig=(p,s)=>{if(!s.split(" ").every((x,i)=>m[p+i]===parseInt(x,16)))throw Error("signature "+h(p));};
 sig(0xda11,"36 fc 04 64 f0 be b9 82 00 24 02 4f 5f 36 17 f6 be b8 3d 37 36 30");
 sig(0xda35,"a7 02 e7 00");sig(0xda60,"31 31 31 31 7e 8a d3");
 sig(0xfc0e,"36 18 3c 17 bd fa cf 18 3c 30");sig(0xfc21,"ed 00");sig(0xfc37,"38 38 31 39");
 sig(0xb443,"18 3c 36 36 a6 01 4a 3d 36 37 18 30");sig(0xb456,"18 e7 03 e6 01 18 e7 02");sig(0xb471,"18 3c 18 ee 04 a6 00 a0 01 18 ad 00 18 38 18 a7 01");sig(0xb486,"33 18 3c 18 ee 04 a6 00 a0 01 18 ad 00 18 38 30 a7 01");sig(0xb4a4,"33 38 38 39");
 sig(0x8020,"d6 fb c4 fe c1 08 26 02 c0 02 f7 04 4e ce 78 dc 3a ee 00");sig(0x8041,"ed 00");
 const rows=[{pc:0xda35,depth:4,offset:2,width:1,base:"TSX"},{pc:0xda37,depth:4,offset:0,width:1,base:"TSX"},{pc:0xfc21,depth:5,offset:0,width:2,base:"TSX"},{pc:0xb456,depth:6,offset:3,width:1,base:"TSY"},{pc:0xb45b,depth:6,offset:2,width:1,base:"TSY"},{pc:0xb47f,depth:6,offset:1,width:1,base:"restored TSY"},{pc:0xb496,depth:5,offset:1,width:1,base:"TSX"}];
 let fixtures=0;for(let r of rows){if(r.offset+r.width>r.depth)throw Error("local ownership");for(let sp=0x4c3+r.depth;sp<=0x4ff;sp++){let start=sp-r.depth+1,addr=start+r.offset;if(addr<0x4c4||addr+r.width-1>sp)throw Error("frame");fixtures++;}}
 const valid=new Set([0,2,4,6]);let good=[],outside=[],overlap=[];
 for(let b=0;b<256;b++){let off=b&254;if(off===8)off-=2;let addr=word(0x78dc+off);let v={b,off,addr:h(addr)};if(valid.has(off))good.push(v);else outside.push(v);if([0x5b,0xf4,0xf5,0xf6,0xf7,0xf8,0x486].some(x=>x===addr||x===((addr+1)&65535)))overlap.push(v);}
 return {rows:rows.map(r=>({...r,pc:h(r.pc)})),fixtures,injectorPointer:{validInputs:good.length,outsideInputs:outside.length,table:[0,2,4,6].map(o=>h(word(0x78dc+o))),overlap},scope:"Local stack layouts from opcode anchors; assumes entry/return stack integrity and balanced callee ABI; no total SP high-water proof. 8041 input reachability not proven; synthetic invalid values are not actual faults."};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(stackLocal(m),null,2));}
