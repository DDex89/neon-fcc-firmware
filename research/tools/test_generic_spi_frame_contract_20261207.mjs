// Standalone ideal SPI frame composition; no hardware or ECU access.
import assert from 'node:assert/strict';
function model(cpol,cpha,d) {
  let now=0, frame=null, completed=[];
  return {
    start(a,b) { if(frame) throw Error('frame active'); frame={a,b,edge:0,next:now+d/2}; },
    advance(dt) {
      const end=now+dt;
      while(frame && frame.next<=end) {
        const f=frame;
        if(f.edge%2===cpha) {
          const x=f.a>>>7,y=f.b>>>7;
          f.a=((f.a<<1)|y)&255; f.b=((f.b<<1)|x)&255;
        }
        f.edge++; f.next+=d/2;
        if(f.edge===16) { completed.push([f.a,f.b,f.next-d/2]); frame=null; }
      }
      now=end;
    },
    state() {return {now,busy:frame!==null,sck:frame && frame.edge%2 ? 1-cpol:cpol,completed:completed.map(x=>[...x])};}
  };
}
let cases=0,frames=0,checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(const cpol of [0,1]) for(const cpha of [0,1]) for(const d of [2,4,16,32]) for(const partition of [0,1,2]) {
  const m=model(cpol,cpha,d), expected=[];
  let time=0;
  for(const [a,b,gap] of [[0x00,0xff,0],[0xa5,0x5a,3],[0x81,0x7e,7]]) {
    m.advance(gap);time+=gap;
    eq(m.state(),{now:time,busy:false,sck:cpol,completed:expected});
    m.start(a,b);
    eq(m.state(),{now:time,busy:true,sck:cpol,completed:expected});
    const pre=8*d-1;
    const parts=partition===0?[pre]:partition===1?Array(pre).fill(1):[0,Math.floor(pre/2),pre-Math.floor(pre/2)];
    for(const p of parts)m.advance(p);
    eq(m.state(),{now:time+pre,busy:true,sck:1-cpol,completed:expected});
    m.advance(1);time+=8*d;expected.push([b,a,time]);
    eq(m.state(),{now:time,busy:false,sck:cpol,completed:expected});
    m.advance(0);eq(m.state(),{now:time,busy:false,sck:cpol,completed:expected});
    frames++;
  }
  cases++;
}
console.log(JSON.stringify({cases,frames,checks}));
