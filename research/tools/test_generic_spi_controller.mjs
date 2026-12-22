import assert from 'node:assert/strict';
import {createSpiController} from './generic_spi_controller.mjs';
let cases=0, frames=0, checks=0;
const eq=(a,b)=>{assert.deepStrictEqual(a,b);checks++;};
for(const cpol of [0,1]) for(const cpha of [0,1]) for(const divisor of [2,4,16,32]) for(const split of [0,1,2]) {
  const m=createSpiController(), config={enabled:true,cpol,cpha,divisor};
  let time=0, old=null, id=0;
  const state=(busy,sck,receive,completion,selected=true)=>({now:time,config,selected,busy,sck,receive,completion});
  eq(m.state(),{now:0,config:null,selected:false,busy:false,sck:null,receive:null,completion:null});
  m.configure(config); m.select(true);
  for(const [a,b,gap] of [[0x12,0x34,0],[0xa5,0x5a,3],[0xff,0,7]]) {
    m.advance(gap);time+=gap;
    eq(m.state(),state(false,cpol,old,null));
    m.start(a,b);eq(m.state(),state(true,cpol,old,null));
    const pre=8*divisor-1;
    const parts=split===0?[pre]:split===1?Array(pre).fill(1):[0,Math.floor(pre/2),Math.ceil(pre/2)];
    for(const p of parts)m.advance(p);
    time+=pre;eq(m.state(),state(true,1-cpol,old,null));
    m.advance(1);time++;
    const result={id:++id,at:time,received:b,peerReceived:a};
    old=b;eq(m.state(),state(false,cpol,old,result));
    const observed=m.state(); observed.completion.received=99; observed.config.enabled=false;
    eq(m.state(),state(false,cpol,old,result));
    eq(m.takeCompletion(),result);
    eq(m.takeCompletion(),null);
    eq(m.state(),state(false,cpol,old,null));
    frames++;
  }
  m.select(false);eq(m.state(),state(false,cpol,old,null,false));
  m.reset();eq(m.state(),{now:time,config:null,selected:false,busy:false,sck:null,receive:null,completion:null});
  cases++;
}
console.log(JSON.stringify({cases,frames,checks}));
