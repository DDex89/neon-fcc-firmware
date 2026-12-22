// Isolated offline interface contract; no CPU image, device registers or external I/O.
import assert from 'node:assert/strict';
import {createSpiController} from './generic_spi_controller.mjs';
import {createSpiClockBridge} from './generic_spi_clock_bridge.mjs';
let cases=0,checks=0,rejected=0,frames=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const origin of [0,73])for(const cpol of [0,1])for(const cpha of [0,1])for(const divisor of [2,4,16,32]){
  const spi=createSpiController(),bridge=createSpiClockBridge(spi);
  spi.advance(origin);
  spi.configure({enabled:true,cpol,cpha,divisor});
  spi.select(true);
  spi.start(0x35,0xca);
  const duration=8*divisor;
  const mid=origin+divisor;
  bridge.afterCycles(null,mid,divisor);
  eq(spi.state().now,mid);
  eq(spi.state().busy,true);
  const prior=spi.state();
  const invalid=[[mid+1,0],[mid-1,0],[mid, -1],[mid+0.5,0.5],[NaN,0],[mid,NaN]];
  for(const [end,cost] of invalid){
    assert.throws(()=>bridge.afterCycles(null,end,cost),/SPI clock discontinuity/);
    checks++;rejected++;
    eq(spi.state(),prior);
  }
  bridge.afterCycles(null,mid,0);
  eq(spi.state(),prior);
  bridge.afterCycles(null,origin+duration,duration-divisor);
  eq(spi.state().now,origin+duration);
  eq(spi.state().busy,false);
  eq(spi.takeCompletion(),{id:1,at:origin+duration,received:0xca,peerReceived:0x35});
  eq(spi.takeCompletion(),null);
  spi.select(false);
  eq(spi.state().selected,false);
  cases++;frames++;
}
console.log(JSON.stringify({cases,rejected,frames,checks}));
