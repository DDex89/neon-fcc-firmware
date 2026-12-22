// Read-only comparison of synthetic fixture initialization against selected HC11E reset expectations.
// No ROM, engine I/O, actual hardware RESET, or firmware execution.
import {machine} from './verify_fcc_binary_isr.mjs';
import {irqDevice} from './probe_fcc_audited_timing.mjs';
import {sciComposed} from './fcc_sci_composed_model.mjs';
import {attachSciControl} from './fcc_sci_control_bridge.mjs';
const chunks=[
 {start:0x1200,bytes:[1]},
 {start:0x7000,bytes:[0x18,0xce,0x71,0,0x18,0x3a,0x18,0xee,0,0x18,0xad,0]},
 {start:0x7100,bytes:[0x12,0,0x12,0,0x12,0,0x12,0]},
 {start:0xffee,bytes:[0x70,0]},
];
const rows=[];
for(const timerOrder of ['clearWins','setWins'])for(const wordBus of [false,true]){
 const timer=irqDevice([],{timerOrder,wordBus}),sci=sciComposed(),dev=attachSciControl(timer,sci);
 const cpu=machine({chunks},dev);dev.init(cpu.m);cpu.start(0x1200);
 const add=(name,observed,expected,scope)=>rows.push({timerOrder,wordBus,name,observed,expected,match:observed===expected,scope});
 // Known bits only, Rev.5.1 sections 5.3 and 7.7, not indeterminate storage.
 add('CCR S/X/I mask',cpu.state().cc&0xd0,0xd0,'CPU fixture entry');
 add('INIT byte',cpu.rb(0x103d),1,'backing byte only; fixed map');
 add('timer counter',cpu.rw(0x100e),0,'timer initial value');
 add('timer divider',timer.stats().div,1,'timer initial divider');
 for(let i=0;i<5;i++)add('output compare '+(i+1),cpu.rw(0x1016+2*i),65535,'timer initialized compare');
 add('OC1 mask',cpu.rb(0x100c)&248,0,'backing byte');
 add('timer output controls',cpu.rb(0x1020),0,'backing byte');
 add('timer capture controls',cpu.rb(0x1021)&63,0,'backing byte');
 add('timer mask 1',cpu.rb(0x1022),0,'backing byte');
 add('timer flags 1',cpu.rb(0x1023),0,'backing byte');
 add('timer mask 2',cpu.rb(0x1024)&0xf3,0,'backing byte');
 add('timer flags 2',cpu.rb(0x1025)&0xf0,0,'backing byte');
 add('pulse accumulator enable and mode',cpu.rb(0x1026)&0x67,0,'backing byte');
 add('SCI format/control known bits',cpu.rb(0x102c)&0x3f,0,'SCI model');
 add('SCI control 2',cpu.rb(0x102d),0,'SCI model');
 add('SCI status',cpu.rb(0x102e),0xc0,'SCI model');
 add('SPI control known bits',cpu.rb(0x1028)&0xfc,4,'unmodeled peripheral backing byte');
}
console.log(JSON.stringify({configurations:4,comparisons:rows.length,matches:rows.filter(r=>r.match).length,nonmatches:rows.filter(r=>!r.match).length,rows},null,2));
