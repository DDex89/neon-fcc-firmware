import {machine,instructionCycles} from './verify_fcc_binary_isr.mjs';

export function inventory(machine,instructionCycles){
 const ref=new Map(),add=(p,ops,c)=>ops.forEach(o=>ref.set(p*256+o,c)),range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 // Motorola M68HC11 E Series Technical Data table 3-2; WAI entry only.
 add(0,[1,6,7,10,11,12,13,14,15,16,17,22,23,25,27,0xcf],2);
 add(0,[2,3],41);add(0,[4,5,8,9,0x30,0x31,0x34,0x35,0x36,0x37,0x3a,0x6e,0x7e,0x8f,...range(0x20,0x2f)],3);
 add(0,[0x32,0x33,0x3c],4);add(0,[0x38,0x39,0x9d],5);add(0,[0x3b,0x3e],12);add(0,[0x3d],10);add(0,[0x3f],14);add(0,[0x12,0x13,0x14,0x15,0x8d,0xad,0xbd],6);add(0,range(0x1c,0x1f),7);
 const unary=[0,3,4,6,7,8,9,10,12,13,15];
 for(const l of unary){add(0,[0x40+l,0x50+l],2);add(0,[0x60+l,0x70+l],6);add(0x18,[0x60+l],7);}
 const byte=[0,1,2,4,5,6,8,9,10,11];
 for(const g of [0x80,0xc0])for(let m=0;m<4;m++){const base=g+16*m;add(0,byte.map(l=>base+l),[2,3,4,4][m]);if(m)add(0,[base+7],[0,3,4,4][m]);add(0,[base+3],[4,5,6,6][m]);add(0,[base+14],[3,4,5,5][m]);if(m)add(0,[base+15],[0,4,5,5][m]);if(m===2)add(0x18,[...byte,7].map(l=>base+l),5);}
 for(let m=0;m<4;m++){add(0,[0x8c+m*16],[4,5,6,6][m]);add(0,[0xcc+m*16],[3,4,5,5][m]);if(m)add(0,[0xcd+m*16],[0,4,5,5][m]);add(0x18,[0x8c+m*16],[5,6,7,7][m]);add(0x1a,[0x83+m*16],[5,6,7,7][m]);add(0x18,[0xce+m*16],[4,5,6,6][m]);if(m)add(0x18,[0xcf+m*16],[0,5,6,6][m]);}
 add(0x18,[8,9,0x30,0x35,0x3a,0x6e,0x8f],4);add(0x18,[0x3c],5);add(0x18,[0x38,0xae,0xaf,0xec,0xed],6);add(0x18,[0xad,0xa3,0xe3],7);add(0x18,range(0x1c,0x1f),8);add(0x1a,[0xac],7);add(0x1a,[0xee,0xef],6);add(0xcd,[0xa3,0xac],7);add(0xcd,[0xee,0xef],6);
 const pages=[0,0x18,0x1a,0xcd],fmt=(p,o)=>[p,o].map(x=>x.toString(16).padStart(2,"0")).join(":");
 const counts={},errors=[];let checks=0,cases=0;
 const ck=(ok,msg)=>{checks++;if(!ok)errors.push(msg);};
 for(const p of pages){counts[p]={documented:0,executed:0,reserved:0,rejected:0};for(let o=0;o<256;o++){
  if(p===0&&[0x18,0x1a,0xcd,0].includes(o))continue;
  const key=p*256+o,expected=ref.get(key),label=fmt(p,o);let cost;
  try{cost=instructionCycles(p,o)}catch{}
  ck(cost===expected,label+" cycle table");cases++;
  const cpu=machine({chunks:[{start:0xffee,bytes:[0x90,0]},{start:0x9000,bytes:[0x18,0xce,0x91,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},{start:0x9100,bytes:Array(8).fill(0)},{start:0xfff6,bytes:[0x82,0]},{start:0x8200,bytes:[0x3b]},{start:0x8000,bytes:[...(p?[p]:[]),o,0x20,0x20,0,0]}]});
  cpu.start(0x8000,{a:0x12,b:0x34,x:0x4000,y:0x4100,cc:0x80,sp:0x4ff});
  let exception;try{cpu.tick()}catch(e){exception=String(e);}
  if(expected!==undefined){counts[p].documented++;if(!exception)counts[p].executed++;ck(!exception,label+" execution "+(exception||""));ck(cpu.clock()===expected,label+" actual cycles");}
  else{counts[p].reserved++;if(exception)counts[p].rejected++;ck(!!exception,label+" reserved rejection");ck(cpu.clock()===0&&cpu.state().pc===0x8000&&cpu.state().steps===0,label+" reserved unchanged");}
 }}
 if(errors.length)throw Error(JSON.stringify(errors));
 return {cases,checks,documented:ref.size,counts,specialModeTestExcluded:true,prefixBytesExcluded:true};
}

console.log(JSON.stringify(inventory(machine,instructionCycles),null,2));
