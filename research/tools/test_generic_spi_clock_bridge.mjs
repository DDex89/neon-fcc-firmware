import assert from 'node:assert/strict';
import {createSpiController} from './generic_spi_controller.mjs';
import {createSpiClockBridge} from './generic_spi_clock_bridge.mjs';
let cases=0, frames=0, callbacks=0, checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const cpol of [0,1]) for(const cpha of [0,1]) for(const divisor of [2,4,16,32]) for(const origin of [0,73]) {
  let reference;
  for(const partition of [0,1,2]) {
    const spi=createSpiController(); spi.advance(origin);
    const bridge=createSpiClockBridge(spi);
    spi.configure({enabled:true,cpol,cpha,divisor}); spi.select(true);
    let clock=origin;
    const tick=dt=>{clock+=dt; bridge.afterCycles(null,clock,dt); callbacks++; eq(spi.state().now,clock);};
    const history=[];
    for(const [a,b,gap] of [[17,201,5],[203,31,11]]) {
      tick(gap); const start=clock; spi.start(a,b);
      const length=8*divisor+3;
      const parts=partition===0?[length]:partition===1?Array(length).fill(1):[0,1,length-1];
      for(const dt of parts)tick(dt);
      const s=spi.state();
      eq(s.busy,false); eq(s.sck,cpol); eq(s.receive,b);
      const expected={id:frames%2+1,at:start+8*divisor,received:b,peerReceived:a};
      eq(s.completion,expected); eq(spi.takeCompletion(),expected);
      tick(0); eq(spi.state().completion,null);
      history.push(expected); frames++;
    }
    const result={clock,history,state:spi.state()};
    if(reference===undefined)reference=result;else eq(result,reference);
    cases++;
  }
}
console.log(JSON.stringify({cases,frames,callbacks,checks}));
