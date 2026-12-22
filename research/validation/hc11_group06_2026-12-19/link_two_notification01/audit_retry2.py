from pathlib import Path
import json,hashlib,sys
D=Path(sys.argv[1]);P=Path(sys.argv[2]);W=Path(sys.argv[3]);rows=[]
def digest(x):return hashlib.sha256(x).hexdigest()
def strip(r,new=False):
 r={k:v for k,v in r.items() if k!='linkRetryRecovery'}
 if new:r['linkRequestPulsePolicy']='latch-only'
 return r
for part in ['4874154','5007033','5269646','5269709']:
 raw=(D/'stock'/f'{part}-a.stdout.json').read_bytes();assert raw==(D/'stock'/f'{part}-b.stdout.json').read_bytes()
 for l in 'ab':assert (D/'stock'/f'{part}-{l}.exit').read_text().strip()=='0' and not (D/'stock'/f'{part}-{l}.stderr').read_bytes()
 prior_raw=(P/'stock'/f'{part}-a.stdout.json').read_bytes()
 j=json.loads(raw);prior=json.loads(prior_raw);w=json.loads((W/f'{part}-a.stdout.json').read_text());assert j['rom']==prior['rom']==w['rom']
 old={(x['pprogWritePolicy'],x['spiReadPolicy'],x['linkRequestPulsePolicy'],x['reply']):x for x in prior['runs']}
 rr=j['runs'];assert len(rr)==36
 assert [(x['pprogWritePolicy'],x['spiReadPolicy'],x['linkRequestPulsePolicy'],x['reply']) for x in rr]==[(g,s,p,v) for g in ['reject','idle-zero']for s in ['owned','retained']for p in ['reject','latch-only','latch-two-timeout']for v in [None,0,255]]
 advanced=[]
 for r in rr:
  key=(r['pprogWritePolicy'],r['spiReadPolicy'],r['linkRequestPulsePolicy'],r['reply'])
  if key[2]!='latch-two-timeout':
   assert r['linkRetryRecovery'] is None and strip(r)==old[key];continue
  base=old[(key[0],key[1],'latch-only',key[3])]
  if key[0]!='idle-zero' or key[1]!='retained' or key[3] is None:
   assert strip(r,True)==base,(part,key)
   if key[3] is None:assert r['linkRetryRecovery'] is None
   elif key[1]=='owned':assert r['linkRetryRecovery']['stage']=='invalid'
   else:assert r['linkRetryRecovery']['stage']=='eligible'
   continue
  advanced.append(r)
  wit=next(x['retryWitness'] for x in w['runs'] if x['reply']==r['reply'])
  rec=r['linkRetryRecovery'];assert rec['stage']=='consumed' and rec['retained']==r['reply']
  assert rec['polls']==[e['clock']for e in wit if e['kind']=='read' and e['p']==0x400 and e['pc'] in [0x16c1,0x16ba]]
  for field,addr,kind in [('statusAt',0x1029,'read'),('dataAt',0x102a,'read'),('releaseAt',0x403,'write'),('spcrAt',0x1028,'write')]:
   assert rec[field]==next(e['clock']for e in wit if e['p']==addr and e['kind']==kind)
  assert r['io'][:len(base['io'])-1]==base['io'][:-1]
  assert r['io'][len(base['io'])-1]==({k:v for k,v in base['io'][-1].items() if k!='error'}|{'result':True})
  pulses=r['linkRequestPulse']['pulses'];e=base['clock'];assert len(pulses)==2 and pulses[0]==base['linkRequestPulse']['pulses'][0]
  assert pulses[1]==dict(requestAt=e-16,readyLatchAt=e-8,riseAt=e,fallAt=e+8)
  assert r['strobeEvents'][:3]==base['strobeEvents'] and len(r['strobeEvents'])==5
  assert r['last']==dict(kind='write',p=0x402,v=0x8b,pc=0x12bd,clock=r['clock']) and r['error']=='Error: Link strobe order'
  assert r['irq']==3 and r['irqEvents'][:2]==base['irqEvents'] and r['irqEvents'][2]['vector']==0xffe8
  assert r['linkStateAtStop']==base['linkStateAtStop']==dict(active=False,record=-1,phase='idle',events=[],discards=[])
  assert r['spiAtStop']['used']==dict(driver=1,link=0) and r['spiAtStop']['owner'] is None and r['spiAtStop']['selected'] is None and r['spiAtStop']['spi']['pending'] is None
  assert r['spiAtStop']['history']==base['spiAtStop']['history']
  assert [x['result']for x in r['io']if x['p']==0x102a and x['kind']=='read']==[r['reply']]*3
  assert [(x['p'],x['v'])for x in r['io']if x['p']==0x102a and x['kind']=='write']==[(0x102a,0xeb)]
  after=[x for x in r['io']if x['p']==0x400 and x['kind']=='read' and x['pc'] in [0x16c1,0x16ba] and x['clock']>pulses[1]['fallAt']];assert len(after)==10 and all(x['result']&8 for x in after)
  assert r['eepromUnchanged'] and r['storageAtStop']['pprogIdleZero']==base['storageAtStop']['pprogIdleZero']
  assert r['cop']['event'] is None
  assert {k:v for k,v in r['storageAtStop']['map'].items() if k!='now'}=={k:v for k,v in base['storageAtStop']['map'].items() if k!='now'}
  assert r['routerClock']==r['storageAtStop']['now']==r['clock']
 assert len(advanced)==2
 x,y=advanced
 def norm(r):
  q=json.loads(json.dumps(r));q['reply']='reply';q['linkRetryRecovery']['retained']='reply';q['spiAtStop']['spi']['transport']['receive']='reply'
  for f in ['io','firstIO']:
   for ee in q[f]:
    if ee['p']==0x102a and ee['kind']=='read':ee['result']='reply'
  for z in q['spiAtStop']['history']:
   if z['kind']=='read' and z['peer']=='driver':z['value']='reply'
  return q
 assert norm(x)==norm(y)
 e=x['linkRequestPulse']['pulses'][1]['riseAt']
 rows.append(dict(part=part,rom_sha256=j['rom'],second_strobe_e=e,third_strobe_e=x['clock'],advance_e=x['clock']-e,irq=x['irq'],second_ready_high_polls=10,eeprom_unchanged=True,raw_ab_sha256=digest(raw),prior_raw_sha256=digest(prior_raw)))
print(json.dumps(dict(status='SCOPED_TWO_NOTIFICATION_MATRIX_PASS',roms=4,unique_cases=144,cpu_runs_ab=288,prior_exact=96,new_unadvanced_exact=40,advanced_optin=8,rows=rows),indent=2))
