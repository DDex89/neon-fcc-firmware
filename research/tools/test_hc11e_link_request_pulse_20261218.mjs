import assert from 'node:assert/strict';
import {createUnifiedEpoch} from './hc11e_fcc_unified_dynamic_20261213.mjs';
let checks=0,cases=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
const cfg={configSeed:11,eHz:2000000,phaseOffset:0,eeprom:new Uint8Array(512),readyScripts:[[0]],priorBaud:4,priorDivider:0,baudPolicy:'summary',sample:85,replies:{driver:[],link:[]}};
const make=(policy='latch-only')=>{
 const d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:policy}),m=new Uint8Array(65536);let now=0;d.init(m);
 const tick=(n=8)=>{d.afterCycles(m,now+n,n,{kind:'bus'});now+=n;};
 const write=(p,v)=>{eq(d.write(p,v,m),true);tick();};
 write(0x403,0x0f);write(0x400,0x0b);write(0x402,0x83);
 return {d,m,tick,write,now:()=>now};
};
const deny=(q,fn,re=/Link strobe order|Link request pulse pending/)=>{
 const before=q.d.snapshot(),old=Buffer.from(q.m);
 assert.throws(fn,re);checks++;eq(q.d.snapshot(),before);eq(Buffer.from(q.m),old);
};
const start=q=>q.write(0x403,0x0e);
const arm=q=>q.write(0x400,0x0b);
const rise=q=>q.write(0x402,0x8b);
const fall=q=>q.write(0x402,0x83);
cases++;assert.throws(()=>createUnifiedEpoch({...cfg,linkRequestPulsePolicy:'invalid'}),/invalid Link request/);checks++;
cases++;{const q=make('reject');start(q);arm(q);deny(q,()=>q.d.write(0x402,0x8b,q.m));eq('linkRequestPulse'in q.d.snapshot(),false);}
cases++;{
 const q=make();const first=q.now();const before=q.d.snapshot();start(q);arm(q);
 const armed=q.d.snapshot();eq(armed.linkRequestPulse.stage,'armed');
 deny(q,()=>q.d.beginRecord());deny(q,()=>q.d.restart());
 rise(q);let s=q.d.snapshot();eq(s.linkRequestPulse.stage,'high');eq(q.m[0x402],0x8b);
 deny(q,()=>q.d.write(0x400,0x0b,q.m));deny(q,()=>q.d.write(0x402,0x89,q.m));
 fall(q);s=q.d.snapshot();eq(s.linkRequestPulse,{stage:'idle',requestAt:null,readyLatchAt:null,riseAt:null,pulses:[{requestAt:first,readyLatchAt:first+8,riseAt:first+16,fallAt:first+24}]});
 eq(s.router.used,before.router.used);eq(s.router.history,before.router.history);eq(s.router.selected,null);eq(s.router.owner,null);eq(s.router.peripheral.spi.transport.receive,null);eq(s.router.peripheral.spi.pending,null);eq(s.active,false);eq(s.phase,'idle');eq(s.record,-1);eq(s.events,[]);eq(s.discards,[]);eq(q.m[0x402],0x83);
 q.write(0x403,0x0f);start(q);arm(q);deny(q,()=>q.d.write(0x402,0x8b,q.m));q.d.beginRecord();eq(q.d.snapshot().active,true);
}
for(const setup of [
 q=>{},q=>start(q),q=>arm(q),q=>{start(q);q.write(0x400,0x0a);},q=>{start(q);arm(q);q.write(0x400,0x0b);},
 q=>{q.write(0x403,0x0b);q.write(0x403,0x0a);arm(q);},
 q=>{q.d.beginRecord();start(q);arm(q);}
]){
 cases++;const q=make();setup(q);deny(q,()=>q.d.write(0x402,0x8b,q.m));
}
cases++;{const q=make();start(q);arm(q);deny(q,()=>q.d.write(0x402,0x89,q.m));eq(q.d.write(0x402,0x8b,q.m),true);deny(q,()=>q.d.write(0x402,0x83,q.m));q.tick();fall(q);}
cases++;{const q=make();eq(q.d.write(0x403,0x0e,q.m),true);eq(q.d.write(0x400,0x0b,q.m),true);q.tick();deny(q,()=>q.d.write(0x402,0x8b,q.m));}
// Actual framed Link path remains unchanged under both policies.
let framedReference=null;
for(const policy of ['reject','latch-only']){
 cases++;const d=createUnifiedEpoch({...cfg,linkRequestPulsePolicy:policy,replies:{driver:[],link:[0x5a]}}),m=new Uint8Array(65536);let now=0;
 const tick=n=>{d.afterCycles(m,now+n,n,{kind:'bus'});now+=n;};d.init(m);
 eq(d.write(0x1028,0x54,m),true);d.beginRecord();eq(d.write(0x1008,0,m),true);eq(d.read(0x400,m)&8,0);
 eq(d.write(0x102a,0xa5,m),true);tick(16);eq(d.write(0x402,8,m),true);tick(8);eq(d.write(0x402,0,m),true);
 eq(d.read(0x1029,m),128);eq(d.read(0x102a,m),0x5a);eq(d.write(0x1008,32,m),true);d.endRecord();
 const s=d.snapshot();eq(s.router.used,{driver:0,link:1});eq(s.records.length,1);
 if(policy==='latch-only'){eq(s.linkRequestPulse.pulses,[]);delete s.linkRequestPulse;eq(s,framedReference);}else framedReference=s;
}
cases++;{const q=make();start(q);arm(q);deny(q,()=>q.d.write(0x402,'139',q.m));rise(q);fall(q);}
cases++;{const q=make();q.d.read(0x1029,q.m);start(q);arm(q);deny(q,()=>q.d.write(0x402,0x8b,q.m));}
console.log(JSON.stringify({status:'SCOPED_LINK_REQUEST_PULSE_PASS',cases,checks}));
