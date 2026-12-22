import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const cfg={configSeed:11,eHz:2000000,phaseOffset:0,eeprom:Uint8Array.from({length:512},(_,i)=>i&255),readyScripts:[[0]],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,replies:{driver:[0x5a,0x22],link:[0x99]},spiReadPolicy:'retained'};
function make(policy='bounded-timeout',driver=true,spiReadPolicy='retained',notificationBudget=policy==='bounded-timeout'?8:undefined){
 const d=createUnifiedEpoch({...cfg,notificationBudget,linkRequestPulsePolicy:policy,spiReadPolicy}),m=new Uint8Array(65536);let now=0;d.init(m);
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
function prep(q){arm(q);q.w(0x402,0x87);fall(q);}
function second(q){first(q);recover(q);first(q);}
function clean(q,adc){
 if(adc)prep(q);
 polling(q);status(q);const a=q.d.snapshot();data(q);const b=q.d.snapshot();
 eq(a.statusAt!==null,true);eq(b.statusAt,null);eq(a.router.history,b.router.history);release(q);
}
function third(q){second(q);clean(q,true);first(q);}
for(const budget of [0,2,65,3.5,null,'4',NaN,Infinity,undefined]){
 cases++;assert.throws(()=>createUnifiedEpoch({...cfg,notificationBudget:budget,linkRequestPulsePolicy:'bounded-timeout'}),/budget/);checks++;
}
for(const budget of [3,4,8,64]){
 cases++;const q=make('bounded-timeout',true,'retained',budget);third(q);
 for(let i=3;i<budget;i++){clean(q,i%2===0);first(q);}
 const s=q.d.snapshot();eq(s.timeoutTrace.completed.length,budget-1);eq(s.timeoutTrace.current,null);
 eq(s.linkRequestPulse.pulses.length,budget);eq(s.router.used,{driver:1,link:0});eq(s.bytes,cfg.eeprom);
 release(q);attempt(q);eq(q.d.snapshot().linkRequestPulse.pulses.length,budget);
}
for(const setup of [
 q=>{polling(q,9);status(q);data(q);release(q);},
 q=>{polling(q,11);status(q);data(q);release(q);},
 q=>{polling(q);data(q);release(q);},
 q=>{polling(q);status(q);status(q);data(q);release(q);},
 q=>{polling(q);status(q);release(q);data(q);},
 q=>{arm(q);q.w(0x402,0x87);arm(q);fall(q);release(q);},
 q=>{arm(q);q.w(0x402,0x87,0);fall(q);release(q);},
 q=>{arm(q);q.r(0x400);q.w(0x402,0x87);fall(q);release(q);},
 q=>{prep(q);prep(q);release(q);},
 q=>{arm(q);q.m[0x400]&=~8;q.r(0x400);release(q);},
 q=>{clean(q,false);rewrite(q);},
 q=>{clean(q,false);q.w(0x403,0x0b);release(q);},
 q=>{clean(q,true);q.d.beginRecord();}
]){
 cases++;const q=make();third(q);setup(q);attempt(q);eq(q.d.snapshot().timeoutTrace.current.stage,'invalid');
}
cases++;{const q=make('latch-three-timeout');third(q);release(q);attempt(q);eq(q.d.snapshot().linkRequestPulse.pulses.length,3);}
cases++;{const q=make();second(q);polling(q);status(q);const at=q.d.snapshot().statusAt;data(q);eq(q.d.snapshot().statusAt,at);release(q);attempt(q);}
cases++;{const q=make();third(q);clean(q,false);start(q);arm(q);denied(q,()=>q.d.restart());rise(q);fall(q);const storage=q.d.restart();
 const d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:'bounded-timeout',notificationBudget:4},storage);d.init(new Uint8Array(65536));eq(d.snapshot().timeoutTrace,{limit:4,completed:[],current:null});}
cases++;{const q=make();third(q);clean(q,true);start(q);arm(q);rise(q);denied(q,()=>q.d.write(0x403,15,q.m));fall(q);}
console.log(JSON.stringify({cases,checks,status:'PASS'}));
