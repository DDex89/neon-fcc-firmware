// Opt-in idle SPDR discard witness; existing strict bus and known reads unchanged.
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_epoch.mjs';
export function createSpiUnknownCleanup({authorizeDiscard,...opts}) {
 const epoch=createResetPeripheralEpoch(opts),discards=[];
 let initialized=false,statusAt=null;
 return {
  ...epoch,
  init(m){epoch.init(m);initialized=true;},
  read(p,m){
   if(p===0x1029){const v=epoch.read(p,m);statusAt=epoch.snapshot().timer.clock;return v;}
   if(p!==0x102a)return epoch.read(p,m);
   const s=epoch.snapshot().spi;
   if(s.transport.receive!==null){const v=epoch.read(p,m);statusAt=null;return v;}
   if(!initialized||s.transport.busy||s.pending!==null||statusAt===null)throw Error('unknown SPDR outside idle discard boundary');
   const now=s.transport.now,v=authorizeDiscard?.({now,statusAt});
   if(!Number.isInteger(v)||v<0||v>255)throw Error('explicit byte witness required');
   discards.push({now,statusAt,witness:v});statusAt=null;return v;
  },
  write(p,v,m){const ok=epoch.write(p,v,m);if(p===0x1028||p===0x102a)statusAt=null;return ok;},
  snapshot(){return {epoch:epoch.snapshot(),statusAt,discards:structuredClone(discards)};}
 };
}
