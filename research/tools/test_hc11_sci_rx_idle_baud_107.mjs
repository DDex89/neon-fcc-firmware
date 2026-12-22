// Offline clean receive-only idle reconfiguration; existing generic model contract.
import assert from 'node:assert/strict';
import {sciComposed} from './fcc_sci_composed_model.mjs';
const rates=[[0,160],[18,1920],[55,266240]];
let cases=0,changes=0,bytes=0,checks=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
for(const initial of rates)for(const next of rates)if(initial!==next)for(const origin of [0,2**40]){
 const d=sciComposed({baud:initial[0],clock:origin});
 d.write(0x102d,4);
 let now=origin;
 for(const [epoch,[baud,frame]] of [initial,next,initial].entries()){
  if(epoch){
   eq(d.write(0x102b,baud),true,'accepted idle configuration');changes++;
  }
  const s=d.state();
  eq([s.baud,s.frame,s.control,s.rx.enabled,s.tx.enabled],[baud,frame,4,true,false],'receive-only configuration');
  eq([s.now,s.rx.now,s.tx.now],[now,now,now],'clock continuity');
  const start=now+3,end=start+frame,value=[0x35,0xca,0x69][epoch];
  d.receiveAt(start,value);
  d.advance(end-1);eq(d.read(0x102e),192,'not complete one tick before boundary');
  d.advance(end);eq(d.read(0x102e),224,'complete at expected boundary');
  eq(d.read(0x102f),value,'clean data');eq(d.read(0x102e),192,'data consumed');
  eq(d.state().rx.queued,0,'receive queue empty');
  now=end;bytes++;
 }
 d.advance(now+initial[1]);eq(d.read(0x102e),208,'idle notification uses final frame period');
 d.read(0x102f);eq(d.read(0x102e),192,'idle consumed');
 eq([d.completed,d.discarded,d.resets],[[],[],[]],'no transmit or reset events');
 cases++;
}
console.log(JSON.stringify({cases,changes,bytes,checks}));
