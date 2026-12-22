// Offline clean character transfers across disabled-idle configuration changes.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
const rates=Array.from({length:32},(_,i)=>16*Math.floor(i/8)+i%8);
const frame=b=>160*[1,3,4,13][b>>4]*2**(b&7);
let checks=0,cases=0,frames=0;
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
const snap=d=>structuredClone({state:d.state(),completed:d.completed,discarded:d.discarded,resets:d.resets});
function epoch(d,baud,tag){
 const origin=d.state().now,f=frame(baud),history=d.completed.slice();
 d.write(B,baud);eq(d.read(B),baud,'baud');eq(d.read(C),0,'disabled');
 eq(d.state().frame,f,'frame duration');eq(d.state().now,origin,'clock continuity');
 d.write(C,12);d.advance(origin+f);
 const values=[tag,255-tag];
 for(let i=0;i<values.length;i++){
  const t=origin+(i+1)*f,tx=values[i],rx=values[1-i];
  eq(d.read(S),192,'ready');d.write(D,tx);d.receiveAt(t,rx);d.advance(t+f);
  eq(d.read(S),224,'completed');eq(d.read(D),rx,'receive');eq(d.read(S),192,'consumed');
  frames++;
 }
 d.write(C,0);
 eq(d.completed,[...history,{kind:'preamble',value:null,start:origin,end:origin+f},...values.map((value,i)=>({kind:'data',value,start:origin+(i+1)*f,end:origin+(i+2)*f}))],'preserved ordered history');
 eq(d.read(C),0,'disabled after epoch');eq(d.state().now,origin+3*f,'epoch clock');
 eq(d.discarded.length,0,'clean data');eq(d.resets.length,0,'no reset');
}
for(const before of rates)for(const after of rates)for(const origin of [0,2**40]){
 const a=sciComposed({baud:before,clock:origin});
 const b=sciComposed({baud:after,clock:origin+12345});
 const tag=(before*13+after*7)&255;
 const b0=snap(b);epoch(a,before,tag);eq(snap(b),b0,'peer unchanged during first epoch');
 const a1=snap(a);epoch(b,after,255-tag);eq(snap(a),a1,'peer unchanged during second epoch');
 const b1=snap(b);epoch(a,after,tag^85);eq(snap(b),b1,'peer unchanged during reconfiguration');
 const a2=snap(a);epoch(b,before,tag^170);eq(snap(a),a2,'peer unchanged during reverse reconfiguration');
 eq(a.completed.length,6,'first instance history');eq(b.completed.length,6,'second instance history');
 cases++;
}
console.log(JSON.stringify({checks,cases,frames,baudPairs:rates.length**2}));
