// Generic clean digital frame reference: no electrical sampling or ECU traffic.
import assert from 'node:assert/strict';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';

export function idealFrame(value,width,bit,start=0){
 if(![8,9].includes(width)||!Number.isInteger(value)||value<0||value>=2**width)throw Error('invalid data word');
 if(!Number.isSafeInteger(bit)||bit<=0||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(start+(width+2)*bit))throw Error('invalid frame time');
 const levels=[0,...Array.from({length:width},(_,i)=>(value>>i)&1),1];
 return levels.map((level,i)=>({level,start:start+i*bit,end:start+(i+1)*bit}));
}
export function verifySciIdealFrames(){
 let checks=0,frames8=0,frames9=0,streamBytes=0;
 const eq=(a,b,s)=>{checks++;assert.deepEqual(a,b,s)};
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=16*p+r,bit=sciBitCycles(baud),f=10*bit;
  for(const width of [8,9])for(let value=0;value<2**width;value++){
   const origin=123+value*bit,segments=idealFrame(value,width,bit,origin);
   const expected='0'+value.toString(2).padStart(width,'0').split('').reverse().join('')+'1';
   eq(segments.map(x=>x.level).join(''),expected,'LSB-first start/data/stop');
   eq(segments.map(x=>x.end-x.start),Array(width+2).fill(bit),'bit widths');
   eq(segments.map(x=>x.start),Array.from({length:width+2},(_,i)=>origin+i*bit),'bit positions');
   const sampled=Array.from({length:width+2},(_,i)=>segments.find(x=>x.start<=origin+(i+0.5)*bit&&origin+(i+0.5)*bit<x.end).level);
   eq(parseInt(sampled.slice(1,-1).reverse().join(''),2),value,'ideal center sample');
   if(width===8)frames8++;else frames9++;
  }
  const d=sciComposed({baud});d.write(C,12);d.read(S);d.write(D,0);
  // Continuous clean stream: one queued TX byte and one read per completed RX frame.
  for(let v=0;v<256;v++){
   const start=(v+1)*f;d.advance(start);d.receiveAt(start,255-v);
   if(v>0){eq(d.read(S),160,'TX active and previous RX ready');eq(d.read(D),256-v,'previous RX value');}
   eq(d.read(S),128,'TX holding available');if(v<255)d.write(D,v+1);
  }
  d.advance(257*f);eq(d.read(S),224,'last RX and TX complete');eq(d.read(D),0,'last RX value');
  eq(d.read(S),192,'final RX clear');eq(d.completed.length,257,'preamble plus 256 data frames');
  for(let v=0;v<256;v++){
   const e=d.completed[v+1],bits=idealFrame(e.value,8,bit,e.start);
   eq(e,{kind:'data',value:v,start:(v+1)*f,end:(v+2)*f},'ordered TX event');
   eq(bits.at(-1).end,e.end,'frame duration agrees with projection');streamBytes++;
  }
  eq(d.read(B),baud,'configuration unchanged');eq(d.discarded.length,0,'no discarded clean bytes');
 }
 return {checks,frames8,frames9,streamBytes,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciIdealFrames(),null,2));
