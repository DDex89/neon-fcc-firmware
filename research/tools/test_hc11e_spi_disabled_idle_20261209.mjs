import assert from 'node:assert/strict';
import {createSpiRegisterFixture} from './hc11e_spi_register_fixture.mjs';
let checks=0, frames=0, disabledWindows=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const [selector,divisor] of [2,4,16,32].entries()){
  const m=createSpiRegisterFixture(); let time=0;
  const mode=selector<<2, off=0x10|mode|selector, on=off|0x40;
  const tick=dt=>{time+=dt;m.afterCycles(null,time,dt);eq(m.state().transport.now,time);};
  const idle=(value)=>{
    eq(m.state().transport.busy,false);eq(m.state().pending,null);
    eq(m.readStatus(),0);eq(m.readData(),value);
  };
  const offWindow=(value)=>{
    m.writeControl(off);eq(m.readControl(),{knownMask:255,value:off});
    eq(m.state().transport.config.enabled,false);eq(m.state().selector,selector);
    idle(value);tick(8*divisor+3);idle(value);disabledWindows++;
  };
  m.select(true);
  offWindow({known:false,value:null});
  m.writeControl(on);eq(m.readControl(),{knownMask:255,value:on});
  eq(m.state().transport.config.enabled,true);
  const frame=(tx,peer,id)=>{
    m.writeData(tx,peer);tick(8*divisor-1);eq(m.readStatus(),0);
    eq(m.state().transport.busy,true);tick(1);
    eq(m.state().pending,{id,at:time,received:peer,peerReceived:tx});
    eq(m.readStatus(),128);eq(m.readData(),{known:true,value:peer});idle({known:true,value:peer});frames++;
  };
  frame(0x35,0xca,1);
  offWindow({known:true,value:0xca});
  m.writeControl(on);eq(m.state().transport.config.enabled,true);
  frame(0xa5,0x5a,2);m.select(false);
  console.log(JSON.stringify({selector,divisor,mode:selector,cycles:time,finalReceive:m.readData(),status:'PASS'}));
}
console.log(JSON.stringify({cases:4,disabledWindows,frames,checks,status:'PASS'}));
