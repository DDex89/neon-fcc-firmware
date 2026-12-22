// Group06 candidate sibling; original pinned fixture remains unchanged.
// One synthetic router, one OPTION/COP domain and one storage domain per epoch.
import {createFccSpiRouteFixture} from './hc11e_fcc_spi_route_dynamic_20261213.mjs';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';
import {createEepromEvent} from './hc11_eeprom_event_fixture_requal_20261212.mjs';
const byte=v=>Number.isInteger(v)&&v>=0&&v<=255;
export function createUnifiedEpoch({configSeed,eHz,phaseOffset,eeprom,authorizeDiscard,readyScripts,inputBits=0,linkRequestPulsePolicy='reject',pprogWritePolicy='reject',...opts},storage=createEepromEvent({configSeed,eeprom,pprogWritePolicy})){
 if(!['reject','idle-zero'].includes(pprogWritePolicy)||!!storage.state().pprogIdleZero!==(pprogWritePolicy==='idle-zero'))throw Error('matching PPROG write policy required');
 if(!['reject','latch-only','latch-two-timeout'].includes(linkRequestPulsePolicy))throw Error('invalid Link request pulse policy');
 if(!Array.isArray(readyScripts)||readyScripts.some(s=>!Array.isArray(s)||!s.length||s.some(n=>!Number.isInteger(n)||n<0||n>10))||![0,16,64,80].includes(inputBits))throw Error('explicit READY scripts required');
 if(storage.state().map.configSeed!==configSeed||storage.state().now!==0||storage.state().retired)throw Error('fresh matching storage required');
 const scripts=structuredClone(readyScripts),router=createFccSpiRouteFixture(opts);
 const dev=attachOptionConfig({...router,snapshot:()=>router.snapshot().peripheral},{configSeed,eHz,phaseOffset,disabledCopPolicy:opts.disabledCopPolicy});
 let retired=false,initialized=false,record=-1,active=false,phase='idle',index=0,attempt=0,ready=false,statusAt=null;
 const records=[],discards=[];let polls=[],events=[];
 // Scoped first notification pulse, separate from a selected Link byte.
 // Only latch edges; no READY effect, peer event, reply or physical timing claim.
 const retryEnabled=linkRequestPulsePolicy==='latch-two-timeout';
 const pulseEnabled=linkRequestPulsePolicy!=='reject';
 let requestStage='idle',requestAt=null,readyLatchAt=null,riseAt=null;
 const requestPulses=[];
 // Second notification only after an observed timeout and cleanup, not a Link frame.
 // Keep status ownership unchanged; original SPCR rewrite clears statusAt.
 let recovery=null;
 const clearRequest=()=>{requestStage='idle';requestAt=readyLatchAt=riseAt=null;};
 const idleRoute=()=>{const r=router.snapshot(),s=r.peripheral.spi;
  return !active&&record===-1&&phase==='idle'&&!r.selected&&!r.owner&&!s.transport.busy&&s.pending===null;};
 const recoveryContext=()=>{if(!recovery||!idleRoute())return false;
  const r=router.snapshot();return r.used.driver===1&&r.used.link===0&&r.history.length===recovery.historyLength&&r.peripheral.spi.transport.receive===recovery.retained;};
 const abortRecovery=()=>{if(recovery&&recovery.stage!=='consumed'){recovery.stage='invalid';if(requestStage!=='high')clearRequest();}};
 const recovering=()=>retryEnabled&&requestPulses.length===1&&recovery&&recovery.stage!=='invalid';
 const recoveryStart=(now)=>{
  const r=router.snapshot(),retained=r.peripheral.spi.transport.receive;
  recovery={stage:'arm',fallAt:now,readyArmAt:null,polls:[],statusAt:null,dataAt:null,releaseAt:null,spcrAt:null,historyLength:r.history.length,retained};
  if(opts.spiReadPolicy!=='retained'||!byte(retained)||!recoveryContext()||statusAt!==null)abortRecovery();
 };
 const recoveryRead=(p,v)=>{
  if(!recovering())return;
  if(!recoveryContext()){abortRecovery();return;}
  const now=router.snapshot().now,stage=recovery.stage;
  if(p===0x400){
   if(stage==='arm'||stage==='eligible')return; // RMW read, not a polling witness.
   if(stage!=='polls'||!(v&8)||now<=(recovery.polls.at(-1)??recovery.readyArmAt)){abortRecovery();return;}
   recovery.polls.push(now);if(recovery.polls.length===10)recovery.stage='status';return;
  }
  if(p===0x1029){
   if(stage!=='status'||v!==0||now<=recovery.polls.at(-1)){abortRecovery();return;}
   recovery.statusAt=now;recovery.stage='data';return;
  }
  if(p===0x102a){
   if(stage!=='data'||v!==recovery.retained||statusAt!==recovery.statusAt||now<=recovery.statusAt){abortRecovery();return;}
   recovery.dataAt=now;recovery.stage='release';
  }
 };
 const recoveryWrite=(p,v,old)=>{
  if(!recovering())return;
  if(!recoveryContext()){abortRecovery();return;}
  const now=router.snapshot().now,stage=recovery.stage;
  if(p===0x400){
   if(stage==='eligible')return;
   if(stage==='arm'&&(v&8)&&!((v^old)&~8)&&now>recovery.fallAt){recovery.readyArmAt=now;recovery.stage='polls';return;}
   abortRecovery();return;
  }
  if(p===0x403){
   if(stage==='eligible')return;
   if(stage==='release'&&(v^old)===1&&(v&1)&&now>recovery.dataAt){recovery.releaseAt=now;recovery.stage='spcr';return;}
   abortRecovery();return;
  }
  if(p===0x1028){
   if(stage==='spcr'&&v===0x54&&statusAt===null&&now>recovery.releaseAt){recovery.spcrAt=now;recovery.stage='eligible';return;}
   abortRecovery();return;
  }
  if(p===0x102a||(p===0x402&&v!==old))abortRecovery();
 };
 const pulseSlot=()=>requestPulses.length===0||(retryEnabled&&requestPulses.length===1&&recovery?.stage==='eligible'&&recoveryContext());
 const noPeer=()=>statusAt===null&&pulseSlot()&&idleRoute();
 const requestWrite=(p,v,old)=>{
  if(!pulseEnabled||!pulseSlot())return;
  if(!byte(v)){clearRequest();return;}
  if(p===0x403&&((v^old)===1)&&!(v&1)&&noPeer()){
   clearRequest();requestStage='request';requestAt=router.snapshot().now;return;
  }
  if(p===0x400&&requestStage==='request'&&(v&8)&&!((v^old)&~8)&&noPeer()&&router.snapshot().now>requestAt){
   requestStage='armed';readyLatchAt=router.snapshot().now;return;
  }
  if(requestStage!=='idle')clearRequest();
 };
 const requestEdge=(v,m)=>{
  if(!pulseEnabled||!byte(v)||!noPeer()||(v^m[0x402])!==8)return false;
  const now=router.snapshot().now;
  if((v&8)&&requestStage==='armed'&&now>readyLatchAt){requestStage='high';riseAt=now;m[0x402]=v;return true;}
  if(!(v&8)&&requestStage==='high'&&now>riseAt){
   requestPulses.push({requestAt,readyLatchAt,riseAt,fallAt:now});clearRequest();m[0x402]=v;
   if(retryEnabled){if(requestPulses.length===1)recoveryStart(now);else recovery.stage='consumed';}return true;
  }
  return false;
 };
 const live=()=>{if(retired||!initialized)throw Error('inactive epoch');};
 const idle=()=>{if(phase!=='idle')throw Error('Link phase not idle');};
 return {
  init(m){if(retired||initialized)throw Error('fresh epoch only');dev.init(m);m[0x400]=0;m[0x402]=0;initialized=true;},
  beginRecord(){live();idle();if(requestStage!=='idle')throw Error('Link request pulse pending');const r=router.snapshot();if(active||r.selected||r.owner||record+1>=scripts.length)throw Error('record boundary');record++;if(retryEnabled)abortRecovery();active=true;index=attempt=0;ready=false;polls=[];events=[];statusAt=null;},
  endRecord(){live();idle();const r=router.snapshot();if(!active||r.selected||r.owner)throw Error('record boundary');records.push({index,polls,events});active=false;statusAt=null;},
  receiveAt(...args){live();return router.receiveAt(...args);},
  schedule(event){live();storage.schedule(event);},
  read(p,m){live();if(p===0x400&&active){idle();ready=attempt<10&&attempt>=(scripts[record][index]??10);polls.push([index,++attempt,ready]);return (m[p]&~0x58)|inputBits|(ready?0:8);}
   if(p===0x1029){const v=dev.read(p,m);statusAt=router.snapshot().now;recoveryRead(p,v);return v;}
   if(p===0x102a){const r=router.snapshot(),spi=r.peripheral.spi;
    if(r.owner){if(r.owner==='link'&&phase!=='pulsed')throw Error('Link pulse required');const v=dev.read(p,m);if(r.owner==='link'){events.push(['read',index++,v]);attempt=0;ready=false;phase='idle';}statusAt=null;return v;}
    if(!active&&opts.spiReadPolicy==='retained'){const v=dev.read(p,m);recoveryRead(p,v);return v;}
    if(!active||phase!=='idle'||spi.transport.busy||spi.pending!==null||statusAt===null)throw Error('discard boundary');
    const known=spi.transport.receive!==null,witness=authorizeDiscard?.({known,now:r.now,statusAt});if(!byte(witness))throw Error('discard authorization');
    const value=known?spi.transport.receive:witness;discards.push({record,known,value,at:r.now,statusAt});statusAt=null;return value;
   }
   const v=storage.read(p)??dev.read(p,m);if(retryEnabled&&p===0x400)recoveryRead(p,v??m[p]);return v;
  },
  write(p,v,m){live();const old=m[p];
   if(pulseEnabled&&requestStage==='high'&&p!==0x402)throw Error('Link request pulse pending');
   if(p===0x400){m[p]=v;recoveryWrite(p,v,old);requestWrite(p,v,old);return true;}
   if(p===0x402){
    if(requestEdge(v,m))return true;
    if(requestStage==='high')throw Error('Link request pulse pending');
    const a=!!(m[p]&8),b=!!(v&8);if(a!==b){if(phase!==(b?'written':'raised'))throw Error('Link strobe order');phase=b?'raised':'pulsed';events.push([b?'rise':'fall',index]);}m[p]=v;recoveryWrite(p,v,old);requestWrite(p,v,old);return true;}
   if(p===0x1008){idle();if(!(v&32)&&!active)throw Error('Link record required');}
   if(p===0x102a&&router.snapshot().selected==='link'){idle();if(!active||!ready)throw Error('Link READY required');const ok=dev.write(p,v,m);phase='written';events.push(['write',index,v]);statusAt=null;return ok;}
   const ok=storage.write(p,v)||dev.write(p,v,m);if(p===0x1028||p===0x102a)statusAt=null;recoveryWrite(p,v,old);requestWrite(p,v,old);return ok;
  },
  afterCycles(m,end,cost,ev){live();dev.afterCycles(m,end,cost,ev);storage.afterCycles(m,end,cost);},
  restart(interruption){live();if(requestStage!=='idle')throw Error('Link request pulse pending');const next=storage.restart(interruption);retired=true;return next;},
  snapshot(){return {retired,active,record,phase,index,statusAt,polls:structuredClone(polls),events:structuredClone(events),records:structuredClone(records),discards:structuredClone(discards),...(pulseEnabled?{linkRequestPulse:{stage:requestStage,requestAt,readyLatchAt,riseAt,pulses:structuredClone(requestPulses)}}:{}),...(retryEnabled?{linkRetryRecovery:structuredClone(recovery)}:{}),router:router.snapshot(),configuration:dev.configuration(),cop:dev.cop(),storage:storage.state(),bytes:storage.snapshot()};}
 };
}
