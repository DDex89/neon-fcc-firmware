// Generic character-level conformance checks; no firmware or protocol traffic.
import assert from 'node:assert/strict';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';

export function verifySciConformance(){
 let checks=0,valid=0,rejected=0,cases=0;
 const eq=(a,b,label)=>{checks++;assert.deepEqual(a,b,label);};
 const rates=[125000,62500,31250,15625,7813,3906,1953,977,
  41667,20833,10417,5208,2604,1302,651,326,
  31250,15625,7813,3906,1953,977,488,244,
  9615,4808,2404,1202,601,300,150,75];
 const allowed=Array.from({length:32},(_,i)=>16*Math.floor(i/8)+(i%8));
 // Independent rounded 2 MHz column, Table 7-1, M68HC11E Rev.5.1.
 for(let b=0;b<256;b++){
  const i=allowed.indexOf(b);
  if(i<0){checks++;assert.throws(()=>sciBitCycles(b));rejected++;continue;}
  eq(Math.round(2000000/sciBitCycles(b)),rates[i],'datasheet rounded rate');valid++;
 }
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 for(const baud of allowed)for(const origin of [0,123,100000]){
  // Compare event-free observation boundaries under ordinary clean traffic.
  const run=(partition)=>{
   const d=sciComposed({baud,clock:origin}),f=d.state().frame;
   d.write(C,12);d.read(S);d.write(D,85);d.receiveAt(origin,51);
   const advance=(end)=>{if(partition)while(d.state().now<end)d.advance(Math.min(end,d.state().now+Math.max(1,Math.floor(f/7))));else d.advance(end);};
   advance(origin+f);const status=d.read(S),byte=d.read(D);d.read(S);d.write(D,170);
   advance(origin+3*f);const idle=d.read(S);d.read(D);
   const final=d.read(S),state=d.state(),completed=d.completed.slice();
   d.reset();return {status,byte,idle,final,state,completed,reset:d.state(),log:d.resets};
  };
  const a=run(false),b=run(true);
  eq(a,b,'time partition invariance');eq(a.status,160,'RX ready with TX running');
  eq(a.byte,51,'received byte');eq(a.idle,208,'idle and TX complete');eq(a.final,192,'clear idle');
  eq(a.completed.map(e=>e.value),[null,85,170],'completed characters');
  eq(a.reset.baud,baud&7,'SCR retention');eq(a.reset.control,0,'reset disables control');
  eq(a.reset.now,a.state.now,'reset preserves local clock');cases++;
 }
 return {checks,validBaud:valid,rejectedBaud:rejected,cases};
}
console.log(JSON.stringify(verifySciConformance(),null,2));
