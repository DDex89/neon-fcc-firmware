// Offline character-level SCI composition for generic HC11E 8N1.
// No serial IRQ, diagnostic protocol, external connection or sub-bit timing.
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
import {sciTxControl} from './fcc_sci_tx_control.mjs';
import {sciRxControl} from './fcc_sci_rx_control.mjs';
export function sciComposed({baud=0,clock=0,baudWritePolicy='reject'}={}){
 if(!['reject','equal-rate-preamble'].includes(baudWritePolicy))throw Error('invalid SCI BAUD write policy');
 let now=clock,control=0,tx=sciTxControl({baud,clock}),rx=sciRxControl({baud,clock});
 const completed=[],discarded=[],resets=[];let txCopied=0,dropCopied=0;
 function collect(){while(txCopied<tx.completed.length)completed.push(tx.completed[txCopied++]);while(dropCopied<tx.discarded.length)discarded.push(tx.discarded[dropCopied++]);}
 function rxIdle(){const s=rx.state();return !s.queued&&!s.flags;}
 function replace(){tx=sciTxControl({baud,clock:now});rx=sciRxControl({baud,clock:now});txCopied=dropCopied=0;rx.enable(!!(control&4));}
 function advance(end){
  if(!Number.isSafeInteger(end)||end<now)throw Error('nonmonotonic clock');
  tx.advance(end);rx.advance(end);now=end;collect();
 }
 function read(p){
  if(p===0x102b)return baud;
  if(p===0x102c)return 0;
  if(p===0x102d)return control;
  if(p===0x102e)return tx.readStatus()|rx.readStatus();
  if(p===0x102f)return rx.readData();
 }
 function write(p,v){
  if(!Number.isInteger(v)||v<0||v>255)throw Error('byte required');
  if(p===0x102b){
   sciBitCycles(v);if(v===baud)return true;
   // Diagnostic only: preserve character-level state for the first unobserved
   // preamble when the modeled bit period is unchanged. Divider phase on
   // silicon is unknown; no data, status-arm or scheduled RX is admitted.
   const t=tx.state(),r=rx.state();
   if(baudWritePolicy==='equal-rate-preamble'&&sciBitCycles(v)===sciBitCycles(baud)
      &&(control&8)&&t.active?.kind==='preamble'&&t.holding===null&&!t.armed
      &&!r.queued&&!r.flags&&!r.armed&&r.idleAt===null
      &&!Object.values(rx.stats).some(Boolean)&&!completed.length&&!discarded.length){
    baud=v;return true;
   }
   if(t.active||!rxIdle()||(control&8))throw Error('BAUD change outside disabled idle subset');
   collect();baud=v;replace();return true;
  }
  if(p===0x102c){if(v!==0)throw Error('unsupported SCCR1');return true;}
  if(p===0x102d){
   if(v&~12)throw Error('unsupported SCCR2');
   if(((v^control)&4)&&!rxIdle())throw Error('RE change with pending RX outside model');
   tx.enable(!!(v&8));rx.enable(!!(v&4));control=v;collect();return true;
  }
  if(p===0x102e)return true;
  if(p===0x102f){tx.writeData(v);return true;}
  return false;
 }
 function reset(){
  const s=rx.state();resets.push({at:now,queuedRx:s.queued,flags:s.flags});
  tx.reset();rx.reset();collect();baud&=7;control=0;replace();
 }
 return {read,write,advance,receiveAt:(...args)=>rx.receiveAt(...args),reset,completed,discarded,resets,
 afterCycles(_m,end){advance(end)},state:()=>({now,baud,control,frame:tx.frame,tx:tx.state(),rx:rx.state()})};
}
