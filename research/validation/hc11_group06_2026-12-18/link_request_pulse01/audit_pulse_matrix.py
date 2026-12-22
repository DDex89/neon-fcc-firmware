"""Data audit for the isolated pulse + retained-read diagnostic matrix."""
from pathlib import Path
import sys,json,hashlib
D=Path(sys.argv[1]);prior=json.loads((D/'prior_endpoint_projection.json').read_text()); rows=[]
def norm_io(r):
 return [{**e,'result':'reply'} if e['p']==0x102a and e['kind']=='read' and 'result'in e else e for e in r['io']]
def sh(v):return hashlib.sha256(json.dumps(v,separators=(',',':')).encode()).hexdigest()
for p,pr in prior.items():
 a=(D/'stock'/f'{p}-a.stdout.json').read_bytes();assert a==(D/'stock'/f'{p}-b.stdout.json').read_bytes()
 for l in 'ab':assert (D/'stock'/f'{p}-{l}.exit').read_text().strip()=='0' and not (D/'stock'/f'{p}-{l}.stderr').read_bytes()
 j=json.loads(a);assert j['rom']==pr['rom'];rr=j['runs'];assert len(rr)==12
 assert [(r['spiReadPolicy'],r['linkRequestPulsePolicy'],r['reply']) for r in rr]==[(s,p,v) for s in ['owned','retained']for p in ['reject','latch-only']for v in [None,0,255]]
 no=pr['noPeer']
 for i in [0,3,6,9]:
  r=rr[i];assert all(r[k]==v for k,v in no.items())
  assert r['spiAtStop']['used']=={'driver':0,'link':0} and r['clock']==20301
  if r['linkRequestPulsePolicy']=='latch-only':assert r['linkRequestPulse']['pulses']==[]
 for i,v in [(1,0),(2,255),(7,0),(8,255)]:
  r=rr[i];old=pr['endpoints'][str(v)]
  for k in ['clock','iterations','error','last','irq','irqEvents','eepromUnchanged','routerClock','configuration','cop','spiWitness','strobeWitness','pathSha256','pathCount','memorySha256']:
   assert r[k]==old[k],(p,k)
  assert r['state']==old['cpu'] and sh(norm_io(r))==old['normalizedIoSha256']
 for a0,b0 in [(0,6),(1,7),(2,8),(3,9)]:
  assert {k:v for k,v in rr[a0].items() if k!='spiReadPolicy'}=={k:v for k,v in rr[b0].items() if k!='spiReadPolicy'}
 barrier=rr[1]['clock']
 for i in [4,5,10,11]:
  r=rr[i];old=rr[1 if r['reply']==0 else 2];w=r['linkRequestPulse']; e=barrier
  assert w['stage']=='idle' and w['pulses']==[dict(requestAt=e-16,readyLatchAt=e-8,riseAt=e,fallAt=e+8)]
  assert r['io'][:len(old['io'])-1]==old['io'][:-1]
  assert r['io'][len(old['io'])-1]==({k:v for k,v in old['io'][-1].items() if k!='error'}|{'result':True})
  assert len(r['strobeEvents'])==2 and [x['clock']for x in r['strobeEvents']]==[e,e+8]
  assert [x['pc'] for x in r['strobeEvents']]==[0x12bd,0x12c1] and all(not x['active'] and x['phase']=='idle' and x['selected'] is None and x['owner'] is None for x in r['strobeEvents'])
  assert r['linkStateAtStop']==dict(active=False,record=-1,phase='idle',events=[],discards=[])
  s=r['spiAtStop'];assert s['used']=={'driver':1,'link':0} and s['owner'] is None and s['selected'] is None and s['spi']['pending'] is None and s['spi']['transport']['receive']==r['reply']
  assert r['irq']==1 and r['irqEvents'][0]['vector']==0xffe8 and r['eepromUnchanged'] and r['cop']['event'] is None and r['routerClock']==r['clock']
  assert [(x['p'],x['v'])for x in r['io']if x['kind']=='write' and x['p']==0x102a]==[(0x102a,0xeb)]
  polls=[x for x in r['io'] if x['kind']=='read' and x['p']==0x400 and x['pc'] in [0x16c1,0x16ba] and x['clock']>e]
  assert len(polls)==10 and all(x['result']&8 for x in polls)
  if r['spiReadPolicy']=='owned':
   assert r['clock']==e+453 and r['error']=='Error: discard boundary' and r['last']['p']==0x102a and r['last']['kind']=='read'
   assert r['last']['pc']==(0x195c if p=='5269646' else 0x1963)
   assert [x['result']for x in r['io'] if x['kind']=='read' and x['p']==0x102a and 'result'in x]==[r['reply']]
  else:
   assert r['error']=='Error: read-only fixture' and r['last']['p']==0x103b and r['last']['v']==0 and r['last']['kind']=='write'
   assert [x['result']for x in r['io'] if x['kind']=='read' and x['p']==0x102a]==[r['reply'],r['reply']]
   owned=rr[4 if r['reply']==0 else 5];assert r['io'][:len(owned['io'])-1]==owned['io'][:-1]
   assert r['io'][len(owned['io'])-1]==({k:v for k,v in owned['io'][-1].items()if k!='error'}|{'result':r['reply']})
 for z,o in [(rr[4],rr[5]),(rr[10],rr[11])]:
  assert all(z[k]==o[k] for k in ['clock','pathSha256','memorySha256','state','error','last','irqEvents','cop','linkRequestPulse','linkStateAtStop'])
  assert norm_io(z)==norm_io(o)
 r=rr[10];rows.append(dict(part=p,rom_sha256=j['rom'],strict_pulse_stop=barrier,latch_owned_stop=rr[4]['clock'],latch_retained_stop=r['clock'],advance_pulse_e=453,advance_retained_e=r['clock']-rr[4]['clock'],new_guard_pc=f"0x{r['last']['pc']:04X}",new_guard='PPROG 0x103B write 0x00 rejected',ready_timeout_polls=10,driver_replies=1,link_replies=0,output_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='SCOPED_PULSE_AND_RETAINED_PREFIX_PASS',roms=4,unique_rom_policy_reply_cases=48,cpu_runs_ab=96,node_processes=8,previous_strict_and_no_peer_cases_match=True,rows=rows),indent=2))
