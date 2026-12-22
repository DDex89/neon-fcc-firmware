// Explicit instruction-scoped dummy read, not a general unknown-data policy.
import {createFccLinkFrameFixture} from './hc11e_fcc_link_frame_fixture_requal_20261212.mjs';
export function createFccLinkCleanupFixture({authorizeDiscard,...opts}) {
 const frame=createFccLinkFrameFixture(opts),discards=[];
 let statusAt=null;
 return {
  ...frame,
  read(p,m){
   if(p===0x1029){const v=frame.read(p,m);statusAt=frame.snapshot().router.now;return v;}
   if(p!==0x102a)return frame.read(p,m);
   const s=frame.snapshot(),r=s.router,spi=r.peripheral.spi;
   if(r.owner)return frame.read(p,m);
   if(!s.active||s.phase!=='idle'||spi.transport.busy||spi.pending!==null||statusAt===null)return frame.read(p,m);
   const last=r.history.findLast(e=>e.kind==='read'),known=!!last;
   const witness=authorizeDiscard?.({known,now:r.now,statusAt});
   if(!Number.isInteger(witness)||witness<0||witness>255)throw Error('explicit discard authorization required');
   const value=known?last.value:witness;
   discards.push({record:s.record,known,value,at:r.now,statusAt});statusAt=null;return value;
  },
  write(p,v,m){const ok=frame.write(p,v,m);if(p===0x102a||p===0x1028)statusAt=null;return ok;},
  beginRecord(){frame.beginRecord();statusAt=null;},
  endRecord(){frame.endRecord();statusAt=null;},
  snapshot(){return {...frame.snapshot(),discards:structuredClone(discards)};}
 };
}
