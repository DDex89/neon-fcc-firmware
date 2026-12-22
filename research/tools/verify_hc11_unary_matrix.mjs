import {machine} from './verify_fcc_binary_isr.mjs';

export function auditUnary(machine){
 const kinds=[0,3,4,6,7,8,9,10,12,13,15];
 const forms=[["A",0,0x40,[],null,2],["B",0,0x50,[],null,2],["X",0,0x60,[255],0x30ff,6],["Y",0x18,0x60,[255],0x40ff,7],["EXT",0,0x70,[0x32,0x81],0x3281,6]];
 const fixture=seq=>({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0x8000,bytes:seq}]});
 let cases=0,checks=0,failures=0;const examples=[],byForm={};
 const ck=(v,ctx,what)=>{checks++;if(!v){failures++;if(examples.length<12)examples.push({ctx,what})}};
 const getD=s=>s.a*256+s.b;
 const oracle=(kind,val,seed,bits)=>{const lim=2**bits,mid=lim/2;let c=seed&1,v=val,ov=0;
  if(kind===0){v=(lim-val)%lim;c=+(val!==0);ov=+(val===mid);}
  if(kind===3){v=lim-1-val;c=1;}
  if([4,6,7].includes(kind)){v=Math.floor(val/2)+(kind===6?c*mid:kind===7&&val>=mid?mid:0);c=val%2;ov=+(+(v>=mid)!==c);}
  if([8,9].includes(kind)){v=(2*val+(kind===9?c:0))%lim;c=+(val>=mid);ov=+(+(v>=mid)!==c);}
  if(kind===10){v=(val+lim-1)%lim;ov=+(val===mid);}
  if(kind===12){v=(val+1)%lim;ov=+(val===mid-1);}
  if(kind===13)c=0;
  if(kind===15){v=0;c=0;}
  return {v,cc:(seed&0xf0)|(v>=mid?8:0)|(v===0?4:0)|ov*2|c};
 };
 for(const [name,page,base,oper,addr,cost] of forms){const begin=cases;
  for(const kind of kinds){const seq=[...(page?[page]:[]),base+kind,...oper],q=machine(fixture(seq));
   for(let v=0;v<256;v++)for(let seed=0;seed<256;seed++){
    const i={a:name==="A"?v:0x12,b:name==="B"?v:0x34,x:0x3000,y:0x4000,sp:0x4ff,cc:seed};if(addr!==null){q.m[addr]=v;q.m[addr-1]=0xa5;q.m[addr+1]=0x5a;}
    const exp=oracle(kind,v,seed,8),res=kind===13?v:exp.v;q.start(0x8000,i);q.tick();const s=q.state();cases++;const ctx=[name,kind,v,seed];
    ck(s.a===(name==="A"?res:i.a)&&s.b===(name==="B"?res:i.b)&&s.x===i.x&&s.y===i.y&&s.sp===i.sp,ctx,"registers");
    ck(s.cc===exp.cc,ctx,"CCR");ck(s.pc===0x8000+seq.length&&s.steps===1,ctx,"PC");ck(q.clock()===cost,ctx,"cycles");
    ck(addr===null||(q.m[addr]===res&&q.m[addr-1]===0xa5&&q.m[addr+1]===0x5a),ctx,"memory/canaries");
   }
  }byForm[name]=cases-begin;
 }
 const begin=cases;for(const [op,kind] of [[4,4],[5,8]]){const q=machine(fixture([op]));for(let v=0;v<65536;v++)for(const seed of [0,0x21,0xde,0xff]){
  const i={a:v>>8,b:v&255,x:0x3000,y:0x4000,sp:0x4ff,cc:seed},exp=oracle(kind,v,seed,16);q.start(0x8000,i);q.tick();const s=q.state(),ctx=[op,v,seed];cases++;
  ck(getD(s)===exp.v&&s.x===i.x&&s.y===i.y&&s.sp===i.sp,ctx,"D/context");ck(s.cc===exp.cc,ctx,"CCR");ck(s.pc===0x8001&&s.steps===1,ctx,"PC");ck(q.clock()===3,ctx,"cycles");
 }}byForm.D=cases-begin;
 return {cases,checks,failures,examples,byForm,encodings:57};
}

const r=auditUnary(machine);console.log(JSON.stringify(r,null,2));if(r.failures)process.exitCode=2;
