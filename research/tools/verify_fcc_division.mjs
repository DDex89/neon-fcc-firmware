import fs from 'node:fs';
import {machine,divideHC11} from './verify_fcc_binary_isr.mjs';
export function divisionChecks(machine,divideHC11,fixture){
 let cases=0,assertions=0,undefinedCases=0;const ck=(ok,msg)=>{if(!ok)throw Error(msg);assertions++;};
 const p=0x6000,code=[2,3,0x8f,9,0x18,9],cpu=machine({...fixture,chunks:[...fixture.chunks,{start:p,bytes:code}]});
 function test(d,x,fractional,cc){
  const scaled=BigInt(d)*(fractional?65536n:1n),bad=x===0||fractional&&d>=x;
  const expected=bad?{quotient:65535,remainder:null,flags:(fractional&&d>=x?2:0)|(x===0?1:0)}:{quotient:Number(scaled/BigInt(x)),remainder:Number(scaled%BigInt(x)),flags:scaled/BigInt(x)===0n?4:0};
  const q=divideHC11(d,x,fractional);ck(q.quotient===expected.quotient&&q.remainder===expected.remainder&&q.flags===expected.flags,"division oracle");
  const entry=p+(fractional?1:0),init={a:d>>8,b:d&255,x,y:0xa53c,cc};
  if(bad){let error;try{cpu.runSlice(entry,entry+1,init);}catch(e){error=String(e);}ck(error?.includes("indeterminate D"),"undefined D fail closed");undefinedCases++;}
  else{const r=cpu.runSlice(entry,entry+1,init);ck(r.x===expected.quotient&&(r.a*256+r.b)===expected.remainder&&r.cc===((cc&~7)|expected.flags)&&r.y===0xa53c,"division CPU registers/CCR");}
  cases++;
 }
 const values=[0,1,2,3,127,128,255,256,257,1023,32767,32768,65534,65535];
 for(const d of values)for(const x of values)for(const fractional of [false,true])for(const cc of [0,7,0xf8,255])test(d,x,fractional,cc);
 let rng=0x5ec30001;function next(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng>>>16;}
 for(let i=0;i<4096;i++){const d=next(),x=next(),cc=next()&255;test(d,x,false,cc);test(d,x,true,cc);}
 for(const val of values)for(const cc of [0,7,0xf8,255]){
  let r=cpu.runSlice(p+2,p+3,{a:0x12,b:0x34,x:val,y:0xabcd,cc});ck(r.x===0x1234&&(r.a*256+r.b)===val&&r.cc===cc&&r.y===0xabcd,"XGDX");
  for(const y of [false,true]){r=cpu.runSlice(p+(y?4:3),p+(y?6:4),{x:val,y:val,cc});const v=(val-1)&65535;ck((y?r.y:r.x)===v&&(y?r.x:r.y)===val&&r.cc===((cc&~4)|(v===0?4:0)),"DEX/DEY");}
 }
 return {cases,assertions,undefinedCases};
}
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_BINARY_ISR_FIXTURE.json',import.meta.url),'utf8'));
console.log(JSON.stringify(divisionChecks(machine,divideHC11,fixture),null,2));
