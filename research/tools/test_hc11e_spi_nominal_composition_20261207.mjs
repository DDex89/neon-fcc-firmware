// Ordinary offline composition fixture; no MCU register mapping or device I/O.
import assert from 'node:assert/strict';
import {createSpiController} from './generic_spi_controller.mjs';
import {createSpiClockBridge} from './generic_spi_clock_bridge.mjs';
import {createSpiNominalReference} from './hc11e_spi_nominal_reference.mjs';
let cases=0, frames=0, idleResets=0, checks=0;
const eq=(actual,expected)=>{assert.deepStrictEqual(actual,expected);checks++;};
for(const cpol of [0,1])for(const cpha of [0,1])for(const selector of [0,1,2,3])for(const origin of [0,73])for(const split of [0,1]){
  const divisor=[2,4,16,32][selector];
  const spi=createSpiController(), bridge=createSpiClockBridge(spi);
  spi.advance(origin);
  let clock=origin, serial=0, ref=createSpiNominalReference();
  const tick=dt=>{clock+=dt;bridge.afterCycles(null,clock,dt);eq(spi.state().now,clock);};
  for(let epoch=0;epoch<2;epoch++){
    eq(ref.resetState().control.knownMask,epoch===0?252:255);
    eq(ref.resetState().control.knownValue,epoch===0?4:4|selector);
    eq(ref.readStatus(),0);
    eq(ref.readData(),{known:false,value:null});
    eq(spi.state().receive,null);
    spi.configure({enabled:true,cpol,cpha,divisor});spi.select(true);
    let previous=null;
    for(const [tx,rx] of [[0x35,0xca],[0xa5,0x5a]]){
      tick(3);spi.start(tx,rx);
      const end=clock+8*divisor;
      const pre=8*divisor-1;
      if(split===0)tick(pre);else{tick(1);tick(pre-1);}
      eq(spi.state().completion,null);
      eq(spi.state().receive,previous);
      eq(ref.readStatus(),0);
      eq(ref.readData(),{known:previous!==null,value:previous});
      tick(1);
      const event=spi.takeCompletion();
      eq(event,{id:++serial,at:end,received:rx,peerReceived:tx});
      ref.observeCompletedByte(event.received);
      eq(ref.readStatus(),128);
      eq(ref.readData(),{known:true,value:rx});
      eq(ref.readStatus(),0);
      eq(ref.readData(),{known:true,value:rx});
      eq(spi.state().receive,rx);
      eq(spi.state().completion,null);
      previous=rx;frames++;
    }
    spi.select(false);
    // Explicit host idle restart: preserve clock/sequence in generic fixture;
    // reconstruct declarative family reference with known divider selection.
    spi.reset();ref=createSpiNominalReference(selector);
    eq(spi.state(),{now:clock,config:null,selected:false,busy:false,sck:null,receive:null,completion:null});
    eq(ref.resetState().control.knownValue,4|selector);
    eq(ref.readStatus(),0);
    eq(ref.readData(),{known:false,value:null});
    idleResets++;
  }
  cases++;
}
console.log(JSON.stringify({cases,frames,idleResets,checks}));
