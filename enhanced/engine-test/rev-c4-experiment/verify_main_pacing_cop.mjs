// Byte-anchored main pacing arithmetic, not full main execution. Frozen initial TCNT high byte.
import {readFileSync} from 'node:fs';
function verify(m){
 const sig=(a,s)=>{if(!s.split(" ").every((x,i)=>m[a+i]===parseInt(x,16)))throw Error("signature "+a.toString(16))};
 sig(0x92a1,"b6 01 4f f6 10 0e 11 2b 01 16 10 40 8b 15 b7 04 55 b1 04 54 23 03 b7 04 54 b6 01 4f cb 15 f7 01 4f b1 10 0e 2a fb");
 sig(0xfbd5,"b6 04 09 84 ef b7 04 09 c6 0e 5a 26 fd c6 55 f7 10 3a c6 aa f7 10 3a 8a 10 b7 04 09 39");
 sig(0x7ac8,"14 75 08 96 7a 81 ac 23 03 bd fb d5");
 sig(0x6740,"cc b9 2b a7 39 e7 3c");
 let cases=0,lateAlias=0,correct=0,errors=0,maxWait=0;
 for(let target=0;target<256;target++)for(let lateness=0;lateness<256;lateness++){
  let now=(target+lateness)&255,A=target,B=now;
  let N=!!((A-B)&128);if(!N)B=A;A=(A-B)&255;A=(-A)&255;A=(A+21)&255;let last=A;
  A=target;B=(B+21)&255;let wait=0,tc=now;
  while(!((A-tc)&128)){wait++;tc=(tc+1)&255;if(wait>128)throw Error("wait");}
  let expectedWait=lateness===0?1:lateness<=128?0:257-lateness;
  if(B!==((target+(lateness>0&&lateness<=128?lateness:0)+21)&255)||last!==((21+(lateness>0&&lateness<=128?lateness:0))&255)||wait!==expectedWait)errors++;
  cases++;if(lateness>128){lateAlias++;maxWait=Math.max(maxWait,wait);}else correct++;
 }
 if(errors)throw Error("oracle");
 return {cases,lateAlias,correct,maxWait,errors,watchdog:{minCycles:131072,toleranceCycles:32768,helperCycles:105,lowAt:10,firstWriteAt:88,secondWriteAt:94,highAt:100,fromP0EntryToKick:114},phase0ThresholdHB:173};
}
for(const path of process.argv.slice(2)){let b=readFileSync(path);if(b.length!==60928)throw Error('size');let m=new Uint8Array(65536);m.set(b,0x1200);console.log(JSON.stringify(verify(m),null,2));}
