// In-memory only, selected foreground paths; helper-composed pressure publication is not continuous IRQ.
import fs from 'node:fs';
import crypto from 'node:crypto';
import {machine} from './verify_fcc_binary_isr.mjs';
const bytes=Array.from(fs.readFileSync(process.argv[2]));
if(bytes.length!==60928||crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex')!=='81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13')throw Error('exact composite required');
const base=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_SEGMENTED_INTEGRATION_FIXTURE.json',import.meta.url),'utf8'));
const o=p=>p-0x1200,hex=s=>s.split(/\s+/).map(x=>parseInt(x,16));
function put(b,p,old,next){old=hex(old);next=hex(next);if(old.length!==next.length||old.some((v,i)=>b[o(p)+i]!==v))throw Error('signature '+p.toString(16));b.splice(o(p),old.length,...next);}
const sum=x=>(x.slice(0,o(0xb600)).reduce((a,b)=>a+b,0)+x.slice(o(0xb800)).reduce((a,b)=>a+b,0))&255;
function patch(raw){let b=raw.slice();put(b,0x4d06,'25 27 97 b8 0e b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 09 a6 00 2a 0e','25 02 97 b8 0e 25 23 b6 c4 e9 d6 af 2a 01 40 f6 c4 f4 ab 00 28 07 2b 0e');put(b,0x4c44,'23','d9');put(b,0x4c65,'02','b8');b[o(0xff50)]=(b[o(0xff50)]+b[o(0xb805)]-sum(b))&255;if(sum(b)!==0x33)throw Error('checksum');return b;}


function run(machine,base,candidate,{mode,af,ba,throttle=0,off=0,ais=0,kind="fuel",pressureSite=null,loop=0x10,hold=0,b7=0,dirty=false}){
 const make=()=>machine({...base,chunks:[{start:0x1200,bytes:candidate}]}),c=make();let m=c.m;
 let [map,flags,fault]=mode==="invalid"?[180,0,0]:mode==="boost"?[220,1,0]:mode==="held"?[198,0xa1,0]:mode==="release"?[196,0xa1,0]:mode==="mapfault"?[180,1,0x80]:mode==="tpsfault"?[180,1,0x20]:[180,1,0];
 if(pressureSite!==null){map=180;flags=1;fault=0}
 m[0x465]=map;m[0x466]=flags;m[0x33]=200;m[0x8b]=map;m[0x58]=fault;m[0x65]=loop|throttle;m[0x66]=hold;m[0xaf]=af;m[0xba]=ba;m[0xa6]=off;m[0xa]=ais;m[0xb7]=b7;m[0x98]=0x13;m[0x99]=0x57;m[0x4fe]=0x12;m[0x4ff]=0;m[0x18d]=0x55;
 let start=kind==="fuel"?0x76a1:0xa833,stop=kind==="fuel"?0x1200:0xa874;let seen=[],err=null,stim=false,pre=null,helper=null;
 c.start(start,{sp:0x4fd,cc:0,x:0xf4,y:0,a:10});
 for(let i=0;i<20000;i++){let p=c.state().pc;if(p===stop)break;if(p===pressureSite&&!stim){stim=true;pre={temp:c.rw(0xf4),flags:m[0x466]};if(mode==="invalid")m[0x466]=0;else if(mode==="boost"){m[0x465]=220;m[0x8b]=220}if(dirty){let h=make();h.m.set(m.slice(0,0x500),0);let before=h.m[0x466];h.runSlice(0xdeda,0x1200,{cc:0x10},true);let end=h.state();helper={before,after:h.m[0x466],pc:end.pc,sp:end.sp};m[0x466]=h.m[0x466];}}
 if([0xdf00,0x77c8,0x77e0,0x77ec,0xa870,0xa857,0xa86c,0x76e5,0x76f2,0xff51,0xff72].includes(p))seen.push(p.toString(16));try{c.tick()}catch(e){err=String(e);break}}
 return {mode,kind,af,ba,throttle,off,ais,loop,hold,b7,pressureSite,stim,pre,helper,seen,err,returned:c.state().pc===stop,pc:c.state().pc.toString(16),result:c.rw(0x98),temp:c.rw(0xf4),spark:m[0x18d],sparkBase:m[0xf4],flags:m[0x466],afout:m[0xaf],baout:m[0xba],comp:m[0x474],sp:c.state().sp,i:!!(c.state().cc&16)};
}
function matrix(machine,base,candidate){
 const modes=["valid","invalid","boost","held","release","mapfault","tpsfault"],stats={fuel:0,spark:0,late:0,checks:0,skip:0,discard:0,commit:0,sparkAdmit:0,sparkNonzero:0,sparkControls:0,lateRawBoostCommit:0,lateDirtyBoostDiscard:0},issues=[],byMode={},lateExamples=[];
 const ck=(ok,k,r)=>{stats.checks++;if(!ok)issues.push({k,r})};
 for(let mode of modes)for(let throttle of [0,128,129])for(let off of [0,1])for(let af of [0,1,32,64,127,128,224,255])for(let ba of [0,32,127,128,224,255]){
  let r=run(machine,base,candidate,{mode,af,ba,throttle,off}),allow=mode==="valid"||mode==="release",commit=allow||mode==="held",s=byMode[mode]??={n:0,commit:0,adapt:0,feedback:0,range:[Infinity,0]};stats.fuel++;s.n++;s.commit+=r.result!==0x1357;s.adapt+=r.seen.includes("77c8");s.feedback+=r.seen.includes("77e0");s.range=[Math.min(s.range[0],r.temp),Math.max(s.range[1],r.temp)];
  ck(r.returned&&!r.err&&r.sp===1279&&!r.i,"fuel return",r);
  ck(r.seen.includes("77c8")===(allow&&!(throttle&1))&&r.seen.includes("77e0")===allow,"fuel gate",r);
  ck(r.result===(commit?r.temp:0x1357)&&r.seen.includes("ff72")===!commit,"publication",r);
  ck(r.afout===af&&r.baout===ba,"trim retention",r);
  if(!allow){let neutral=mode==="held"?334:mode==="boost"?342:329;ck(r.temp===neutral,"blocked trim independent result",r);stats.skip++}
  stats[commit?"commit":"discard"]++;
 }
 for(let mode of modes)for(let ais of [0,8])for(let af=0;af<256;af++){
  let r=run(machine,base,candidate,{mode,af,ba:0,ais,kind:"spark"}),admit=af<=25||af>=231,val=r.spark<128?r.spark:r.spark-256;stats.spark++;stats.sparkAdmit+=admit;stats.sparkNonzero+=val!==0;
  ck(r.returned&&!r.err&&r.sp===1277&&!r.i,"spark return",r);
  ck(r.seen.includes("a857")===admit&&r.seen.includes("a870")===!admit,"spark gate",r);
  ck(r.sparkBase===((10+val)&255)&&Math.abs(val)<=(ais?4:2)&&(!admit?val===0:true),"spark output",r);
  if(mode!=="valid"){let ref=run(machine,base,candidate,{mode:"valid",af,ba:0,ais,kind:"spark"});ck(r.spark===ref.spark&&r.sparkBase===ref.sparkBase,"pressure independence",r)}
 }
 for(let mode of ["invalid","boost"])for(let site of [0x77c4,0x77c8,0x77e0,0x77ec])for(let af of [0,64,128])for(let dirty of [false,true]){
  let r=run(machine,base,candidate,{mode,af,ba:af,pressureSite:site,dirty}),discard=mode==="invalid"||site===0x77c4||dirty;stats.late++;ck(r.returned&&!r.err&&r.stim&&r.sp===1279&&!r.i,"late return",r);ck(r.result===(discard?0x1357:r.temp),"late publish",r);
  ck(!dirty||(r.helper?.pc===0x1200&&r.helper?.sp===1279),"dirty helper return",r);
  if(mode==="boost"&&site!==0x77c4){stats.lateRawBoostCommit+=!dirty&&r.result!==0x1357;stats.lateDirtyBoostDiscard+=dirty&&r.result===0x1357}
  if(af===64)lateExamples.push({mode,site:site.toString(16),dirty,helper:r.helper,result:r.result,temp:r.temp,flags:r.flags});
 }
 for(let mode of ["invalid","boost","held","mapfault","tpsfault"])for(let ais of [0,8])for(let af of [1,15,241,255])for(let g of [{loop:0},{hold:0x40},{b7:1}]){
  let r=run(machine,base,candidate,{mode,af,ba:0,ais,kind:"spark",...g});stats.sparkControls++;ck(r.returned&&!r.err&&r.spark===0&&r.sparkBase===10&&r.seen.includes("a870"),"spark disable control",r)
 }
 return {stats,byMode,issueCount:issues.length,issues:issues.slice(0,10),lateExamples};
}
const result=matrix(machine,base,patch(bytes));console.log(JSON.stringify(result,null,2));if(result.issueCount||result.stats.fuel!==2016||result.stats.spark!==3584||result.stats.late!==48)process.exitCode=2;
