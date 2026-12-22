import assert from 'node:assert/strict';
import {createNominalSpiAdapter} from './hc11e_spi_nominal_adapter.mjs';
let cases=0, frames=0, idleRestarts=0, checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const cpol of [0,1])for(const cpha of [0,1])for(const selector of [0,1,2,3])for(const origin of [0,73])for(const split of [0,1,2]){
  const m=createNominalSpiAdapter();let now=0, id=0;
  const tick=dt=>{now+=dt;m.afterCycles(null,now,dt);eq(m.state().transport.now,now);};
  tick(origin);
  eq(m.initialDescriptor().control.knownMask,252);
  for(let epoch=0;epoch<2;epoch++){
    eq(m.initialDescriptor().control.knownMask,epoch?255:252);
    eq(m.readStatus(),0);eq(m.readData(),{known:false,value:null});
    const choice=(selector+epoch)%4, d=[2,4,16,32][choice];
    m.configure({enabled:true,cpol,cpha,dividerSelector:choice});m.select(true);
    let previous=null;
    for(const [tx,rx] of [[0x35,0xca],[0xa5,0x5a]]){
      tick(3);m.start(tx,rx);const end=now+8*d, pre=8*d-1;
      for(const dt of split===0?[pre]:split===1?[1,pre-1]:[0,pre])tick(dt);
      eq(m.state().pending,null);eq(m.state().transport.busy,true);
      eq(m.readStatus(),0);eq(m.readData(),{known:previous!==null,value:previous});
      tick(1);
      eq(m.state().pending,{id:++id,at:end,received:rx,peerReceived:tx});
      eq(m.state().transport.completion,null);
      tick(0);eq(m.state().pending.id,id);
      eq(m.readStatus(),128);eq(m.readData(),{known:true,value:rx});
      eq(m.state().pending,null);eq(m.readStatus(),0);
      eq(m.readData(),{known:true,value:rx});eq(m.state().transport.receive,rx);
      previous=rx;frames++;
    }
    m.select(false);
    const desc=m.idleRestart();eq(desc.control.knownMask,255);eq(desc.control.knownValue,4|choice);
    eq(m.state().transport,{now,config:null,selected:false,busy:false,sck:null,receive:null,completion:null});
    eq(m.state().pending,null);eq(m.state().selector,choice);eq(m.readStatus(),0);
    eq(m.readData(),{known:false,value:null});idleRestarts++;
  }
  cases++;
}
console.log(JSON.stringify({cases,frames,idleRestarts,checks}));
