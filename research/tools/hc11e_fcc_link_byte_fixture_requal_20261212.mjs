// Offline logical Link byte subset; not companion semantics or a physical bus model.
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
export function createFccLinkByteFixture({priorBaud,priorDivider,baudPolicy,sample,inputBits,readyAfter,replies}) {
 if(!byte(inputBits)||inputBits&~0x50||!Array.isArray(readyAfter)||!readyAfter.length||readyAfter.some(n=>!Number.isInteger(n)||n<0||n>10)||!Array.isArray(replies)||replies.some(v=>!byte(v)))throw Error('explicit logical input and reply seeds required');
 const limits=[...readyAfter],rx=[...replies],history=[],polls=[];
 let index=0,attempt=0,ready=false,selected=false,phase='idle',observed=false,now=0;
 const epoch=createResetPeripheralEpoch({priorBaud,priorDivider,baudPolicy,sample,peerByte:()=>rx[index]});
 const requirePhase=(p)=>{if(phase!==p)throw Error('Link phase: expected '+p);};
 return {
  init(m){epoch.init(m);m[0x0400]=0;m[0x0402]=0;m[0x1008]=0x20;},
  supplyAdcReadiness:()=>epoch.supplyAdcReadiness(),
  read(p,m){
   if(p===0x0400){requirePhase('idle');const limit=limits[index]??10;ready=attempt>=limit&&attempt<10;attempt++;polls.push({index,attempt,ready});return (m[p]&~0x58)|inputBits|(ready?0:8);}
   if(p===0x1029){const v=epoch.read(p,m);if(phase==='pulsed'&&(v&128))observed=true;return v;}
   if(p===0x102a){requirePhase('pulsed');if(!observed)throw Error('Link status observation required');const v=epoch.read(p,m);history.push({kind:'read',index,value:v,at:now});index++;attempt=0;ready=false;phase='idle';observed=false;return v;}
   return epoch.read(p,m);
  },
  write(p,v,m){
   if(p===0x0400){m[p]=v;return true;}
   if(p===0x1008){const next=!(v&32);if(next!==selected){requirePhase('idle');epoch.select(next);selected=next;history.push({kind:'select',value:next,at:now});}m[p]=v;return true;}
   if(p===0x0402){const prev=!!(m[p]&8),next=!!(v&8);if(prev!==next){requirePhase(next?'written':'raised');phase=next?'raised':'pulsed';history.push({kind:next?'rise':'fall',index,at:now});}m[p]=v;return true;}
   if(p===0x102a){requirePhase('idle');if(!selected||!ready||index>=rx.length)throw Error('Link selection/readiness/reply required');const ok=epoch.write(p,v,m);phase='written';history.push({kind:'write',index,value:v,at:now});return ok;}
   return epoch.write(p,v,m);
  },
  afterCycles(m,end,cost,ev){epoch.afterCycles(m,end,cost,ev);now=end;},
  snapshot(){return {now,index,attempt,ready,selected,phase,observed,polls:structuredClone(polls),history:structuredClone(history),peripheral:epoch.snapshot()};}
 };
}
