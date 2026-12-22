"""Verify explicit single-byte response sweep, independent of physical peer semantics."""
import json,hashlib,sys
from pathlib import Path
D,P=map(Path,sys.argv[1:]); rows=[]
parts=['4874154','5007033','5269646','5269709']
ends=[54691,54665,54678,54665]
for p,end in zip(parts,ends):
 a=(D/f'{p}-a.json').read_bytes();assert a==(D/f'{p}-b.json').read_bytes()
 for l in 'ab':
  assert (D/f'{p}-{l}.exit').read_text().strip()=='0' and not (D/f'{p}-{l}.stderr').read_bytes()
 j=json.loads(a);prior=json.loads((P/f'{p}-a.json').read_text())['runs'][4];n=j['noPeer']
 assert j['rom']==json.loads((P/f'{p}-a.json').read_text())['rom']
 assert all((n[k][-32:] if k=='io' else n[k])==v for k,v in prior.items()),p
 assert n['reply'] is None and n['error']=='Error: peer reply exhausted' and n['clock']==20301
 z=j['zeroReplyReference'];r=j['runs'];assert len(r)==256 and [x['reply'] for x in r]==list(range(256))
 assert z['spiWitness']==n['spiWitness'];w=n['spiWitness']
 assert w['selected']=='driver' and w['owner'] is None and w['spcr']=={'knownMask':255,'value':84}
 assert w['spi']['transport']['config']=={'enabled':True,'cpol':0,'cpha':1,'divisor':2} and w['spi']['transport']['selected'] and not w['spi']['transport']['busy'] and w['spi']['transport']['receive'] is None
 assert w['used']=={'driver':0,'link':0} and w['spi']['pending'] is None
 assert [(e['p'],e['v'])for e in z['io'] if e['kind']=='write' and e['p']==0x102a]==[(0x102a,0xeb)]
 assert [e['result'] for e in z['io'] if e['kind']=='read' and e['p']==0x102a]==[0]
 assert z['strobeWitness']==dict(clock=end,pc=0x12bd,old=0x83,new=0x8b,active=False,phase='idle',record=-1,index=0,selected=None,owner=None)
 assert z['io'][-5]==dict(kind='write',p=0x403,v=14,pc=0x12b5,clock=end-16,result=True)
 assert z['io'][-3]==dict(kind='write',p=0x400,v=11,pc=0x12b9,clock=end-8,result=True)
 equal_fields=['clock','iterations','error','last','irq','irqEvents','eepromUnchanged','routerClock','configuration','cop','spiWitness','strobeWitness','pathSha256','pathCount','normalizedIoSha256','cpu','memorySha256','changedMemory']
 for x in r:
  assert all(x[k]==r[0][k] for k in equal_fields),(p,x['reply'])
  assert x['clock']==x['routerClock']==end and x['error']=='Error: Link strobe order' and x['last']==dict(kind='write',p=0x402,v=0x8b,pc=0x12bd,clock=end)
  assert x['firstRead']['result']==x['reply'] and x['firstRead']['p']==0x102a and x['firstRead']['kind']=='read'
  assert x['irq']==1 and len(x['irqEvents'])==1 and x['eepromUnchanged'] and x['changedMemory']==[]
  assert x['cop']['event'] is None and x['irqEvents'][0]['vector']==0xffe8
 rows.append(dict(part=p,rom_sha256=j['rom'],no_peer_stop=20301,response_read_e=r[0]['firstRead']['clock'],new_stop_e=end,advance_e=end-20301,iterations=r[0]['iterations'],reply_values=256,distinct_cpu_paths=1,distinct_final_cpu=1,distinct_final_memory=1,distinct_normalized_io=1,new_guard_pc='0x12BD',new_guard='Link strobe order',output_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='SCOPED_SINGLE_BYTE_SENSITIVITY_PASS',roms=4,unique_synthetic_reply_cases=1024,reply_executions_ab=2048,no_peer_controls_ab=8,node_processes=8,scope='Explicit hypothetical response sweep at one transfer with synthetic CONFIG 0B and SCI opt-in; no claim of actual reply, hardware, later byte behavior or full stock',rows=rows),indent=2))
