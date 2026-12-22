import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {machine} from './verify_fcc_binary_isr.mjs';
export function timer(){
 let now=0,edges=[],pins={3:0,5:0},armed=new Set();
 const reg={3:0x101a,5:0x101e},bits={3:0x20,5:0x08};
 const rw=(m,p)=>(m[p]<<8)|m[p+1];
 function output(m,ch,source,t){
  const shift=ch===3?4:0,action=(m[0x1020]>>shift)&3;
  const next=action===0?pins[ch]:action===1?pins[ch]^1:action&1;
  if(next!==pins[ch]){pins[ch]=next;edges.push({tick:t,ch,level:next,source});}
 }
 return {edges,pins,armed,get now(){return now;},write(p,v,m){
   if(p===0x100b){for(const ch of [3,5])if(v&bits[ch])output(m,ch,"force",now);return true;}
   if(p===0x1023||p===0x1025){m[p]&=~v;return true;}
   if(p===0x101b||p===0x101f)armed.add(p===0x101b?3:5);
   return false;
 },advance(m,target,onWrap,onCompare){
   if(!Number.isSafeInteger(target)||target<now)throw Error("timer monotonicity");
   while(now<target){
    let wrap=(Math.floor(now/65536)+1)*65536;
    let next=Math.min(target,wrap);
    for(const ch of armed){let d=(rw(m,reg[ch])-(now&65535))&65535;if(!d)d=65536;next=Math.min(next,now+d);}
    now=next;m[0x100e]=now>>8&255;m[0x100f]=now&255;
    if(now===wrap){m[0x1025]|=128;onWrap?.();}
    const matches=[...armed].filter(ch=>(now&65535)===rw(m,reg[ch]));
    for(const ch of matches){m[0x1023]|=bits[ch];output(m,ch,"compare",now);}
    if(onCompare&&matches.length)onCompare(matches);
   }
 }};
}
export function replay(profile,fixture,machine,timer,opt){
 const {rpm,start,ki,ci,shift,gate,policy,cycles=6}=opt;
 const w=a=>(a%720+720)%720,hi=(ws,a)=>+ws.some(q=>w(a)>=q.start&&w(a)<q.end);
 let ck=hi(profile.ckpHighWindows,start-1e-6)^ki,cam=hi(profile.cmpHighWindows,start-shift-1e-6)^ci;
 const tm=timer(),cpu=machine(fixture,tm),m=cpu.m;
 const ww=(p,v)=>{m[p]=v>>8&255;m[p+1]=v&255;};
 m[0x1000]=cam*128+ck*4;m[0x1021]=0x1a;m[0x1022]=0xbe;m[0x1024]=0x11;m[0x1026]=0x40|(cam?0:16);
 m[0x74]=gate?128:0;
 const ev=[...profile.ckpHighWindows.flatMap((q,i)=>[{a:q.start,l:1,k:1,i},{a:q.end,l:0,k:1,i}]),...profile.cmpHighWindows.flatMap(q=>[{a:w(q.start+shift),l:1,k:0},{a:w(q.end+shift),l:0,k:0}])].sort((a,b)=>w(a.a-start)-w(b.a-start));
 let rows=[],anchors=[],irq={tic1:0,tic3:0,pai:0,tof:0},unsupported=null,lastP0=null;
 try{
 for(let cycle=0;cycle<cycles;cycle++)for(const e of ev){
   const tick=Math.floor((cycle*720+w(e.a-start))*1e6/(6*rpm*2));
   tm.advance(m,tick,()=>{if(m[0x1024]&128){cpu.irq(0xffde);irq.tof++;}});
   if(!e.k){cam=e.l^ci;m[0x1000]=(m[0x1000]&127)|(cam<<7);
    if((m[0x1026]&64)&&cam===+(!!(m[0x1026]&16))){m[0x1025]|=16;if(m[0x1024]&16){cpu.irq(0xffda);irq.pai++;if(cam)anchors.push({cycle,angle:e.a,counter:m[0x449]});}}
    continue;
   }
   ck=e.l^ki;m[0x1000]=(m[0x1000]&~4)|(ck<<2);
   if(!ck){ww(0x1014,tick);m[0x1023]|=1;if(m[0x1022]&1){cpu.irq(0xffea);irq.tic3++;if((m[0x1022]&m[0x1023]&1))throw Error("IC3F remains pending; arbitration/latency not implemented");}continue;}
   ww(0x1010,tick);m[0x1023]|=4;
   if(!(m[0x1022]&4))continue;
   if(policy==="assert")m[0x71]|=2;else if(policy==="clear")m[0x71]&=~2;
   const before=m[0x75],r=cpu.irq(0xffee,{prefix:true});irq.tic1++;
   if(r.kind==="prefix"&&r.phase===0){
      // Ideal elapsed-group proxy, since the actual overflow helper and rest of phase 0 are not executed.
      if(lastP0!==null)m[0x5d]=Math.min(255,Math.floor((tick-lastP0)/65536));
      ww(0x5e,(cpu.rw(0xfb)-cpu.rw(0x61))&65535);ww(0x61,cpu.rw(0xfb));lastP0=tick;
   }
   rows.push({cycle,angle:e.a,reference:e.l===0,expected:e.i%4,phase:r.kind==="prefix"?r.phase:null,flags:m[0x75],before,counter:m[0x449]});
 }
 }catch(e){unsupported=String(e);}
 const steady=rows.filter(r=>r.cycle>=cycles-2),out=steady.filter(r=>r.phase!==null),wrong=out.filter(r=>r.phase!==r.expected||!r.reference).length,drops=steady.filter(r=>(r.before&0x60)&&!(r.flags&0x60)).length;
 return {opt,irq,unsupported,steady:out.length,wrong,drops,pass:!unsupported&&out.length===32&&!wrong&&!drops,anchors,rows};
}
function test(profile,fixture,machine,timer,replay){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};
 const tm=timer(),m=new Uint8Array(65536);
 m[0x1020]=0x30; // OC3 set; OC5 disconnected
 tm.write(0x101b,0,m);m[0x101a]=0xff;m[0x101b]=0xff;
 tm.advance(m,65534);assert(tm.edges.length===0,"early compare");
 tm.advance(m,65535);assert(tm.edges.length===1&&tm.edges[0].level===1&&(m[0x1023]&0x20)&&!(m[0x1023]&0x08),"OC3 set");
 m[0x1020]=0x20;tm.write(0x100b,0x20,m);assert(tm.edges.length===2&&tm.edges[1].ch===3&&tm.edges[1].level===0,"force OC3 clear");
 tm.write(0x1023,0x20,m);assert(!(m[0x1023]&0x20),"W1C OC3");
 m[0x1020]=1;tm.write(0x101f,0,m);m[0x101e]=0;m[0x101f]=1;
 tm.advance(m,65537);assert(tm.edges.at(-1).ch===5&&tm.edges.at(-1).tick===65537&&(m[0x1025]&128)&&(m[0x1023]&0x08)&&!(m[0x1023]&0x20),"OC5 wrap toggle");
 // Independent fixed register-mask expectations, not generated from timer's mapping.
 m[0x1020]=0x11; // both toggle
 const n0=tm.edges.length;tm.write(0x100b,0x08,m);
 assert(tm.edges.length===n0+1&&tm.edges.at(-1).ch===5,"FOC5 literal bit 3");
 const n1=tm.edges.length;tm.write(0x100b,0x20,m);
 assert(tm.edges.length===n1+1&&tm.edges.at(-1).ch===3,"FOC3 literal bit 5");
 const n2=tm.edges.length;tm.write(0x100b,0x10,m);
 assert(tm.edges.length===n2,"FOC4 outside modeled channels");
 tm.write(0x1023,0x08,m);assert(!(m[0x1023]&0x08),"W1C OC5");
 const results=[];
 for(const rpm of [150,300,850,3000,6000,8000])for(const start of [0,119,250,500])for(const ki of [0,1])for(const ci of [0,1])for(const shift of [0,360])for(const gate of [0,1])for(const policy of ["assert","clear"])results.push(replay(profile,fixture,machine,timer,{rpm,start,ki,ci,shift,gate,policy}));
 const matrix={};for(const r of results){const k=[r.opt.ki,r.opt.ci,r.opt.shift,r.opt.gate,r.opt.policy].join(",");const a=matrix[k]??={runs:0,pass:0,blocked:0,wrong:0,drops:0};a.runs++;a.pass+=+r.pass;a.blocked+=+!!r.unsupported;a.wrong+=r.wrong;a.drops+=r.drops;}
 const example=results.find(r=>r.opt.rpm===850&&r.opt.start===0&&r.opt.ki===1&&r.opt.ci===1&&r.opt.shift===0&&r.opt.gate===1&&r.opt.policy==="assert");
 return {total:results.length,pass:results.filter(r=>r.pass).length,blocked:results.filter(r=>r.unsupported).length,errors:[...new Set(results.filter(r=>r.unsupported).map(r=>r.unsupported))],ocAssertions:9,matrix,example,firstFailure:results.find(r=>r.unsupported)??null};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
console.log(JSON.stringify(test(read('../profiles/NEON_420A_CANDIDATE_01.json'),read('../profiles/FCC_BINARY_REPLAY_FIXTURE.json'),machine,timer,replay),null,2));

}
