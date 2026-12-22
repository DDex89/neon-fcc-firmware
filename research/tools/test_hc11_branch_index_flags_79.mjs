import {machine} from './verify_fcc_binary_isr.mjs';
const totals={relative:{encodings:0,cases:0,checks:0},bitBranch:{encodings:0,cases:0,checks:0},index:{encodings:0,cases:0,checks:0},flags:{encodings:0,cases:0,checks:0},jump:{encodings:0,cases:0,checks:0}};
const start=0x8000,base={a:0x5a,b:0xa5,x:0x4000,y:0x5000,sp:0x4ff};
const mk=bytes=>machine({cpuOnly:true,chunks:[{start,bytes}]});
const signed=v=>v<128?v:v-256;
function check(g,cpu,st,e,pc,cost,extras=[]){const t=totals[g],checks=[st.a===e.a,st.b===e.b,st.x===e.x,st.y===e.y,st.sp===e.sp,st.cc===e.cc,st.pc===pc,st.steps===1,cpu.clock()===cost,cpu.getPowerMode()==='running',...extras];t.cases++;t.checks+=checks.length;if(checks.some(x=>!x))throw Error(JSON.stringify({g,st,e,pc,cost,checks}));}
for(let op=0x20;op<=0x2f;op++){
 totals.relative.encodings++;const cpu=mk([op,0]);
 for(let cc=0;cc<256;cc++)for(let off=0;off<256;off++){
  const init={...base,cc},c=cc&1,z=(cc>>2)&1,n=(cc>>3)&1,v=(cc>>1)&1;
  const predicates=[1,0,c+z===0,c+z>0,c===0,c===1,z===0,z===1,v===0,v===1,n===0,n===1,n-v===0,n-v!==0,z===0&&n-v===0,z===1||n-v!==0];
  cpu.m[start+1]=off;cpu.start(start,init);const st=cpu.tick();check('relative',cpu,st,init,start+2+(predicates[op-0x20]?signed(off):0),3);
 }
}
const edges=[0,1,0x55,0x80,0xaa,0xff];
for(const mode of ['dir','x','y'])for(const set of [true,false]){
 totals.bitBranch.encodings++;const page=mode==='y'?0x18:0,op=(mode==='dir'?0x12:0x1e)+(+!set),head=page?[page,op]:[op],bytes=[...head,0x80,0,0];
 const cpu=mk(bytes),p=mode==='dir'?0x80:mode==='x'?0x4080:0x5080,cost=mode==='dir'?6:mode==='x'?7:8;
 function run(v,m,off,cc){const init={...base,cc};cpu.m[p]=v;cpu.m[start+head.length+1]=m;cpu.m[start+head.length+2]=off;
  let taken=true;for(let bit=0;bit<8;bit++)if((m>>bit)&1)if(Boolean((v>>bit)&1)!==set)taken=false;
  cpu.start(start,init);const st=cpu.tick();check('bitBranch',cpu,st,init,start+bytes.length+(taken?signed(off):0),cost,[cpu.m[p]===v]);}
 for(let v=0;v<256;v++)for(let m=0;m<256;m++)for(const off of [0,1,127,128,255])run(v,m,off,(v^m)&255);
 for(const v of edges)for(const m of edges)for(let cc=0;cc<256;cc++)run(v,m,0x81,cc);
}
const we=[0,1,0xff,0x100,0x7fff,0x8000,0xfffe,0xffff];
for(const [reg,page,op,delta,zero] of [['x',0,8,1,true],['x',0,9,-1,true],['y',0x18,8,1,true],['y',0x18,9,-1,true],['sp',0,0x31,1,false],['sp',0,0x34,-1,false],['x',0,0x3a,null,false],['y',0x18,0x3a,null,false]]){
 totals.index.encodings++;const bytes=page?[page,op]:[op],cpu=mk(bytes);
 function run(v,b,cc){const init={...base,b,cc,[reg]:v},val=(v+(delta??b)+65536)%65536,e={...init,[reg]:val};if(zero)e.cc=(cc&251)|(val===0?4:0);cpu.start(start,init);check('index',cpu,cpu.tick(),e,start+bytes.length,page?4:3);}
 for(let v=0;v<65536;v++)for(const b of (delta===null?[0,1,127,128,255]:[0xa5]))run(v,b,(v^b)&255);
 for(const v of we)for(let cc=0;cc<256;cc++)for(const b of (delta===null?edges:[0xa5]))run(v,b,cc);
}
for(const [op,mask,set] of [[1,0,false],[0x0a,2,false],[0x0b,2,true],[0x0c,1,false],[0x0d,1,true],[0x0e,16,false],[0x0f,16,true]]){
 totals.flags.encodings++;const cpu=mk([op]);
 for(let cc=0;cc<256;cc++){const init={...base,cc},e={...init,cc:set?cc|mask:cc&~mask};cpu.start(start,init);check('flags',cpu,cpu.tick(),e,start+1,2);}
}
for(const mode of ['ext','x','y']){
 totals.jump.encodings++;const bytes=mode==='ext'?[0x7e,0,0]:mode==='x'?[0x6e,0]:[0x18,0x6e,0],cpu=mk(bytes);
 for(let v=0;v<65536;v++){const init={...base,cc:(v&255)},off=v&255;let target=v;if(mode==='ext'){cpu.m[start+1]=v>>>8;cpu.m[start+2]=off;}else{init[mode]=(v-off)&65535;cpu.m[start+bytes.length-1]=off;}
 cpu.start(start,init);check('jump',cpu,cpu.tick(),init,target,mode==='y'?4:3);}
}
console.log(JSON.stringify(totals));
