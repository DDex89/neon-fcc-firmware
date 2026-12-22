// Offline dynamic finite ADC epoch, explicit host retirement and initialization.
// Only modeled ADC/OPTION/COP/timer state; no silicon reset-default claim.
import {createDynamicAdcOptionFixture} from './hc11e_dynamic_adc_option_20261213.mjs';
export function createDynamicAdcEpoch({id,...options}){
 if(typeof id!=='string'||!id.length)throw Error('explicit epoch identity');
 const dev=createDynamicAdcOptionFixture(options);
 let lifecycle='new',memory=null;
 const live=m=>{if(lifecycle!=='active')throw Error('inactive ADC epoch');if(m!==memory)throw Error('foreign epoch memory');};
 return {
  init(m){
   if(lifecycle!=='new')throw Error('fresh ADC epoch required');
   if(!(m instanceof Uint8Array)||m.length!==65536)throw Error('64 KiB memory required');
   dev.init(m);m.fill(0,0x1030,0x1035); // deterministic backing seed, not physical reset
   memory=m;lifecycle='active';
  },
  read(p,m){live(m);return dev.read(p,m);},
  write(p,v,m){live(m);return dev.write(p,v,m);},
  afterCycles(m,end,cost,ev){live(m);dev.afterCycles(m,end,cost,ev);},
  retire(m){
   live(m);
   const s=dev.snapshot().adc.history;
   if(s.queued||dev.configuration().queued!==null||dev.cop()?.queued!=null)throw Error('retire at committed boundary only');
   lifecycle='retired';memory=null;
  },
  snapshot(){return {id,lifecycle,adc:dev.snapshot().adc,configuration:dev.configuration(),cop:dev.cop(),timer:dev.stats()};}
 };
}
