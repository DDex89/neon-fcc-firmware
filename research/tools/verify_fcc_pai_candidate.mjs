import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
export function pai(fixture,input,writeRegister=null){
 const lines=fixture.instructions,labels=Object.fromEntries(lines.map((l,i)=>[l.endsWith(":")?l.slice(0,-1):"_"+i,i]));
 const m={...input};let a=0,b=0,z=false,c=false,pc=0,steps=0;
 const val=s=>s.startsWith("#$")?parseInt(s.slice(2),16):m[s]??0;
 const set=(s,v)=>{const value=v&255;m[s]=writeRegister?writeRegister(s,value,m[s]):value};const nz=v=>{z=(v&255)===0};
 const jump=l=>{if(!(l in labels))throw Error("unknown label "+l);pc=labels[l]};
 while(pc<lines.length&&steps++<150){
  let l=lines[pc++];if(l.endsWith(":"))continue;
  let [op,arg=""]=l.split(" ");let args=arg.split(",");let t;
  switch(op){
   case "ldx":if(arg!=="#REGS")throw Error(l);break;
   case "ldaa":a=val(arg);nz(a);break;
   case "asla":c=!!(a&128);a=a*2&255;nz(a);break;
   case "tab":b=a;nz(b);break;
   case "eorb":b^=val(arg);nz(b);break;
   case "andb":b&=val(arg);nz(b);break;
   case "bita":nz(a&val(arg));break;
   case "anda":a&=val(arg);nz(a);break;
   case "oraa":a|=val(arg);nz(a);break;
   case "cmpa":t=val(arg);z=a===t;c=a<t;break;
   case "cmpb":t=val(arg);z=b===t;c=b<t;break;
   case "suba":t=val(arg);c=a<t;a=(a-t)&255;nz(a);break;
   case "clrb":b=0;z=true;c=false;break;
   case "staa":set(arg,a);nz(a);break;
   case "stab":set(arg,b);nz(b);break;
   case "bset":case "bclr":{let mask=args.pop(),dest=args.join(",");set(dest,op==="bset"?val(dest)|val(mask):val(dest)&~val(mask));break;}
   case "brset":case "brclr":{let label=args.pop(),mask=args.pop(),dest=args.join(",");let yes=(val(dest)&val(mask))===val(mask);if(op==="brset"?yes:!yes)jump(label);break;}
   case "bne":if(!z)jump(arg);break;
   case "beq":if(z)jump(arg);break;
   case "bcs":if(c)jump(arg);break;
   case "bra":jump(arg);break;
   case "rti":return m;
   default:throw Error("unsupported "+l);
  }
 }
 throw Error("unterminated PAI");
}
function run(profile,fixture){
 const assert=(x,msg)=>{if(!x)throw Error(msg)};let cases=0;
 for(let armed=0;armed<2;armed++)for(let cam=0;cam<2;cam++)for(let crank=0;crank<2;crank++)for(let sync=0;sync<2;sync++)for(let counter=0;counter<16;counter++)for(let f3=0;f3<256;f3++){
  const input={"$26,x":0x40|(armed<<4),"$00,x":cam*128+crank*4,"<SyncFlags74":0x82,"<SyncFlags75":sync?0x24:4,">CrankEventCounter":counter,"<Var_00F3":f3,"<DRBPointer1":10,">CrankActivityTimer":0,"<ATMOffset":7};
  const r=pai(fixture,input);
  const expected=cam!==armed?counter:cam?(crank?7:15):(counter&248)|3;
  assert(r[">CrankEventCounter"]===expected,"counter");
  assert(r["$26,x"]===input["$26,x"],"PAI must not rearm");
  assert(r["<Var_00F3"]===((f3&15)>=4?f3-4:f3),"F3");
  assert(r["$25,x"]===16,"flag clear");cases++;
 }
 const wrap=a=>(a%720+720)%720;
 const high=(windows,a)=>windows.some(w=>wrap(a)>=w.start&&wrap(a)<w.end)?1:0;
 let matrix=[];
 for(let ki=0;ki<2;ki++)for(let ci=0;ci<2;ci++)for(let shift of [0,360]){
  const rows=[];
  for(const w of profile.cmpHighWindows)for(const [edge,external] of [[w.start,1],[w.end,0]]){
   const angle=wrap(edge+shift),cam=external^ci,crank=high(profile.ckpHighWindows,angle)^ki;
   const r=pai(fixture,{"$26,x":0x40|(cam<<4),"$00,x":cam*128+crank*4,"<SyncFlags74":0x82,"<SyncFlags75":0x20,">CrankEventCounter":0,"<Var_00F3":0});
   rows.push({angle,externalEdge:external?"rise":"fall",mcuCam:cam,mcuCrank:crank,event:r[">CrankEventCounter"]});
  }
  rows.sort((a,b)=>a.angle-b.angle);matrix.push({invertCrank:!!ki,invertCam:!!ci,camShift:shift,rows});
 }
 const match=matrix.find(m=>m.invertCrank&&m.invertCam&&m.camShift===0);
 assert(match.rows.find(r=>r.angle===200).event===7&&match.rows.find(r=>r.angle===620).event===15,"candidate inverted anchor");
 const swapped=matrix.find(m=>m.invertCrank&&m.invertCam&&m.camShift===360);
 assert(swapped.rows.find(r=>r.angle===260).event===15&&swapped.rows.find(r=>r.angle===560).event===7,"shifted anchor identity");
 return {cases,matrix};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const result=run(read('../profiles/NEON_420A_CANDIDATE_01.json'),read('../profiles/fcc_pai_source_fixture.json'));
console.log(JSON.stringify(result,null,2));

}
