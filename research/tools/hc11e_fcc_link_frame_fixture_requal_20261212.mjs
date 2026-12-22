// Synthetic record boundary + READY/strobe layer on the shared two-peer router.
import {createFccSpiRouteFixture} from './hc11e_fcc_spi_route_fixture_requal_20261212.mjs';
export function createFccLinkFrameFixture({readyScripts,inputBits=0,...opts}){
 if(!Array.isArray(readyScripts)||readyScripts.some(s=>!Array.isArray(s)||!s.length||s.some(n=>!Number.isInteger(n)||n<0||n>10))||![0,16,64,80].includes(inputBits))throw Error('explicit ready scripts required');
 const scripts=readyScripts.map(s=>s.slice()),router=createFccSpiRouteFixture(opts),records=[];
 let record=-1,index=0,attempt=0,ready=false,phase='idle',active=false,polls=[],events=[];
 const requirePhase=p=>{if(phase!==p)throw Error('frame phase '+p);};
 return {
  init(m){router.init(m);m[0x400]=0;m[0x402]=0;},
  beginRecord(){const s=router.snapshot();if(active||s.selected||s.owner||phase!=='idle'||record+1>=scripts.length)throw Error('record boundary required');record++;index=0;attempt=0;ready=false;active=true;polls=[];events=[];},
  endRecord(){const s=router.snapshot();if(!active||s.selected||s.owner||phase!=='idle')throw Error('record not idle');records.push({index,attempt,polls,events});active=false;},
  read(p,m){if(p===0x400){if(!active)throw Error('no active record');requirePhase('idle');ready=attempt<(10)&&attempt>=(scripts[record][index]??10);attempt++;polls.push([index,attempt,ready]);return (m[p]&~0x58)|inputBits|(ready?0:8);}
   if(p===0x102a&&router.snapshot().owner==='link'){requirePhase('pulsed');const v=router.read(p,m);events.push(['read',index,v]);index++;attempt=0;ready=false;phase='idle';return v;}
   return router.read(p,m);},
  write(p,v,m){if(p===0x400){m[p]=v;return true;}
   if(p===0x402){const a=!!(m[p]&8),b=!!(v&8);if(a!==b){requirePhase(b?'written':'raised');phase=b?'raised':'pulsed';events.push([b?'rise':'fall',index]);}m[p]=v;return true;}
   if(p===0x1008){requirePhase('idle');if(!(v&32)&&!active)throw Error('no active record');}
   if(p===0x102a&&router.snapshot().selected==='link'){requirePhase('idle');if(!active||!ready)throw Error('Link readiness required');const ok=router.write(p,v,m);phase='written';events.push(['write',index,v]);return ok;}
   return router.write(p,v,m);},
  afterCycles:(...a)=>router.afterCycles(...a),
  snapshot(){return {active,phase,record,index,records:structuredClone(records),router:router.snapshot()};}
 };
}
