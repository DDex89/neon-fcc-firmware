// Directed external-reset epoch composition using actual emulated instructions.
// No stock ROM, physical reset timing, or automatic COP reset delivery.
import {machine} from './verify_fcc_binary_isr.mjs';
import {createDynamicAdcEpoch} from './hc11e_dynamic_adc_epoch_20261213.mjs';
const counts={state:0,clock:0,guard:0,provenance:0},rows=[];
const eq=(k,a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+': '+JSON.stringify(a)+' != '+JSON.stringify(b));counts[k]++;};
const c=(...a)=>eq('state',...a),clk=(...a)=>eq('clock',...a),p=(...a)=>eq('provenance',...a);
const guard=(fn,re,label)=>{let pass=false;try{fn();}catch(e){pass=re.test(e.message);}eq('guard',pass,true,label);};
const makeRow=(id,mux)=>Array.from({length:8},(_,i)=>(19+id*103+mux*29+i*17)&255);
const values=(v,r)=>v&16?r.slice(v&4,(v&4)+4):Array(4).fill(r[v&7]);
function program(mux,control,stab,delay,read){
 const bytes=[];let steps=0,cycles=0;
 const emit=(n,...b)=>{bytes.push(...b);steps++;cycles+=n;};
 const set=(a,v)=>{emit(2,0x86,v);emit(4,0xb7,a>>8,a&255);};
 const cp=(a,b)=>{emit(4,0xb6,a>>8,a&255);emit(4,0xb7,b>>8,b&255);};
 const nops=n=>{for(let i=0;i<n;i++)emit(2,1);};
 set(0x1039,128);set(0x0400,mux);nops(stab/2-4);set(0x1030,control);
 const at=cycles-4;nops(delay);
 if(read)for(let i=0;i<5;i++)cp(0x1030+i,0x0210+i);
 return {bytes,steps,cycles,at};
}
let instructions=0,cycles=0,interrupted=0,completeBeforeReset=0,oldGuards=0,resetCount=0;
for(const eHz of [1000000,2000000,4000000])for(const configSeed of [1,5])for(const mux of [0,1,2,3])for(const control of [0,20])for(const delay of [0,16,32,48,64,65]){
 const stab=eHz/10000,next=control^5,newMux=(mux+1)&3;
 const a=program(mux,control,stab,delay,false),b=program(newMux,next,stab,65,true);
 let calls=[],offset=0,absolute=0;
 const make=id=>createDynamicAdcEpoch({id:'epoch-'+id,configSeed,eHz,phaseOffset:0,provider:q=>{calls.push({id,...q});return makeRow(id,q.mux);}});
 const old=make(0);let epoch=old;
 const cpu=machine({cpuOnly:true,chunks:[{start:0x2000,bytes:a.bytes},{start:0x4000,bytes:b.bytes},{start:0xfffe,bytes:[0x40,0]}]},{
  read:(addr,m)=>epoch.read(addr,m),write:(addr,v,m)=>epoch.write(addr,v,m),
  afterCycles(m,end,cost,ev){
   epoch.afterCycles(m,end,cost,ev);const s=epoch.snapshot();
   clk([s.timer.clock,s.configuration.now,s.cop?.now??null],[end,end,configSeed===1?end:null],'epoch clocks');
   clk(offset+end,absolute+cost,'absolute clock');absolute=offset+end;
  }
 });
 old.init(cpu.m);cpu.m.fill(204,0x1031,0x1035);cpu.m[0x0300]=93;
 cpu.start(0x2000,{cc:16,sp:0x4ff});
 const run=n=>{for(let i=0;i<n;i++){cpu.tick();instructions++;}};
 run(a.steps);const cut=cpu.clock();clk(cut,a.cycles,'old program cycles');
 p(calls,[{id:0,generation:1,control,mux,at:a.at}],'old capture');
 const done=Math.min(4,Math.max(0,Math.floor((2*delay-1)/32)));
 const oldValues=values(control,makeRow(0,mux)),expectedOld=oldValues.map((v,i)=>i<done?v:204);
 c(Array.from(cpu.m.slice(0x1030,0x1035)),[control|(done===4?128:0),...expectedOld],'old result boundary');
 const before=old.snapshot();c(before.adc.history.pending?.done??4,done,'old completion count');
 c(before.adc.history.conversions.length,done===4?1:0,'old completed');
 if(done===4)completeBeforeReset++;else interrupted++;
 old.retire(cpu.m);const retired=old.snapshot();c(retired,{...before,lifecycle:'retired'},'retirement preserves evidence');
 offset=absolute;epoch=make(1);epoch.init(cpu.m);
 c(Array.from(cpu.m.slice(0x1030,0x1035)),[0,0,0,0,0],'fresh synthetic backing bytes');
 c(epoch.snapshot().adc.history.generation,0,'fresh generation');
 c(epoch.snapshot().configuration.adcPowered,false,'fresh power state');
 const seed={a:0,b:0,x:0,y:0,sp:0x4ff,cc:0};cpu.resetCPU('external',seed);resetCount++;
 clk(cpu.clock(),3,'modeled reset cycles');c(cpu.state().pc,0x4000,'reset vector');c(cpu.state().cc,208,'reset CCR');
 const rejectOld=(fn,re)=>{const m=Array.from(cpu.m),s=epoch.snapshot();guard(fn,re,'retired guard');oldGuards++;c(Array.from(cpu.m),m,'retired guard memory');c(epoch.snapshot(),s,'fresh state unchanged');c(old.snapshot(),retired,'retired frozen');};
 rejectOld(()=>old.read(0x1030,cpu.m),/inactive/);
 rejectOld(()=>old.write(0x1030,control,cpu.m),/inactive/);
 rejectOld(()=>old.afterCycles(cpu.m,cut+2,2,{kind:'bus'}),/inactive/);
 rejectOld(()=>old.retire(cpu.m),/inactive/);
 rejectOld(()=>old.init(cpu.m),/fresh ADC epoch/);
 guard(()=>epoch.read(0x1031,cpu.m),/settled E-clock/,'fresh power-off guard');
 guard(()=>epoch.read(0x1030,new Uint8Array(65536)),/foreign/,'foreign memory guard');
 // Run through the power/mux writes and all settling NOPs, before next LDA.
 const prefix=4+stab/2-4;
 run(prefix);clk(cpu.clock(),3+12+stab-8,'new settle prefix');
 guard(()=>epoch.read(0x1031,cpu.m),/settled E-clock|fresh ADCTL/,'fresh no stale ADR');
 run(b.steps-prefix);clk(cpu.clock(),3+b.cycles,'new program cycles');
 p(calls,[{id:0,generation:1,control,mux,at:a.at},{id:1,generation:1,control:next,mux:newMux,at:b.at+3}],'separate epoch capture identities');
 const fresh=epoch.snapshot();
 c(fresh.adc.history.conversions,[{control:next,mux:newMux,start:b.at+8,finish:b.at+136,observed:b.at+137}],'fresh conversion only');
 c(fresh.adc.history.aborts,[],'no carried abort');c(fresh.adc.history.captures.length,1,'no carried capture');
 c(Array.from(cpu.m.slice(0x0210,0x0215)),[next|128,...values(next,makeRow(1,newMux))],'CPU reads new data');
 c(cpu.m[0x0300],93,'unrelated RAM sentinel');c(cpu.state().sp,0x4ff,'SP');c(cpu.state().pc,0x4000+b.bytes.length,'PC');
 c(old.snapshot(),retired,'old history frozen after execution');clk(absolute,cut+3+b.cycles,'absolute elapsed');
 cycles+=absolute;rows.push({eHz,configSeed,mux,control,delay,cut,done,newClock:cpu.clock(),absolute,final:Array.from(cpu.m.slice(0x0210,0x0215)),instructions:a.steps+b.steps});
}
console.log(JSON.stringify({status:'PASS',cases:rows.length,instructions,cycles,interrupted,completeBeforeReset,oldGuards,resetCount,counts,total:Object.values(counts).reduce((a,b)=>a+b,0),rows}));
