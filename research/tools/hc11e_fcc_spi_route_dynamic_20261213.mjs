// Group06 candidate sibling; original pinned fixture remains unchanged.
// Offline fixed-base FCC dual-peer routing. Both selects active low per reconstructed B4CC.
// Only ordinary, serviced master transfers; no physical I/O or Link protocol semantics.
import {createResetPeripheralEpoch} from './hc11e_reset_peripheral_dynamic_20261213.mjs';
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
const PORTD=0x1008,IO3=0x0403,SPCR=0x1028,SPSR=0x1029,SPDR=0x102a;
const route=(pd,io)=>!(pd&32)?(!(io&4)?'conflict':'link'):(!(io&4)?'driver':null);
export function createFccSpiRouteFixture({priorBaud,priorDivider,baudPolicy,sample,replies,adcProvider,adcReadPolicy,spiReadPolicy='owned',sciBaudWritePolicy='reject'}){
 if(!['owned','retained'].includes(spiReadPolicy))throw Error('invalid SPI read policy');
 if(!replies||!['driver','link'].every(k=>Array.isArray(replies[k])&&replies[k].every(byte)))throw Error('explicit peer reply arrays required');
 const queues={driver:[...replies.driver],link:[...replies.link]},used={driver:0,link:0},history=[];
 let pd=32,io=4,owner=null,observed=false,now=0,initialized=false;
 const epoch=createResetPeripheralEpoch({priorBaud,priorDivider,baudPolicy,sample,adcProvider,adcReadPolicy,sciBaudWritePolicy,peerByte:()=>queues[route(pd,io)][used[route(pd,io)]]});
 const spi=()=>epoch.snapshot().spi;
 const check=()=>{if(!initialized)throw Error('initialize first');};
 return {
  init(m){if(initialized)throw Error('initialize once');epoch.init(m);m[PORTD]=pd;m[IO3]=io;initialized=true;},
  supplyAdcReadiness:()=>epoch.supplyAdcReadiness(),
  receiveAt:(...a)=>epoch.receiveAt(...a),
  read(p,m){check();if(p===PORTD)return pd;if(p===IO3)return io;
   if(p===SPSR){const v=epoch.read(p,m);if(owner&&(v&128))observed=true;return v;}
   if(p===SPDR){if(spiReadPolicy==='retained'&&!owner){const s=spi();if(!s.transport.busy&&s.pending===null&&s.transport.receive!==null)return epoch.read(p,m);}
    if(!owner||!observed||!spi().pending)throw Error('owned completion and status required');const v=epoch.read(p,m);history.push({kind:'read',peer:owner,value:v,at:now});owner=null;observed=false;return v;}
   return epoch.read(p,m);},
  write(p,v,m){check();if(p===PORTD||p===IO3){if(!byte(v))throw Error('invalid latch byte');const next=route(p===PORTD?v:pd,p===IO3?v:io),prev=route(pd,io);if(next==='conflict')throw Error('conflicting selects');if(next!==prev){if(spi().transport.busy)throw Error('busy route change');if(owner&&next!==null)throw Error('service preceding route');epoch.select(next!==null);history.push({kind:'select',peer:next,at:now});}if(p===PORTD)pd=v;else io=v;m[p]=v;return true;}
   if(p===SPCR&&owner)throw Error('service preceding route');
   if(p===SPDR){const peer=route(pd,io);if(!peer)throw Error('no selected peer');if(owner)throw Error('service preceding route');if(used[peer]>=queues[peer].length)throw Error('peer reply exhausted');const ok=epoch.write(p,v,m);used[peer]++;owner=peer;observed=false;history.push({kind:'write',peer,value:v,at:now});return ok;}
   return epoch.write(p,v,m);},
  afterCycles(m,end,cost,ev){check();epoch.afterCycles(m,end,cost,ev);now=end;},
  snapshot(){return {now,pd,io,selected:route(pd,io),owner,observed,used:{...used},history:structuredClone(history),peripheral:epoch.snapshot()};}
 };
}
