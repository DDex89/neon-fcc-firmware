from pathlib import Path
import json,hashlib,sys
D=Path('evidence');P=Path('retry2_evidence')
prior=['a122a1805425cd1a2aab7177c1f1121f7575db8538ee73f1aab1cc804ca4b847','0de1d3023fd9b6b5b66f881a1ab8c027dae1159dbc9f44395f2292faa5da7549','e17e5c265889f87aa7d2b8f99f3845808f93f3c2e5f7c5f4ab480f464d960fde','2c3c4029d5d773d3d9a8182c4d32ea6c1e799c6ee2ad4ebc2c2b2130b2295f7a']
rows=[]
def read(mode):
 a,b=[(D/f'probe_hc11e_link_{mode}_20261220.mjs.{part}.{l}.json').read_bytes() for l in 'ab'];assert a==b
 if mode=='retry_three':assert hashlib.sha256(a).hexdigest()==identity
 j=json.loads(a);assert j['rom']==old['rom'];return j
for part,identity in zip(['4874154','5007033','5269646','5269709'],prior):
 old=json.load(open(P/'stock'/f'{part}-a.stdout.json'))
 m=read('retry_three')['runs'];assert len(m)==48
 assert [{k:v for k,v in r.items() if k!='linkSteadyRecovery'}for r in m if r['linkRequestPulsePolicy']!='latch-three-timeout']==old['runs']
 b=read('bounded')['runs'];assert len(b)==16
 for i,r in enumerate(b):
  t=r['timeoutTrace'];n=len(r['linkRequestPulse']['pulses']);limit=t['limit']
  assert limit==[3,4,5,6,7,8,32,64][i//2] and r['reply']==[0,255][i%2]
  assert n==min(limit,5 if part=='5007033' else 7)
  assert len(t['completed'])==n-1
  for a,x in enumerate(t['completed']):
   assert x['stage']=='consumed' and len(x['polls'])==10 and x['polls']==sorted(set(x['polls']))
   assert x['fallAt']<x['readyArmAt']<x['polls'][0] and x['polls'][-1]<x['statusAt']<x['dataAt']<x['releaseAt']
   assert x['retained']==r['reply'] and x['releaseAt']<r['linkRequestPulse']['pulses'][a+1]['requestAt']
   if not a:assert x['spcrAt']>x['releaseAt']
   else:
    assert x['statusConsumedAt']==x['dataAt'] and x['spcrAt'] is None
    assert (x['adcRiseAt'] is not None)==(a%2==1)
  assert r['eepromUnchanged'] and r['cop']['event'] is None and r['spiAtStop']['used']==dict(driver=1,link=0)
  assert r['storageAtStop']['pprogIdleZero']['zeroWrites']==1
  assert [x['v'] for x in r['counter']]==[0]+[256-i for i in range(1,n+1)]
  assert r['irq']==len(r['irqEvents']) and all(e['vector']==0xffe8 for e in r['irqEvents'])
  if limit==3:
   for k in ['clock','memorySha256','pathSha256','io','state','linkRequestPulse','linkSteadyRecovery']:assert r[k]==m[-2+i][k]
  if n<limit or limit>=(5 if part=='5007033' else 7):
   assert r['error']=='Error: peer reply exhausted' and r['last']['p']==0x102a and r['last']['v']==0xe9
   assert r['tx'][-1]['selected']=='driver' and not r['tx'][-1]['busy'] and r['tx'][-1]['owner'] is None and r['tx'][-1]['pending'] is None
   for k in ['clock','memorySha256','pathSha256','state','counter','last']:assert r[k]==b[-2][k],(part,k)
  else:assert r['error']=='Error: Link strobe order' and r['last']['pc']==0x12bd
 s=read('second_byte')['runs'];assert len(s)==11 and {k:v for k,v in s[0].items() if k!='second'}==b[10]
 assert len({r['memorySha256']for r in s[1:]})==10
 for r in s[1:]:
  assert r['eepromUnchanged'] and r['cop']['event'] is None and r['spiAtStop']['used']==dict(driver=2,link=0)
  assert r['spiAtStop']['history'][-1]['value']==r['second'] and r['error']=='Error: Link strobe order'
  assert r['pathSha256']==s[1+(r['second']&1)]['pathSha256']
 sl=read('byte_slice');assert sl['split']==32 and len(sl['rows'])==256
 for i,x in enumerate(sl['rows']):assert x['value']==x['stored']==i and x['parity']==(i&1)
 for i,x in enumerate(sl['full']):assert x['hash']==s[1+i]['pathSha256'] and x['stored']==x['b']
 row=dict(part=part,rom=old['rom'],previous_e=m[-2]['clock'],driver_e=b[-2]['clock'],driver_pc=hex(b[-2]['last']['pc']),pulses=n,counter=hex(b[-2]['counter'][-1]['v']),branch_pc=hex(sl['full'][0]['path'][31]),even_pc=hex(sl['rows'][0]['branch']),odd_pc=hex(sl['rows'][1]['branch']),second_endpoint_e=[r['clock'] for r in s[1:3]])
 if 'full' in sys.argv:
  sw=read('retry_three_sweep');assert sw['reference']=={k:v for k,v in m[-2].items() if k!='memorySha256'}
  a=sw['rows'];assert len(a)==256 and len({x['normalizedResultSha256'] for x in a})==1
  assert all(x['reply']==i and x['memoryEqual'] and x['readCount']==4 and x['pathSha256']==m[-2]['pathSha256'] for i,x in enumerate(a))
  row['third_mode_first_byte_sweep']=256
 rows.append(row);print(row,flush=True)
(D/'audit.json').write_text(json.dumps(rows,indent=2))
