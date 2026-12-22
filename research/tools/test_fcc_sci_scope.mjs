// Generic SCI model capability boundary: isolated register configurations only.
// No firmware, bus traffic, IRQ admission or hardware conformance claim.
import {sciComposed} from './fcc_sci_composed_model.mjs';
export function verifySciScope(){
 let checks=0,cases=0,accepted=0,rejected=0;
 const eq=(a,b,label)=>{checks++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label);};
 const snap=d=>({state:d.state(),completed:d.completed,discarded:d.discarded,resets:d.resets});
 const C1=0x102c,C2=0x102d;
 // Configuration decoding is independent of baud in the current model.
 for(const reg of [C1,C2])for(let v=0;v<256;v++){
  const d=sciComposed(),before=JSON.stringify(snap(d));
  const allowed=reg===C1?v===0:[0,4,8,12].includes(v);
  let ok=true;try{d.write(reg,v)}catch{ok=false}
  eq(ok,allowed,'explicit configuration scope');
  if(ok){
   eq(d.read(reg),v,'accepted configuration readback');
   eq(d.state().tx.enabled,reg===C2&&!!(v&8),'TX enable');
   eq(d.state().rx.enabled,reg===C2&&!!(v&4),'RX enable');
   accepted++;
  }else{
   eq(JSON.stringify(snap(d)),before,'rejection leaves isolated model unchanged');
   rejected++;
  }
  cases++;
 }
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r,d=sciComposed({baud,clock:123});
  d.write(C2,12);d.reset();
  eq(d.state().now,123,'local time retained');
  eq(d.read(0x102b),r,'SCR retained');
  eq(d.read(C1),0,'8N1 subset after reset');
  eq(d.read(C2),0,'control reset');
  eq(d.read(0x102e),192,'status reset');
 }
 return {checks,cases,accepted,rejected,resetConfigurations:32};
}
console.log(JSON.stringify(verifySciScope(),null,2));
