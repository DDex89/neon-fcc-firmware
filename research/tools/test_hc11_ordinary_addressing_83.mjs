import {machine} from './verify_fcc_binary_isr.mjs';
const totals={direct:{cases:0,checks:0},extended:{cases:0,checks:0},indexedX:{cases:0,checks:0},indexedY:{cases:0,checks:0}};
const regBase={a:0x86,b:0xc6,d:0xcc,x:0xce,y:0xce,sp:0x8e};
const get=(s,r)=>r==='d'?s.a*256+s.b:s[r];
const put=(s,r,v)=>{if(r==='d'){s.a=v>>>8;s.b=v&255;}else s[r]=v;};
const base={a:0x39,b:0xc6,x:0x2345,y:0x4567,sp:0x5678,cc:0xa5};
const nz=(cc,v,bits)=>(cc&0xf1)|(v>=2**(bits-1)?8:0)|(v===0?4:0);
for(const mode of ['direct','extended','indexedX','indexedY'])for(const reg of Object.keys(regBase))for(const store of [false,true]){
 const bits=['a','b'].includes(reg)?8:16,size=bits/8,index=mode==='indexedX'?'x':mode==='indexedY'?'y':null;
 const page=reg==='y'?(index==='x'?0x1a:0x18):index==='y'?(reg==='x'?0xcd:0x18):0;
 const op=regBase[reg]+({direct:0x10,extended:0x30,indexedX:0x20,indexedY:0x20}[mode])+(store?1:0);
 const head=page?[page,op]:[op],bytes=[...head,0,...(mode==='extended'?[0]:[])];
 const fixtures=[0x7000,0xa000].map(start=>({start,cpu:machine({cpuOnly:true,chunks:[{start,bytes}]})}));
 const cost=(mode==='direct'?3:4)+(bits===16?1:0)+(page?1:0);
 function run(addr,off,idx){
  const init={...base,cc:(addr^off)&255};if(index)init[index]=idx;
  const val=((addr*257+off*31+0x5a)&(bits===8?255:65535));
  if(store&&reg!==index)put(init,reg,val);
  const expectedValue=store?get(init,reg):val;
  const positions=[addr-1,addr,addr+1,addr+size];
  const f=fixtures.find(({start})=>positions.every(p=>p<start||p>=start+bytes.length));
  if(!f)throw Error('fixture collision');
  const {cpu,start}=f,p=start+head.length;
  if(mode==='extended'){cpu.m[p]=addr>>>8;cpu.m[p+1]=addr&255;}else cpu.m[p]=off;
  const source=store?(bits===8?0xa7:0xa73c):val;
  cpu.m[addr]=bits===16?source>>>8:source;
  if(bits===16)cpu.m[addr+1]=source&255;
  cpu.m[addr-1]=0x6d;cpu.m[addr+size]=0xb2;
  cpu.start(start,init);const st=cpu.tick(),e={...init,cc:nz(init.cc,expectedValue,bits)};
  if(!store)put(e,reg,expectedValue);
  const checks=[...['a','b','x','y','sp','cc'].map(k=>st[k]===e[k]),st.pc===start+bytes.length,st.steps===1,cpu.clock()===cost,(bits===8?cpu.m[addr]:cpu.m[addr]*256+cpu.m[addr+1])===expectedValue,cpu.m[addr-1]===0x6d,cpu.m[addr+size]===0xb2];
  if(checks.some(x=>!x))throw Error(JSON.stringify({mode,reg,store,addr,off,idx,st,e,checks}));
  totals[mode].cases++;totals[mode].checks+=checks.length;
 }
 // Interior ordinary synthetic data addresses; endpoint and device-specific behavior excluded.
 if(mode==='direct'){for(let p=1;p<256;p++)run(p,p,0);}
 else if(mode==='extended'){for(let p=1;p<65534;p++)run(p,p&255,0);}
 else{
  for(let p=256;p<65534;p++){const off=p&255;run(p,off,p-off);}
  for(const idx of [0x100,0x1ff,0x7f00,0x8000,0xfe00])for(let off=0;off<256;off++)run(idx+off,off,idx);
 }
}
console.log(JSON.stringify(totals));
