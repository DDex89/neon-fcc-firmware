// Isolated HC11E 8N1 RX latch and idle-line abstraction.
// Character events only, with supplied NF/FE and a conservative full-character idle gap.
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
export function sciRxControl({baud=0,clock=0}={}){
 const frame=10*sciBitCycles(baud),RDRF=32,IDLE=16,OR=8,NF=4,FE=2;
 let now=clock,enabled=false,flags=0,armed=0,data=0,idleAt=Infinity;
 const queue=[],stats={accepted:0,overruns:0,blocked:0,idleEvents:0};
 function enable(on){
  if(typeof on!=='boolean')throw Error('boolean RE required');
  if(on===enabled)return;
  if(queue.length)throw Error('RE change with scheduled frames outside model');
  enabled=on;idleAt=Infinity;
 }
 function receiveAt(start,value,errors=0){
  if(!enabled)throw Error('RX disabled');
  if(!Number.isSafeInteger(start)||start<now||start<(queue.at(-1)?.end??now))throw Error('invalid RX interval');
  if(!Number.isInteger(value)||value<0||value>255||!Number.isInteger(errors)||(errors&~6))throw Error('invalid RX character');
  queue.push({start,end:start+frame,value,errors,begun:false});
 }
 function advance(end){
  if(!Number.isSafeInteger(end)||end<now)throw Error('nonmonotonic clock');
  for(;;){
   const q=queue[0],at=q?(q.begun?q.end:q.start):Infinity;
   const next=Math.min(at,idleAt);
   if(next>end)break;
   now=next;
   // At an exact tie a complete preceding idle interval is recognized first.
   if(idleAt===next){flags|=IDLE;stats.idleEvents++;idleAt=Infinity;}
   if(q&&at===next){
    if(!q.begun){q.begun=true;idleAt=Infinity;}
    else{
     queue.shift();
     if(flags&RDRF){flags|=OR;stats.overruns++;}
     else if(flags&FE)stats.blocked++;
     else{data=q.value;flags|=RDRF|q.errors;stats.accepted++;}
     idleAt=now+frame;
    }
   }
  }
  now=end;
 }
 function readStatus(){armed=flags;return flags;}
 function readData(){const v=data;flags&=~armed;armed=0;return v;}
 function reset(){enabled=false;flags=armed=data=0;queue.length=0;idleAt=Infinity;}
 return {frame,enable,receiveAt,advance,readStatus,readData,reset,stats,
  state:()=>({now,enabled,flags,armed,data,queued:queue.length,idleAt:Number.isFinite(idleAt)?idleAt:null})};
}
