import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
import {timer} from './replay_fcc_binary.mjs';
import {injectorDevice} from './verify_fcc_injector_binary.mjs';
export function continuous(profile,fixture,machine,timer,injectorDevice,opt){
 const {rpm,start,cycles=8,mapHigh=0}=opt;
 const w=a=>(a%720+720)%720,hi=(ws,a)=>+ws.some(q=>w(a)>=q.start&&w(a)<q.end);
 let ck=hi(profile.ckpHighWindows,start-1e-6)^1,cam=hi(profile.cmpHighWindows,start-1e-6)^1;
 const tm=timer(),dev=injectorDevice(),cpu=machine(fixture,{write(p,v,m){return tm.write(p,v,m)||dev.write(p,v,m);}}),m=cpu.m;
 const ww=(p,v)=>{m[p]=v>>8&255;m[p+1]=v&255;};
 m[0x1000]=cam*128+ck*4;m[0x1021]=0x1a;m[0x1022]=0xbe;m[0x1024]=0x11;m[0x1026]=0x40|(cam?0:16);
 m[0x1020]=0x2a;m[0x74]=128;m[0x65]=0x80;m[0xc8]=0x3a;m[0x18f]=10;m[0x190]=20;m[0x90]=100;m[0x464]=mapHigh;m[0x400]=0x10;m[0x95]=50;
 const events=[...profile.ckpHighWindows.flatMap((q,i)=>[{a:q.start,l:1,k:1,i},{a:q.end,l:0,k:1,i}]),...profile.cmpHighWindows.flatMap(q=>[{a:q.start,l:1,k:0},{a:q.end,l:0,k:0}])].sort((a,b)=>w(a.a-start)-w(b.a-start));
 let samples=0,nextSample=5000,rows=[],commands=[],ocIrqs=0,unsupported=null,phaseCounts=[0,0,0,0],last=null;
 const irq={tic1:0,tic3:0,pai:0,tof:0};
 const reflect=()=>{m[0x1000]=(m[0x1000]&~0x28)|(tm.pins[3]?0x20:0)|(tm.pins[5]?8:0);};
 function advanceTimer(tick){
  tm.advance(m,tick,()=>{if(m[0x1024]&128){cpu.irq(0xffde);irq.tof++;}},chs=>{
   reflect();
   for(const ch of chs.sort((a,b)=>a-b)){const bit=ch===3?0x20:8;if(m[0x1022]&m[0x1023]&bit){cpu.irq(ch===3?0xffe4:0xffe0);ocIrqs++;}}
  });
 }
 try{
  for(let cycle=0;cycle<cycles;cycle++)for(const e of events){
   const tick=Math.floor((cycle*720+w(e.a-start))*1e6/(6*rpm*2));last={cycle,tick,angle:e.a,kind:e.k,level:e.l};
   while(nextSample<=tick){advanceTimer(nextSample);const t=nextSample&65535;cpu.runSlice(0xfaf4,0x100,{a:t>>8,b:t&255},true);samples++;nextSample+=5000;}
   advanceTimer(tick);
   if(!e.k){cam=e.l^1;m[0x1000]=(m[0x1000]&127)|(cam<<7);if((m[0x1026]&64)&&cam===+(!!(m[0x1026]&16))){m[0x1025]|=16;if(m[0x1024]&16){cpu.irq(0xffda);irq.pai++;}}continue;}
   ck=e.l^1;m[0x1000]=(m[0x1000]&~4)|(ck<<2);
   if(!ck){ww(0x1014,tick);m[0x1023]|=1;if(m[0x1022]&1){cpu.irq(0xffea);irq.tic3++;if(m[0x1022]&m[0x1023]&1)throw Error("unserviced IC3F");}continue;}
   ww(0x1010,tick);m[0x1023]|=4;if(!(m[0x1022]&4))continue;
   const before=m[0x75],n=dev.commands.length,r=cpu.irq(0xffee,{full:true});irq.tic1++;reflect();
   if(r.phase!==null)phaseCounts[r.phase]++;
   for(const c of dev.commands.slice(n))commands.push({cycle,tick,phase:r.phase,...c});
   rows.push({cycle,tick,angle:e.a,expected:e.i%4,phase:r.phase,flags:m[0x75],before,steps:r.steps});
  }
 }catch(e){unsupported=String(e);}
 const steady=rows.filter(r=>r.cycle>=cycles-2),disp=steady.filter(r=>r.phase!==null),wrong=disp.filter(r=>r.phase!==r.expected).length,drops=steady.filter(r=>(r.before&0x60)&&!(r.flags&0x60)).length;
 return {opt,unsupported,last,samples,irq,ocIrqs,phaseCounts,steadyDispatches:disp.length,wrong,drops,commands,edges:tm.edges,rows};
}
export function matrix(profile,base,machine,timer,injectorDevice,bytes){
 if(bytes.length!==60928)throw Error("Incorrect image size");
 for(const ch of base.chunks)for(let i=0;i<ch.bytes.length;i++)if(bytes[ch.start-0x1200+i]!==ch.bytes[i])throw Error("Fixture mismatch");
 const fixture={...base,chunks:[{start:0x1200,bytes}]};
 const results=[];for(const rpm of [150,300,850,1500,3000,6000,8000])for(const start of [0,119,500])for(const mapHigh of [0,1])results.push(continuous(profile,fixture,machine,timer,injectorDevice,{rpm,start,mapHigh}));
 return {total:results.length,completed:results.filter(r=>!r.unsupported).length,sequencePass:results.filter(r=>!r.unsupported&&r.steadyDispatches===32&&!r.wrong&&!r.drops).length,errors:[...new Set(results.filter(r=>r.unsupported).map(r=>r.unsupported))],summary:results.map(r=>({opt:r.opt,unsupported:r.unsupported,last:r.last,phaseCounts:r.phaseCounts,steadyDispatches:r.steadyDispatches,wrong:r.wrong,drops:r.drops,commands:r.commands.length,edges:r.edges.length})),examples:{cranking:results.find(r=>r.opt.rpm===150&&r.opt.start===0&&!r.opt.mapHigh),idle:results.find(r=>r.opt.rpm===850&&r.opt.start===0&&!r.opt.mapHigh)}};
}
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
if(!process.argv[2])throw Error('Usage: node tools/probe_fcc_continuous.mjs <pinned Enhanced-255 binary>');
const image=fs.readFileSync(process.argv[2]);
const blob=crypto.createHash('sha1').update('blob '+image.length+'\0').update(image).digest('hex');
if(blob!=='992d67d6f33a66fef6a0727c5088f18ee46cb94a')throw Error('Unexpected Git blob identity');
const out=matrix(read('../profiles/NEON_420A_CANDIDATE_01.json'),read('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json'),machine,timer,injectorDevice,image);
console.log(JSON.stringify({blob,...out},null,2));
if(out.sequencePass!==out.total)process.exitCode=2;
