// Offline synthetic direct ADC fixture contract probe; not a production read guard.
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
function run(attachDynamicAdc) {
 const ages=[0,31,32,63,64,95,96,127,128,160];
 let checks=0,histories=0,observations=0,accepted=0,rejected=0,queuedRejected=0,staleRejected=0;
 const check=(v,label)=>{checks++;if(!v)throw Error(label);};
 // Candidate admission only. Do not use this probe as a stock or production adapter.
 const admit=(s,slot,g,policy)=>s.generation===g&&g>0&&!s.queued&&
   (s.pending===null||(policy==='slot'&&slot<s.pending.done));
 for(const equal of [false,true]) for(const restartAge of ages) {
   histories++;
   const m=new Uint8Array(65536);let clock=0;
   const first=[11,22,33,44,55,66,77,88],second=equal?first:[101,102,103,104,105,106,107,108];
   const base={stats:()=>({clock}),afterCycles(_m,end){clock=end;}};
   const d=attachDynamicAdc(base,r=>r.generation===1?first:second);
   const advance=end=>d.afterCycles(m,end,end-clock,{});
   const observe=(generation,expectedDone,values)=>{
     const s=d.adcSnapshot();
     check(s.generation===generation,'current generation');
     check(!s.queued,'not queued');
     check((s.pending?.done??4)===expectedDone,'published count');
     for(let i=0;i<4;i++){
       observations++;
       const want=i<expectedDone;
       const result=admit(s,i,generation,'slot');
       check(result===want,'slot policy');
       check(admit(s,i,generation,'packet')===(expectedDone===4),'packet policy');
       check(!admit(s,i,generation-1,'slot'),'stale generation');
       staleRejected++;
       if(result){accepted++;check(m[0x1031+i]===values[i],'published byte');}
       else rejected++;
     }
   };
   check(d.write(0x1030,16,m)===true,'initial request');
   let s=d.adcSnapshot();
   for(let i=0;i<4;i++){check(!admit(s,i,1,'slot'),'initial queue');queuedRejected++;}
   advance(1);const oldStart=d.adcSnapshot().pending.start;
   advance(oldStart+restartAge);
   observe(1,Math.min(4,Math.floor(restartAge/32)),first);
   check(d.write(0x1030,16,m)===true,'replacement request');
   s=d.adcSnapshot();
   check(s.generation===2&&s.queued!==null,'queued replacement identity');
   for(let i=0;i<4;i++){
     check(!admit(s,i,2,'slot'),'replacement queue');
     check(!admit(s,i,1,'slot'),'old generation invalidated');
     queuedRejected+=2;
   }
   advance(clock+1);
   const start=d.adcSnapshot().pending.start;
   observe(2,0,second);
   const finishedOld=restartAge+1>=128;
   check(d.conversions.length===(finishedOld?1:0),'old completion count');
   check(d.aborts.length===(finishedOld?0:1),'old abort count');
   for(const age of ages){
     advance(start+age);
     observe(2,Math.min(4,Math.floor(age/32)),second);
   }
   check(d.conversions.length===(finishedOld?2:1),'final completion count');
 }
 return {histories,observations,checks,accepted,rejected,queuedRejected,staleRejected};
}
console.log(JSON.stringify(run(attachDynamicAdc)));
