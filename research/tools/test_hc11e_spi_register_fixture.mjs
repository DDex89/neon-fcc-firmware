import assert from 'node:assert/strict';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
let cases=0,frames=0,idleRestarts=0,checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const cpol of [0,1])for(const cpha of [0,1])for(const [selector,divisor] of [2,4,16,32].entries())for(const service of ['read','write']){
  const m=createSpiRegisterFixture(); let time=0;
  const tick=dt=>{time+=dt;m.afterCycles(null,time,dt);eq(m.state().transport.now,time);};
  eq(m.readControl(),{knownMask:252,value:4});eq(m.readStatus(),0);eq(m.readData(),{known:false,value:null});
  const control=0x50|(cpol<<3)|(cpha<<2)|selector;
  m.writeControl(control);eq(m.readControl(),{knownMask:255,value:control});m.select(true);
  m.writeData(0x35,0xca);tick(8*divisor-1);
  eq(m.readStatus(),0);eq(m.state().transport.busy,true);eq(m.readData(),{known:false,value:null});
  tick(1);eq(m.state().pending,{id:1,at:time,received:0xca,peerReceived:0x35});eq(m.readStatus(),128);frames++;
  if(service==='read'){
    eq(m.readData(),{known:true,value:0xca});eq(m.readStatus(),0);
    m.writeData(0xa5,0x5a);
  }else{
    m.writeData(0xa5,0x5a);eq(m.readStatus(),0);eq(m.readData(),{known:true,value:0xca});
  }
  eq(m.state().pending,null);eq(m.state().transport.busy,true);tick(8*divisor);
  eq(m.state().pending,{id:2,at:time,received:0x5a,peerReceived:0xa5});eq(m.readStatus(),128);
  eq(m.readData(),{known:true,value:0x5a});eq(m.readStatus(),0);eq(m.readData(),{known:true,value:0x5a});frames++;
  m.select(false);eq(m.idleRestart(),{knownMask:255,value:4|selector});idleRestarts++;
  eq(m.readControl(),{knownMask:255,value:4|selector});eq(m.readStatus(),0);eq(m.readData(),{known:false,value:null});
  eq(m.state().transport.now,time);eq(m.state().transport.busy,false);
  cases++;
}
console.log(JSON.stringify({cases,frames,idleRestarts,checks}));
