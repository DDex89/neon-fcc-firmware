import {sciRxControl} from './fcc_sci_rx_control.mjs';
export function verifySciRxControl(){
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 const reject=(fn,s)=>{let ok=false;try{fn()}catch{ok=true}ck(ok,s)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r,fresh=()=>sciRxControl({baud}),f=fresh().frame;
  {
   const d=fresh();d.enable(true);d.advance(3*f);
   ck(d.readStatus()===0,'initial idle not a transition');
   d.receiveAt(3*f,0x55);d.advance(4*f);ck(d.readStatus()===32,'ready');
   ck(d.readData()===0x55&&d.readStatus()===0,'clear data');
   d.advance(5*f-1);ck(d.readStatus()===0,'idle not yet');
   d.advance(5*f);ck(d.readStatus()===16,'idle');
   d.readData();d.advance(8*f);ck(d.readStatus()===0,'no repeated idle');
   d.receiveAt(8*f,0xaa);d.advance(10*f);ck(d.readStatus()===48,'rearm idle');
   ck(d.readData()===0xaa&&d.readStatus()===0,'combined clear');
   cases++;
  }
  for(const errors of [0,2,4,6]){
   const d=fresh();d.enable(true);d.receiveAt(0,0x12,errors);d.receiveAt(f,0x34,6);
   d.advance(f);ck(d.state().flags===(32|errors),'error metadata');
   ck(d.readData()===0x12&&d.state().flags===(32|errors),'unarmed read');
   d.advance(2*f);ck(d.readStatus()===(40|errors),'overrun preserves old flags');
   ck(d.readData()===0x12&&d.readStatus()===0,'old data preserved');
   ck(d.stats.accepted===1&&d.stats.overruns===1,'accounting');
   d.receiveAt(2*f,0x56);d.advance(3*f);ck(d.readStatus()===32&&d.readData()===0x56,'recovery');
   cases++;
  }
  for(const gap of [0,f-1,f,f+1]){
   const d=fresh();d.enable(true);d.receiveAt(0,1);d.receiveAt(f+gap,2);
   d.advance(f);d.readStatus();d.readData();d.advance(2*f+gap);
   ck(d.readStatus()===(32|(gap>=f?16:0)),'idle gap threshold');
   ck(d.readData()===2&&d.readStatus()===0,'second byte');
   cases++;
  }
  {
   const d=fresh();reject(()=>d.receiveAt(0,1),'disabled');
   d.enable(true);d.receiveAt(0,1);reject(()=>d.receiveAt(1,2),'overlap');
   reject(()=>d.enable(false),'pending guard');d.advance(f);d.reset();d.advance(3*f);
   ck(!d.state().enabled&&d.readStatus()===0&&d.state().queued===0,'reset');
   d.enable(true);d.receiveAt(3*f,2);d.advance(4*f);ck(d.readStatus()===32&&d.readData()===2,'post reset');
   cases++;
  }
 }
 return {checks,cases,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciRxControl(),null,2));
