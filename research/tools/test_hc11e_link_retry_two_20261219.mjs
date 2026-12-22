import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const cfg={configSeed:11,eHz:2000000,phaseOffset:0,eeprom:Uint8Array.from({length:512},(_,i)=>i&255),readyScripts:[[0]],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,replies:{driver:[0x5a,0x22],link:[0x99]},spiReadPolicy:'retained'};
function make(policy='latch-two-timeout',driver=true,spiReadPolicy='retained'){
 const d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:policy,spiReadPolicy}),m=new Uint8Array(65536);let now=0;d.init(m);
 const tick=(n=8)=>{d.afterCycles(m,now+n,n,{kind:'bus'});now+=n;};
 const w=(p,v,n=8)=>{eq(d.write(p,v,m),true);if(n)tick(n);};
 const r=(p,n=8)=>{const v=d.read(p,m)??m[p];if(n)tick(n);return v;};
 w(0x403,0x0f);w(0x400,0x0b);w(0x402,0x83);
 if(driver){w(0x1028,0x54);w(0x403,0x0b);w(0x102a,0xeb,16);w(0x403,0x0f);eq(r(0x1029),128);eq(r(0x102a),0x5a);}
 return {d,m,tick,w,r,now:()=>now};
}
const start=q=>q.w(0x403,0x0e);
const arm=q=>q.w(0x400,0x0b);
const rise=q=>q.w(0x402,0x8b);
const fall=q=>q.w(0x402,0x83);
const first=q=>{start(q);arm(q);rise(q);fall(q);};
const polling=(q,n=10)=>{eq(q.r(0x400)&8,8);arm(q);for(let i=0;i<n;i++)eq(q.r(0x400)&8,8);};
const status=q=>eq(q.r(0x1029),0);
const data=q=>eq(q.r(0x102a),0x5a);
const release=q=>q.w(0x403,0x0f);
const rewrite=q=>q.w(0x1028,0x54);
const recover=q=>{polling(q);status(q);data(q);release(q);rewrite(q);};
function denied(q,fn,re=/Link strobe order|Link request pulse pending/){
 const s=q.d.snapshot(),m=Buffer.from(q.m);assert.throws(fn,re);checks++;eq(q.d.snapshot(),s);eq(Buffer.from(q.m),m);
}
const attempt=q=>{if(q.m[0x403]&1)start(q);arm(q);denied(q,()=>q.d.write(0x402,0x8b,q.m));};
cases++;{
 const q=make();first(q);recover(q);const s=q.d.snapshot();
 eq(s.linkRetryRecovery.stage,'eligible');eq(s.linkRetryRecovery.polls.length,10);
 eq(s.linkRetryRecovery.dataAt,s.linkRetryRecovery.statusAt+8);eq(s.statusAt,null);
 const old=q.d.snapshot();start(q);arm(q);rise(q);
 denied(q,()=>q.d.write(0x400,0x0b,q.m));denied(q,()=>q.d.write(0x402,0x89,q.m));
 fall(q);const end=q.d.snapshot();eq(end.linkRequestPulse.pulses.length,2);eq(end.linkRetryRecovery.stage,'consumed');
 eq(end.router.used,old.router.used);eq(end.router.history,old.router.history);eq(end.router.owner,null);eq(end.router.selected,null);
 eq(end.records,[]);eq(end.events,[]);eq(end.discards,[]);eq(end.bytes,old.bytes);
 release(q);attempt(q);
}
for(const [name,setup] of [
 ['no recovery',q=>release(q)],
 ['no arm',q=>{for(let i=0;i<10;i++)q.r(0x400);status(q);data(q);release(q);rewrite(q);}],
 ['nine polls',q=>{polling(q,9);status(q);data(q);release(q);rewrite(q);}],
 ['eleven polls',q=>{polling(q,11);status(q);data(q);release(q);rewrite(q);}],
 ['same E polls',q=>{arm(q);for(let i=0;i<10;i++)q.r(0x400,0);q.tick();status(q);data(q);release(q);rewrite(q);}],
 ['wrong READY',q=>{arm(q);q.m[0x400]&=~8;q.r(0x400);q.m[0x400]|=8;for(let i=0;i<10;i++)q.r(0x400);status(q);data(q);release(q);rewrite(q);}],
 ['status missing',q=>{polling(q);data(q);release(q);rewrite(q);}],
 ['data missing',q=>{polling(q);status(q);release(q);rewrite(q);}],
 ['release missing',q=>{polling(q);status(q);data(q);rewrite(q);release(q);}],
 ['wrong SPCR',q=>{polling(q);status(q);data(q);release(q);q.w(0x1028,0x55);}],
 ['SPCR missing',q=>{polling(q);status(q);data(q);release(q);}],
 ['extra status',q=>{recover(q);status(q);rewrite(q);}],
 ['new selection',q=>{recover(q);q.w(0x403,0x0b);q.w(0x403,0x0f);}],
 ['request release before cleanup',q=>{release(q);polling(q);status(q);data(q);rewrite(q);}],
]){
 cases++;const q=make();first(q);setup(q);attempt(q);
 assert.notEqual(q.d.snapshot().linkRetryRecovery.stage,'eligible',name);checks++;
}
cases++;{const q=make('latch-two-timeout',false);first(q);release(q);attempt(q);eq(q.d.snapshot().linkRetryRecovery.stage,'invalid');}
cases++;{const q=make('latch-two-timeout',true,'owned');first(q);polling(q);status(q);denied(q,()=>q.d.read(0x102a,q.m),/discard boundary/);release(q);rewrite(q);attempt(q);}
cases++;{const q=make('latch-only');first(q);recover(q);attempt(q);eq('linkRetryRecovery'in q.d.snapshot(),false);}
cases++;{const q=make('reject');start(q);arm(q);denied(q,()=>q.d.write(0x402,0x8b,q.m));eq('linkRetryRecovery'in q.d.snapshot(),false);}
cases++;{const q=make();first(q);recover(q);q.d.beginRecord();attempt(q);eq(q.d.snapshot().linkRetryRecovery.stage,'invalid');}
cases++;{const q=make();first(q);recover(q);start(q);q.w(0x403,0x0a);q.w(0x403,0x0f);attempt(q);eq(q.d.snapshot().linkRetryRecovery.stage,'invalid');}
cases++;{const q=make();first(q);recover(q);q.w(0x402,0x81);attempt(q);eq(q.d.snapshot().linkRetryRecovery.stage,'invalid');}
cases++;{const q=make();first(q);recover(q);start(q);arm(q);denied(q,()=>q.d.restart());rise(q);fall(q);const child=q.d.restart(),d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:'latch-two-timeout'},child);d.init(new Uint8Array(65536));eq(d.snapshot().linkRetryRecovery,null);eq(d.snapshot().linkRequestPulse.pulses,[]);}
// Framed Link exchange remains identical to strict mode absent notification.
let ref=null;
for(const policy of ['reject','latch-two-timeout']){
 cases++;const d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:policy}),m=new Uint8Array(65536);d.init(m);let t=0;
 const tick=n=>{d.afterCycles(m,t+n,n,{kind:'bus'});t+=n;};
 eq(d.write(0x1028,0x54,m),true);d.beginRecord();eq(d.write(0x1008,0,m),true);eq(d.read(0x400,m)&8,0);eq(d.write(0x102a,0xa5,m),true);tick(16);
 eq(d.write(0x402,8,m),true);tick(8);eq(d.write(0x402,0,m),true);eq(d.read(0x1029,m),128);eq(d.read(0x102a,m),0x99);eq(d.write(0x1008,32,m),true);d.endRecord();
 const s=d.snapshot();if(ref===null)ref=s;else{eq(s.linkRetryRecovery,null);delete s.linkRetryRecovery;delete s.linkRequestPulse;eq(s,ref);}
}
console.log(JSON.stringify({status:'SCOPED_TWO_NOTIFICATION_PASS',cases,checks}));
