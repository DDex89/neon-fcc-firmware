// Group06 candidate sibling; original pinned fixture remains unchanged.
// Opt-in synthetic HC11E reset epoch, fixed normal register base 0x1000.
// Fresh modeled peripherals; no silicon reset, ADC power-up timing, or board retention.
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
import {createSpiAddressBus} from './hc11e_spi_address_bus.mjs';
import {sciBitCycles} from './fcc_sci_timed_model.mjs';
export function createResetPeripheralEpoch({priorBaud,priorDivider,baudPolicy,sample,peerByte,adcProvider,adcReadPolicy='packet'}) {
  if(!['packet','slot'].includes(adcReadPolicy))throw Error('invalid ADC read policy');
  if(adcReadPolicy==='slot'&&typeof adcProvider!=='function')throw Error('slot policy requires explicit finite ADC provider');
  if (!['summary','retain'].includes(baudPolicy)) throw Error('explicit BAUD policy required');
  sciBitCycles(priorBaud);
  if (![0,1,2,3].includes(priorDivider)) throw Error('explicit SPR seed required');
  if (typeof peerByte !== 'function') throw Error('synthetic peer required');
  const baud=baudPolicy==='summary'?4:priorBaud&7;
  const base=irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:sample});
  const timer=adcProvider===undefined?base:attachDynamicAdc(base,adcProvider);
  const sci=sciComposed({baud}), bridge=attachSciControl(timer,sci);
  const spi=createSpiRegisterFixture(priorDivider), bus=createSpiAddressBus(spi,peerByte);
  let adcPowered=false,adcConfigured=false,adcGeneration=0,adcReady=false,initialized=false;
  const owned=p=>p>=0x1028&&p<=0x102a;
  function init(m) {
    if(initialized)throw Error('fresh epoch initialization only');
    // Deterministic backing bytes are fixture seeds, not actual silicon defaults.
    m.fill(0,0x1000,0x1040); bridge.init(m);m[0x103d]=1;initialized=true;
  }
  function read(p,m) {
    if(owned(p))return bus.read(p,m);
    if(p>=0x1010&&p<=0x1015)throw Error('indeterminate input capture in this epoch fixture');
    if(p===0x1030&&!adcConfigured)throw Error('indeterminate reset ADCTL');
    if(p>=0x1031&&p<=0x1034){
      if(adcReadPolicy==='slot'){
        if(!adcConfigured||timer.adcAvailability().published<=p-0x1031)throw Error('no fresh ADC result slot');
      }else if(!adcReady)throw Error('no fresh complete ADC sequence');
    }
    if(p===0x102f&&!(sci.state().rx.flags&32))throw Error('no fresh SCI receive byte');
    return bridge.read(p,m);
  }
  function write(p,v,m) {
    if(owned(p))return bus.write(p,v,m);
    if(p===0x1030){
      if(!adcPowered)throw Error('ADC disabled after reset; explicit fixture readiness required');
      const handled=bridge.write(p,v,m);
      adcConfigured=true;adcReady=false;adcGeneration=timer.conversions.length;return handled;
    }
    if(p===0x1039||p===0x103d)throw Error('OPTION/INIT writes outside epoch fixture');
    return bridge.write(p,v,m);
  }
  function afterCycles(m,end,cost,ev){
    if(!initialized)throw Error('initialize epoch first');
    bridge.afterCycles(m,end,cost,ev);bus.afterCycles(m,end,cost);
    if(adcConfigured){
      // A prior conversion can finish on the same boundary as a new ADCTL write.
      // In dynamic mode readiness belongs to the current sequence, not a count delta.
      if(adcProvider===undefined){if(timer.conversions.length>adcGeneration)adcReady=true;}
      else if(adcReadPolicy==='slot')adcReady=timer.adcAvailability().complete;
      else {const s=timer.adcSnapshot();adcReady=s.generation>0&&!s.queued&&!s.pending;}
    }
    if(timer.stats().clock!==spi.state().transport.now)throw Error('SPI clock divergence');
  }
  return {init,read,write,afterCycles,select:v=>spi.select(v),receiveAt:(...v)=>sci.receiveAt(...v),
    // Explicit host precondition, not an emulation of OPTION.ADPU or settling delay.
    supplyAdcReadiness(){if(!initialized)throw Error('initialize epoch first');adcPowered=true;},
    snapshot(){return {timer:timer.stats(),spi:spi.state(),spcr:spi.readControl(),sci:sci.state(),
      adc:{powered:adcPowered,configured:adcConfigured,ready:adcReady,conversions:structuredClone(timer.conversions),aborts:structuredClone(timer.aborts),...(adcProvider===undefined?{}:{input:timer.adcSnapshot()}),...(adcReadPolicy==='slot'?{availability:timer.adcAvailability()}: {})},
      sciCompleted:structuredClone(sci.completed),sciDiscarded:structuredClone(sci.discarded)};}
  };
}
