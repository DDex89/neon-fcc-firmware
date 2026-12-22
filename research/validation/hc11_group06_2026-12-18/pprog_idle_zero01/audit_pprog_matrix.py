"""Audit actual CPU prefixes; prior directory from parent pulse evidence ZIP."""
from pathlib import Path
import sys,json,hashlib
D=Path(sys.argv[1]); P=Path(sys.argv[2]); rows=[]
def digest(b): return hashlib.sha256(b).hexdigest()
def norm_io(r):
 return [{**e,'result':'reply'} if e['p']==0x102a and e['kind']=='read' and 'result' in e else e for e in r['io']]
def projection(r):
 return {k:v for k,v in r.items() if k not in ['pprogWritePolicy','storageAtStop']}
for part in ['4874154','5007033','5269646','5269709']:
 a=(D/'stock'/f'{part}-a.stdout.json').read_bytes(); assert a==(D/'stock'/f'{part}-b.stdout.json').read_bytes()
 for l in 'ab': assert (D/'stock'/f'{part}-{l}.exit').read_text().strip()=='0' and not (D/'stock'/f'{part}-{l}.stderr').read_bytes()
 pb=(P/'stock'/f'{part}-a.stdout.json').read_bytes(); assert pb==(P/'stock'/f'{part}-b.stdout.json').read_bytes()
 j=json.loads(a); old=json.loads(pb); assert j['rom']==old['rom']; rr=j['runs']; prev=old['runs']; assert len(rr)==24 and len(prev)==12
 assert [(r['pprogWritePolicy'],r['spiReadPolicy'],r['linkRequestPulsePolicy'],r['reply']) for r in rr]==[(g,s,p,v) for g in ['reject','idle-zero'] for s in ['owned','retained'] for p in ['reject','latch-only'] for v in [None,0,255]]
 for i,b in enumerate(prev):
  assert projection(rr[i])==b,(part,i,'strict prior')
  assert 'pprogIdleZero' not in rr[i]['storageAtStop']
  if i<10:
   assert projection(rr[i+12])==b,(part,i,'unreached opt-in')
   assert rr[i+12]['storageAtStop']['pprogIdleZero']==dict(zeroWrites=0,lastZeroAt=None)
   assert {k:v for k,v in rr[i+12]['storageAtStop'].items() if k!='pprogIdleZero'}==rr[i]['storageAtStop']
  else:
   r=rr[i+12]; s=r['storageAtStop']; o=rr[i]['storageAtStop']
   assert s['pprogIdleZero']==dict(zeroWrites=1,lastZeroAt=b['clock'])
   assert s['pending'] is None and s['last'] is None and not s['retired']
   assert {k:v for k,v in s['map'].items() if k!='now'}=={k:v for k,v in o['map'].items() if k!='now'}
   assert r['io'][:len(b['io'])-1]==b['io'][:-1]
   expected={k:v for k,v in b['io'][-1].items() if k!='error'}|{'result':True}
   assert b['last']['p']==0x103b and b['last']['v']==0 and r['io'][len(b['io'])-1]==expected
   assert [e for e in r['io'] if e['kind']=='write' and e['p']==0x103b]==[expected]
   assert s['now']==s['map']['now']==r['routerClock']==r['clock'] and r['eepromUnchanged']
   assert r['cop']['event'] is None and r['cop']['services']==b['cop']['services']
   assert r['irq']==2 and r['irqEvents'][:1]==b['irqEvents'] and r['irqEvents'][1]['vector']==0xffe8
   assert r['last']==dict(kind='write',p=0x402,v=0x8b,pc=0x12bd,clock=r['clock'])
   assert r['error']=='Error: Link strobe order' and len(r['strobeEvents'])==3
   assert r['strobeEvents'][:2]==b['strobeEvents'] and r['linkRequestPulse']==b['linkRequestPulse']
   assert r['linkStateAtStop']==b['linkStateAtStop'] and r['spiAtStop']['used']==dict(driver=1,link=0)
   assert r['spiAtStop']['owner'] is None and r['spiAtStop']['selected'] is None and r['spiAtStop']['spi']['pending'] is None
   assert [e['result'] for e in r['io'] if e['kind']=='read' and e['p']==0x102a]==[r['reply']]*2
   assert [(e['p'],e['v'])for e in r['io'] if e['kind']=='write' and e['p']==0x102a]==[(0x102a,0xeb)]
   assert r['clock']>b['clock']
 x,y=rr[-2:]; assert norm_io(x)==norm_io(y)
 for k in ['clock','pathSha256','memorySha256','state','error','last','irqEvents','cop','linkRequestPulse','linkStateAtStop','storageAtStop']: assert x[k]==y[k],(part,k)
 rows.append(dict(part=part,rom_sha256=j['rom'],pprog_guard_e=rr[10]['clock'],pprog_accepted_e=x['storageAtStop']['pprogIdleZero']['lastZeroAt'],second_link_pulse_guard_e=x['clock'],advance_e=x['clock']-rr[10]['clock'],irq_count=x['irq'],bprot_mask=x['storageAtStop']['map']['mask'],eeprom_unchanged=x['eepromUnchanged'],prior_raw_sha256=digest(pb),raw_ab_sha256=digest(a)))
print(json.dumps(dict(status='SCOPED_PPROG_IDLE_ZERO_PASS',roms=4,unique_cases=96,cpu_runs_ab=192,processes=8,strict_prior_exact=48,unreached_optin_exact=40,advanced_optin=8,rows=rows),indent=2))
