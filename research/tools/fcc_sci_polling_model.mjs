// Offline polling-level SCI model. No physical timing or serial IRQ model.
export function sciPolling(){
 let data=0,flags=0,armed=false;const tx=[];
 return {tx,
  receive(v,err=0){if(flags&32){flags|=8;return false}data=v&255;flags=32|err;return true},
  read(p){if(p===0x102e){armed=true;return 0xc0|flags}if(p===0x102f){const v=data;if(armed){flags=0;armed=false}return v}},
  write(p,v){if(p===0x102f){tx.push(v);return true}return false},
  status(){return flags}
 };
}
