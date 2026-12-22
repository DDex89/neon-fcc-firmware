from pathlib import Path
import json,hashlib,sys
D=Path(sys.argv[1]);P=Path(sys.argv[2]);rows=[]
for p in ['4874154','5007033','5269646','5269709']:
 a=(D/f'{p}-a.stdout.json').read_bytes();assert a==(D/f'{p}-b.stdout.json').read_bytes()
 for l in 'ab':assert (D/f'{p}-{l}.exit').read_text().strip()=='0' and not (D/f'{p}-{l}.stderr').read_bytes()
 j=json.loads(a);prev=json.loads((P/'stock'/f'{p}-a.stdout.json').read_bytes());assert j['rom']==prev['rom']
 assert len(j['runs'])==2
 for r,b in zip(j['runs'],prev['runs'][-2:]):
  assert {k:v for k,v in r.items() if k!='retryWitness'}==b
  w=r['retryWitness']
  polls=[e for e in w if e['p']==0x400 and e['kind']=='read' and e['pc'] in [0x16c1,0x16ba]]
  assert len(polls)==10 and all(e['result']&8 for e in polls)
  sts=next(e for e in w if e['p']==0x1029 and e['kind']=='read'); data=next(e for e in w if e['p']==0x102a and e['kind']=='read')
  assert sts['result']==0 and sts['after']['statusAt']==sts['clock']
  assert data['result']==r['reply'] and data['before']['statusAt']==data['after']['statusAt']==sts['clock']
  assert data['clock']==sts['clock']+4
  release=next(e for e in w if e['kind']=='write' and e['p']==0x403 and e['v']&1)
  assert release['clock']>data['clock'] and release['after']['statusAt']==sts['clock']
  spcr=next(e for e in w if e['p']==0x1028 and e['kind']=='write');assert spcr['v']==0x54 and spcr['before']['statusAt']==sts['clock'] and spcr['after']['statusAt'] is None
  assert spcr['clock']>release['clock']
  z=next(e for e in w if e['kind']=='write' and e['p']==0x103b);assert z['v']==0 and z['result'] is True and spcr['clock']<z['clock']
  end=w[-1];assert end['error']=='Error: Link strobe order' and end['clock']==r['clock']
  assert end['before']==end['after'] and end['before']['statusAt'] is None
  for e in w:
   for side in ['before','after']:
    s=e[side];assert not s['active'] and s['record']==-1 and s['phase']=='idle' and s['selected'] is None and s['owner'] is None and s['spiPending'] is None and not s['busy'] and s['used']=={'driver':1,'link':0} and s['receive']==r['reply']
  assert len(end['before']['request']['pulses'])==1 and end['before']['request']['stage']=='idle'
  if r['reply']==0:rows.append(dict(part=p,ready_high_polls=len(polls),spsr_e=sts['clock'],retained_spdr_e=data['clock'],release_e=release['clock'],spcr_rewrite_e=spcr['clock'],pprog_zero_e=z['clock'],second_strobe_e=end['clock'],stale_status_after_read=True,status_clear_on_spcr=True,second_guard_status_at=None,raw_ab_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='RETRY_STATE_DIAGNOSTIC_PASS',roms=4,unique_cases=8,cpu_runs_ab=16,exact_parent_projection=True,rows=rows),indent=2))
