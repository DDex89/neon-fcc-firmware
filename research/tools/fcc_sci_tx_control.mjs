// Offline character-level TX control for classic HC11E, 8N1.
// Explicit boundary convention: preamble begins immediately at TE rising edge.
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
export function sciTxControl({baud=0,clock=0}={}){
 const frame=10*sciBitCycles(baud);
 let now=clock,enabled=false,active=null,holding=null,armed=false;
 const completed=[],discarded=[];
 const start=(kind,value=null)=>{active={kind,value,start:now,end:now+frame}};
 function enable(on){
  if(typeof on!=='boolean')throw Error('boolean TE required');
  if(on===enabled)return;
  if(on&&active)throw Error('re-enable during drain outside model');
  enabled=on;
  if(on)start('preamble');
  else if(holding!==null){discarded.push({kind:'queued-data',value:holding,at:now});holding=null;}
 }
 function status(){return (holding===null?128:0)|(active===null?64:0)}
 function readStatus(){const s=status();armed=!!(s&128);return s}
 function writeData(v){
  if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');
  if(!enabled||!armed||holding!==null)throw Error('write outside ready subset');
  armed=false;
  if(active)holding=v;else start('data',v);
 }
 function advance(end){
  if(!Number.isSafeInteger(end)||end<now)throw Error('nonmonotonic clock');
  while(active&&active.end<=end){
   now=active.end;completed.push(active);active=null;
   if(enabled&&holding!==null){const v=holding;holding=null;start('data',v)}
  }
  now=end;
 }
 function reset(){
  if(active)discarded.push({...active,at:now,kind:'reset-'+active.kind});
  if(holding!==null)discarded.push({kind:'reset-queued-data',value:holding,at:now});
  enabled=false;active=null;holding=null;armed=false;
 }
 return {frame,enable,status,readStatus,writeData,advance,reset,completed,discarded,
 state:()=>({now,enabled,active:active&&{...active},holding,armed})};
}
