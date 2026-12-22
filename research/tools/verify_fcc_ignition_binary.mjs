import fs from 'node:fs';
import {machine} from './verify_fcc_binary_isr.mjs';
import {timer} from './replay_fcc_binary.mjs';
function ignitionTest(fixture,machine,timer){
 let checks=0,rows=[];function ck(v,msg){if(!v)throw Error(msg);checks++;}
 for(const bank of [0,1])for(const rpm of [300,850,1500,3000,6000])for(const adv of [0x12,0x3a,0x62])for(const start of [1000,65000]){
  const tm=timer(),cpu=machine(fixture,tm),m=cpu.m,ww=(p,v)=>{m[p]=v>>8&255;m[p+1]=v&255;};
  const period=Math.round(15e6/rpm);
  m[0x1020]=0x22;m[0x74]=bank;m[0x75]=0x22;m[0x71]=0;m[0x18e]=adv;m[0x18f]=10;m[0x190]=20;
  ww(0x5e,period);ww(0xfb,start);tm.advance(m,start);
  const r=cpu.runSlice(0x7be5,0x7ce8);
  const factor=Math.floor(((0x8a-adv)*0xb6+128)/256),sparkOffset=Math.floor((period*factor+128)/256)-10;
  const primary=bank?3:5,reg=primary===3?0x101a:0x101e,bit=primary===3?0x20:0x08;
  const dwellTicks=1500+8*(bank?20:10),delay=sparkOffset-dwellTicks,forced=delay<128;
  const tag=JSON.stringify({bank,rpm,adv,start});
  ck(cpu.rw(0xf9)===((start+sparkOffset)&65535),"spark timestamp "+tag);
  const scheduled=cpu.rw(reg);
  ck(scheduled===((start+(forced?sparkOffset:delay))&65535),"primary TOC "+tag);
  ck(!!(m[0x1022]&bit)===!forced,"primary IRQ enable "+tag);
  let measured=null;
  if(!forced){
   tm.advance(m,start+delay);
   const rising=tm.edges.find(e=>e.ch===primary&&e.level===1);
   ck(rising?.tick===start+delay,"dwell start "+tag);
   ck(!!(m[0x1023]&bit),"compare IRQ flag");
   const gateWord=cpu.rw(0x5d),eligible=((gateWord<<1)&0xff00)===0;
   const irq=cpu.irq(primary===3?0xffe4:0xffe0);
   ck(irq.kind==="RTI"&&!(m[0x1022]&bit)&&!(m[0x1023]&bit),"dwell IRQ cleanup");
   if(eligible){
    ck(cpu.rw(reg)===((start+sparkOffset)&65535),"ISR schedules spark "+tag+" actual "+cpu.rw(reg));
    tm.advance(m,start+sparkOffset);
    const falling=tm.edges.find(e=>e.ch===primary&&e.level===0&&e.tick>rising.tick);
    ck(falling?.tick===start+sparkOffset,"spark compare "+tag);
    measured=(falling.tick-rising.tick)*2;ck(measured===dwellTicks*2,"dwell width");
   }else ck(cpu.rw(reg)===scheduled,"long group reject");
  }
  rows.push({bank,rpm,advanceRaw:adv,start,periodTicks:period,primary,forced,sparkOffsetTicks:sparkOffset,measuredDwellUs:measured,steps:r.steps});
 }
 for(const ch of [3,5])for(const flag71 of [0,2])for(const sync of [0,0x22])for(const period of [0x7f,0x80])for(const init of [1000,65500])for(const adv of [0x11,0x12,0x3a,0x62])for(const phase of [0,1,2,3]){
  const tm=timer(),cpu=machine(fixture,tm),m=cpu.m,bit=ch===3?0x20:8,act=ch===3?0x10:1,reg=ch===3?0x101a:0x101e;
  m[0x74]=ch===3?1:0;m[0x75]=sync?0x20|phase:phase;m[0x71]=flag71;m[0x18e]=adv;m[0x18f]=10;m[0x190]=20;m[0x5d]=0;m[0x5e]=period;m[0x1020]=act;m[0x1022]=bit;m[0x1023]=bit;
  m[reg]=init>>8;m[reg+1]=init&255;
  const r=cpu.irq(ch===3?0xffe4:0xffe0);
  const required=adv>=0x62?0:adv>=0x3a?1:adv>=0x12?2:3;
  const eligible=!!sync&&!flag71&&period<128&&((phase+1)&3)>=required;
  ck(r.kind==="RTI"&&!(m[0x1022]&bit)&&!(m[0x1023]&bit),"IRQ cleanup");
  ck(cpu.rw(reg)===((init+(eligible?1500+8*(ch===3?20:10):0))&65535),"IRQ reschedule boundary "+JSON.stringify({ch,flag71,sync,period,init,adv,phase,eligible}));
  ck(!!(m[0x1020]&act)===!eligible,"compare action");
 }
 return {assertions:checks,scenarios:rows.length,measured:rows.filter(r=>r.measuredDwellUs!==null).length,forced:rows.filter(r=>r.forced).length,rows};
}
const fixture=JSON.parse(fs.readFileSync(new URL('../profiles/FCC_IGNITION_BINARY_FIXTURE.json',import.meta.url),'utf8'));
console.log(JSON.stringify(ignitionTest(fixture,machine,timer),null,2));
