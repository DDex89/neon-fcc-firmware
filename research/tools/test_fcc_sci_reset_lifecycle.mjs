import {sciComposed} from './fcc_sci_composed_model.mjs';
export function verifySciResetLifecycle(){
 const B=0x102b,C=0x102d,S=0x102e,D=0x102f;
 let checks=0,cases=0;
 const ck=(v,s)=>{checks++;if(!v)throw Error(s)};
 for(let p=0;p<4;p++)for(let r=0;r<8;r++){
  const baud=p*16+r,f=sciComposed({baud}).state().frame;
  for(const t of [0,f-1,f,f+1,2*f-1,2*f,2*f+1,3*f-1,3*f,3*f+1])for(const err of [0,2,4,6])for(const snapshot of [false,true]){
   const d=sciComposed({baud});d.write(C,12);d.read(S);d.write(D,85);
   d.receiveAt(0,51,err);d.receiveAt(f,52);d.advance(t);
   const expectedFlags=t<f?0:(32|err|(t>=2*f?8:0)|(t>=3*f?16:0));
   const expectedDone=t<f?0:t<2*f?1:2,expectedQueued=2-expectedDone;
   ck(d.state().rx.flags===expectedFlags,'pre-reset RX flags');
   ck(d.completed.length===expectedDone&&d.state().rx.queued===expectedQueued,'pre-reset event count');
   if(snapshot)d.read(S);
   d.reset();const a=d.state();
   ck(a.now===t&&a.rx.now===t&&a.tx.now===t,'reset preserves time');
   ck(d.read(B)===(baud&7)&&d.read(C)===0&&d.read(S)===192,'reset registers');
   ck(a.rx.flags===0&&a.rx.armed===0&&a.rx.queued===0&&a.rx.idleAt===null&&!a.rx.enabled,'reset RX state');
   ck(a.tx.active===null&&a.tx.holding===null&&!a.tx.armed&&!a.tx.enabled,'reset TX state');
   ck(d.resets.length===1&&d.resets[0].at===t&&d.resets[0].queuedRx===expectedQueued&&d.resets[0].flags===expectedFlags,'reset log');
   ck(d.discarded.length===2-expectedDone&&d.completed.length===expectedDone,'reset accounting');
   d.advance(t+4*f);ck(d.read(S)===192&&d.completed.length===expectedDone,'no stale events');
   d.reset();ck(d.resets.length===2&&d.discarded.length===2-expectedDone&&d.read(S)===192,'repeated reset');
   const start=d.state().now,g=d.state().frame;d.write(C,12);d.read(S);d.write(D,90);
   d.receiveAt(start,60);d.advance(start+g);
   ck(d.read(S)===160&&d.read(D)===60&&d.read(S)===128,'new RX independent of old epoch');
   d.advance(start+2*g);
   ck(d.read(S)===208&&d.completed.length===expectedDone+2&&d.completed.at(-1).value===90,'new TX and IDLE');
   d.read(D);ck(d.read(S)===192,'new epoch clear');cases++;
  }
 }
 return {checks,cases,baudConfigurations:32};
}
console.log(JSON.stringify(verifySciResetLifecycle(),null,2));
