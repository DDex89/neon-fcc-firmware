// Opt-in finite ADC + OPTION/COP fixture at normal HC11E register base.
// Offline synthetic inputs only. No SPI/SCI/reset epoch or physical timing claim.
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
import {attachOptionConfig} from './hc11e_option_config_fixture.mjs';

export function createDynamicAdcOptionFixture({provider,configSeed,eHz,phaseOffset}){
 const adc=attachDynamicAdc(irqDevice([],{timerOrder:'clearWins'}),provider);
 let initialized=false;
 const live=()=>{if(!initialized)throw Error('initialize ADC epoch first');};
 const inner={
  ...adc,
  init(m){if(initialized)throw Error('initialize once');adc.init(m);initialized=true;},
  supplyAdcReadiness(){live();},
  snapshot(){
   const s=adc.adcSnapshot();
   return {adc:{configured:s.generation>0,ready:s.generation>0&&!s.pending&&!s.queued,history:s}};
  },
  read(p,m){
   live();
   if(p>=0x1031&&p<=0x1034&&!inner.snapshot().adc.ready)throw Error('no fresh complete ADC sequence');
   return adc.read(p,m);
  },
  write(p,v,m){live();return adc.write(p,v,m);},
  afterCycles(m,end,cost,ev){live();adc.afterCycles(m,end,cost,ev);}
 };
 const dev=attachOptionConfig(inner,{configSeed,eHz,phaseOffset});
 return {
  ...dev,
  read(p,m){live();return dev.read(p,m);},
  write(p,v,m){live();return dev.write(p,v,m);},
  afterCycles(m,end,cost,ev){live();dev.afterCycles(m,end,cost,ev);}
 };
}
