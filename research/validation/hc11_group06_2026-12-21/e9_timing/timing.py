"""Run on unpacked G06 E9 evidence. Python 3, assertions enabled."""
import json, pathlib, sys
if not __debug__: raise RuntimeError('assertions required')
root=pathlib.Path(sys.argv[1])
def load(part,run):
 return json.loads((root/f'probe_hc11e_link_second_byte_20261220.mjs.{part}.{run}.json').read_bytes())['runs']
def measure(r):
 t=r['tx'][1]
 assert t['v']==233 and r['reply']==0 and r['eepromUnchanged']
 io=[e for e in r['io'] if e['clock']>t['clock']]
 reads=[e for e in io if e['p']==0x102a and e['kind']=='read']
 assert len(reads)==1 and reads[0]['result']==r['second']
 writes=[e for e in io if e['kind']=='write']
 cop=[e for e in writes if e['p']==0x103a][:2]
 assert [e['v'] for e in cop]==[85,170]
 irq=r['irqEvents'][-1]
 assert irq['vector']==0xffe8 and r['clock']==irq['clock']+131
 assert r['error']=='Error: Link strobe order' and (r['last']['p'],r['last']['v'],r['last']['pc'])==(1026,139,4797)
 events=[e for e in io if e['clock']>=irq['clock']][1:5]
 assert [(e['kind'],e['p']) for e in events]==[('read',0x100e),('read',0x100f),('write',0x1016),('write',0x1017)]
 timer=events[0]['result']*256+events[1]['result']
 compare=events[2]['v']*256+events[3]['v']
 assert compare-timer==0x3b9
 return dict(timer=hex(timer),compare=hex(compare),path=r['pathSha256'],cop=[e['clock'] for e in cop],irq=irq['clock'],pc=hex(irq['pc']),sp=hex(r['state']['sp']),stop=r['clock'],polls=sum(e['p']==4110 and e['kind']=='read' for e in io),writes=[(e['pc'],e['p'],e['v']) for e in writes])
for part in '4874154 5007033 5269646 5269709'.split():
 a=load(part,'a')
 assert a==load(part,'b') and [r['second'] for r in a]==[None,0,255,1,2,4,8,16,32,64,128]
 pair=list(map(measure,a[1:3]))
 assert all(measure(r)==pair[r['second']%2] for r in a[1:])
 even,odd=pair
 assert [y-x for x,y in zip(even['cop'],odd['cop'])]==[8,8]
 x,y=even.pop('writes'),odd.pop('writes')
 assert len(x)==len(y)
 assert [(u,v) for u,v in zip(x,y) if u!=v]==([((4649,4119,62),(4649,4119,63))] if part=='5269709' else [])
 print(part,json.dumps(pair))
