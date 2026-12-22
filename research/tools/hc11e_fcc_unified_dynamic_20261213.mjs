// Group06 candidate sibling; original pinned fixture remains unchanged.
// One synthetic router, one OPTION/COP domain and one storage domain per epoch.
import {createFccSpiRouteFixture} from './hc11e_fcc_spi_route_dynamic_20261213.mjs';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {createEepromEvent} from './hc11_eeprom_event_fixture_requal_20261212.mjs';
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
export function createUnifiedEpoch({configSeed,eHz,phaseOffset,eeprom,authorizeDiscard,readyScripts,inputBits=0,...opts},storage=createEepromEvent({configSeed,eeprom})){
 if(!Array.isArray(readyScripts)||readyScripts.some(s=>!Array.isArray(s)||!s.length||s.some(n=>!Number.isInteger(n)||n<0||n>10))||![0,16,64,80].includes(inputBits))throw Error('explicit READY scripts required');
 if(storage.state().map.configSeed!==configSeed||storage.state().now!==0||storage.state().retired)throw Error('fresh matching storage required');
 const scripts=structuredClone(readyScripts),router=createFccSpiRouteFixture(opts);
 const dev=attachOptionConfig({...router,snapshot:()=>router.snapshot().peripheral},{configSeed,eHz,phaseOffset,disabledCopPolicy:opts.disabledCopPolicy});
 let retired=false,initialized=false,record=-1,active=false,phase='idle',index=0,attempt=0,ready=false,statusAt=null;
 const records=[],discards=[];let polls=[],events=[];
 const live=()=>{if(retired||!initialized)throw Error('inactive epoch');};
 const idle=()=>{if(phase!=='idle')throw Error('Link phase not idle');};
 return {
  init(m){if(retired||initialized)throw Error('fresh epoch only');dev.init(m);m[0x400]=0;m[0x402]=0;initialized=true;},
  beginRecord(){live();idle();const r=router.snapshot();if(active||r.selected||r.owner||record+1>=scripts.length)throw Error('record boundary');record++;active=true;index=attempt=0;ready=false;polls=[];events=[];statusAt=null;},
  endRecord(){live();idle();const r=router.snapshot();if(!active||r.selected||r.owner)throw Error('record boundary');records.push({index,polls,events});active=false;statusAt=null;},
  receiveAt(...args){live();return router.receiveAt(...args);},
  schedule(event){live();storage.schedule(event);},
  read(p,m){live();if(p===0x400&&active){idle();ready=attempt<10&&attempt>=(scripts[record][index]??10);polls.push([index,++attempt,ready]);return (m[p]&~0x58)|inputBits|(ready?0:8);}
   if(p===0x1029){const v=dev.read(p,m);statusAt=router.snapshot().now;return v;}
   if(p===0x102a){const r=router.snapshot(),spi=r.peripheral.spi;
    if(r.owner){if(r.owner==='link'&&phase!=='pulsed')throw Error('Link pulse required');const v=dev.read(p,m);if(r.owner==='link'){events.push(['read',index++,v]);attempt=0;ready=false;phase='idle';}statusAt=null;return v;}
    if(!active&&opts.spiReadPolicy==='retained')return dev.read(p,m);
    if(!active||phase!=='idle'||spi.transport.busy||spi.pending!==null||statusAt===null)throw Error('discard boundary');
    const known=spi.transport.receive!==null,witness=authorizeDiscard?.({known,now:r.now,statusAt});if(!byte(witness))throw Error('discard authorization');
    const value=known?spi.transport.receive:witness;discards.push({record,known,value,at:r.now,statusAt});statusAt=null;return value;
   }
   return storage.read(p)??dev.read(p,m);
  },
  write(p,v,m){live();if(p===0x400){m[p]=v;return true;}
   if(p===0x402){const a=!!(m[p]&8),b=!!(v&8);if(a!==b){if(phase!==(b?'written':'raised'))throw Error('Link strobe order');phase=b?'raised':'pulsed';events.push([b?'rise':'fall',index]);}m[p]=v;return true;}
   if(p===0x1008){idle();if(!(v&32)&&!active)throw Error('Link record required');}
   if(p===0x102a&&router.snapshot().selected==='link'){idle();if(!active||!ready)throw Error('Link READY required');const ok=dev.write(p,v,m);phase='written';events.push(['write',index,v]);statusAt=null;return ok;}
   const ok=storage.write(p,v)||dev.write(p,v,m);if(p===0x1028||p===0x102a)statusAt=null;return ok;
  },
  afterCycles(m,end,cost,ev){live();dev.afterCycles(m,end,cost,ev);storage.afterCycles(m,end,cost);},
  restart(interruption){live();const next=storage.restart(interruption);retired=true;return next;},
  snapshot(){return {retired,active,record,phase,index,statusAt,polls:structuredClone(polls),events:structuredClone(events),records:structuredClone(records),discards:structuredClone(discards),router:router.snapshot(),configuration:dev.configuration(),cop:dev.cop(),storage:storage.state(),bytes:storage.snapshot()};}
 };
}
