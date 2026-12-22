// New bounded provider/capture checks, not a replay of full nominal matrices.
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {attachDynamicAdc} from './hc11e_dynamic_adc_fixture_20261213.mjs';
const counts={parity:0,dynamic:0,guards:0};
const eq=(kind,a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));counts[kind]++;};
const same=(...a)=>eq('parity',...a),check=(...a)=>eq('dynamic',...a);
const memory=()=>new Uint8Array(65536);
const dev=b=>irqDevice([],{timerOrder:'clearWins',batteryAdcRaw:b});
const low=b=>[81,b,112,56],high=[[32,70,97,123],[45,89,133,177],[61,79,101,127],[17,39,63,95]];
const adc=m=>Array.from(m.slice(0x1030,0x1035));
const modeList=[...Array.from({length:8},(_,i)=>i),...Array.from({length:8},(_,i)=>16+i)];
let parityCases=0,dynamicCases=0,abortCases=0,guardCases=0;
for(const b of [0,85,255])for(const mux of [0,1,2,3])for(const control of modeList){
 const a=dev(b),z=attachDynamicAdc(dev(b),q=>[...low(b),...high[q.mux]]),m=memory(),n=memory();
 a.init(m);z.init(n);m[0x400]=n[0x400]=mux;let t=0;
 const tick=k=>{t+=k;a.afterCycles(m,t,k,{kind:'bus'});z.afterCycles(n,t,k,{kind:'bus'});same(adc(m),adc(n),'ADC bytes');same(a.stats(),z.stats(),'timer');same(a.conversions,z.conversions,'history');same(a.aborts,z.aborts,'aborts');same(a.early,z.early,'early');};
 a.write(0x1030,control,m);z.write(0x1030,control,n);tick(4);tick(32);
 a.read(0x1031,m);z.read(0x1031,n);tick(1);m[0x400]=n[0x400]=(mux+1)&3;
 a.write(0x1030,control^1,m);z.write(0x1030,control^1,n);tick(4);tick(32);tick(1);tick(95);tick(1);
 same(z.adcSnapshot().captures.length,2,'two captures');parityCases++;
}
for(const mux of [0,1,2,3])for(const control of modeList)for(const cut of [0,1,32,33,65,97,129]){
 let row=Array.from({length:8},(_,i)=>(mux*41+i*29+7)&255),first=[...row],calls=[];
 const d=attachDynamicAdc(dev(85),q=>{calls.push({...q});return row;});const m=memory();d.init(m);m[0x400]=mux;m.fill(0xcc,0x1031,0x1035);let t=0;
 const tick=k=>{t+=k;d.afterCycles(m,t,k,{kind:'bus'});};
 const expected=(c,r)=>c&16?r.slice(c&4,(c&4)+4):Array(4).fill(r[c&7]);
 d.write(0x1030,control,m);check(calls,[{generation:1,control,mux,at:0}],'capture identity');
 row.fill(255);tick(4);tick(cut);
 const done=Math.min(4,Math.max(0,Math.floor((cut-1)/32)));
 check(adc(m),[control|(done===4?128:0),...expected(control,first).map((v,i)=>i<done?v:204)],'partial bytes frozen');
 row=Array.from({length:8},(_,i)=>(250-i*17-mux)&255);const second=[...row];m[0x400]=(mux+1)&3;
 const next=control^1;d.write(0x1030,next,m);check(calls[1],{generation:2,control:next,mux:(mux+1)&3,at:4+cut},'next capture');
 row.fill(0);tick(1);tick(128);check(m[0x1030],next,'not complete one cycle early');tick(1);
 check(adc(m),[next|128,...expected(next,second)],'second row');
 check(d.adcSnapshot().captures.map(c=>c.channels),[first,second],'provenance immutable copy');
 const firstDone=Math.min(4,Math.max(0,Math.floor(cut/32)));
 check(d.aborts.length,firstDone<4?1:0,'abort vs prior completion');
 if(firstDone<4){check(d.aborts[0],{clock:5+cut,control,done:firstDone},'abort exact boundary');abortCases++;}
 check(d.conversions.length,firstDone===4?2:1,'completed count');dynamicCases++;
}
for(const invalid of [null,undefined,[],[0,1,2,3,4,5,6,256],[0,1,2,3,4,5,6,-1],[0,1,2,3,4,5,6,1.5],[0,1,2,3,4,5,6,'7'],Array(8)]){
 const d=attachDynamicAdc(dev(85),()=>invalid),m=memory();d.init(m);const old=adc(m),s=d.adcSnapshot();let rejected=false;
 try{d.write(0x1030,0,m);}catch(e){rejected=/eight raw bytes/.test(e.message);}
 eq('guards',rejected,true,'invalid input rejected');eq('guards',adc(m),old,'unchanged bytes');eq('guards',d.adcSnapshot(),s,'unchanged state');guardCases++;
}
console.log(JSON.stringify({status:'PASS',parityCases,dynamicCases,abortCases,guardCases,counts,total:Object.values(counts).reduce((a,b)=>a+b,0)}));
