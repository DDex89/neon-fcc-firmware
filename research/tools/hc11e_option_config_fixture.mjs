// Offline normal-mode fixed-base OPTION/CONFIG subset. No actual device programming.
import {createCopServiceFixture} from './hc11e_cop_service_fixture.mjs';
const OPTION=0x1039, CONFIG=0x103f, COPRST=0x103a;
const PROTECTED=0x33, LIVE=0xc8;
export function createOptionConfigFixture({configSeed,eHz}) {
 if(!Number.isInteger(configSeed)||configSeed<0||configSeed>255||!Number.isSafeInteger(eHz)||eHz<=0)throw Error('explicit CONFIG byte and E-clock required');
 const stabilization=Math.ceil(eHz/10000);
 let now=0,option=0x10,written=false,queued=null,powerAt=null;
 return {
  read(p){return p===OPTION?option:p===CONFIG?configSeed:undefined;},
  write(p,v){
   if(p===CONFIG)throw Error('CONFIG programming outside fixture');
   if(p!==OPTION)return false;
   if(!Number.isInteger(v)||v<0||v>255||queued!==null)throw Error('one OPTION byte per boundary');
   queued=v;return true;
  },
  afterCycles(end,cost){
   if(!Number.isSafeInteger(end)||!Number.isSafeInteger(cost)||cost<0||end-now!==cost||(queued!==null&&cost===0))throw Error('OPTION clock discontinuity');
   now=end;
   if(queued!==null){
    const prev=option,accepted=!written&&end<=64;
    option=(queued&LIVE)|((accepted?queued:prev)&PROTECTED);
    if(accepted)written=true;
    if((option&128)&&!(prev&128))powerAt=end;
    if(!(option&128))powerAt=null;
    queued=null;
   }
  },
  state(){return {now,option,configSeed,written,locked:written||now>=64,rate:option&3,copEnabled:!(configSeed&4),adcPowered:!!(option&128),adcEClock:!(option&64),powerAt,readyAt:powerAt===null?null:powerAt+stabilization,adcReady:powerAt!==null&&now>=powerAt+stabilization,stabilization,queued};}
 };
}
// Explicit startup-origin COP phase convention; only E-clock ADC, no live RC clock model.
// A power-off or clock-source change during an unfinished ADC sequence is unsupported.
// Optional host diagnostic for correctly ordered service writes with NOCOP already set.
// No claim about the internal disabled key latch or actual target CONFIG.
export function attachOptionConfig(epoch,{configSeed,eHz,phaseOffset,disabledCopPolicy='reject'}){
 if(!['reject','service-pairs'].includes(disabledCopPolicy))throw Error('invalid disabled COP policy');
 const cfg=createOptionConfigFixture({configSeed,eHz});
 if(!Number.isInteger(phaseOffset)||phaseOffset<0||phaseOffset>=32768)throw Error('explicit COP phase required');
 let watchdog=cfg.state().copEnabled?createCopServiceFixture({rate:0,phaseOffset}):null;
 let keys=0,fresh=false,disabledArmed=false,disabledQueued=null;
 const requireADC=()=>{const s=cfg.state();if(!s.adcPowered||!s.adcReady||!s.adcEClock)throw Error('ADC outside settled E-clock subset');};
 return {
  ...epoch,
  read(p,m){if(p===OPTION||p===CONFIG)return cfg.read(p);if(p>=0x1030&&p<=0x1034){requireADC();if(!fresh)throw Error('fresh ADCTL required');}return epoch.read(p,m);},
  write(p,v,m){
   if(p===OPTION){const s=cfg.state(),adc=epoch.snapshot().adc;
    if(keys&&!s.locked&&(s.rate!==(v&3)))throw Error('rate change after COP service outside fixture');
    if(adc.configured&&!adc.ready&&((s.option^v)&0xc0))throw Error('active ADC power/clock change outside fixture');
    return cfg.write(p,v);
   }
   if(p===CONFIG)return cfg.write(p,v);
   if(p===COPRST){
    if(watchdog){const ok=watchdog.write(p,v);keys++;return ok;}
    if(disabledCopPolicy==='reject')throw Error('COPRST with disabled COP outside fixture');
    if(disabledQueued!==null)throw Error('one disabled COP byte per boundary');
    if(v!==0x55&&v!==0xaa)throw Error('unsupported disabled COP key');
    if((v===0x55&&disabledArmed)||(v===0xaa&&!disabledArmed))throw Error('unsupported disabled COP key order');
    disabledQueued=v;return true;
   }
   if(p===0x1030){requireADC();const ok=epoch.write(p,v,m);fresh=true;return ok;}
   return epoch.write(p,v,m);
  },
  afterCycles(m,end,cost,ev){
   const prev=cfg.state();
   if(disabledQueued!==null&&(!Number.isSafeInteger(end)||!Number.isSafeInteger(cost)||cost<=0||end-prev.now!==cost))throw Error('disabled COP write requires positive continuous boundary');
   epoch.afterCycles(m,end,cost,ev);cfg.afterCycles(end,cost);const next=cfg.state();
   if((prev.option^next.option)&0xc0)fresh=false;
   if(next.adcReady&&next.adcEClock)epoch.supplyAdcReadiness();
   if(disabledQueued!==null){disabledArmed=disabledQueued===0x55;disabledQueued=null;}
   if(watchdog){if(prev.rate!==next.rate){watchdog=createCopServiceFixture({rate:next.rate,phaseOffset});watchdog.afterCycles(m,end,end);}else watchdog.afterCycles(m,end,cost);}
  },
  supplyAdcReadiness(){throw Error('readiness derived from OPTION in this fixture');},
  configuration:()=>cfg.state(),cop:()=>watchdog?.state()??null
 };
}
