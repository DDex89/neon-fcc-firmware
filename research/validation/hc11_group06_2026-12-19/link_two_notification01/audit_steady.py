from pathlib import Path
import json,hashlib,sys
D=Path(sys.argv[1]);rows=[]
for part in ['4874154','5007033','5269646','5269709']:
 a=(D/'steady'/f'{part}-a.stdout.json').read_bytes();assert a==(D/'steady'/f'{part}-b.stdout.json').read_bytes()
 for l in 'ab':assert (D/'steady'/f'{part}-{l}.exit').read_text().strip()=='0' and not (D/'steady'/f'{part}-{l}.stderr').read_bytes()
 j=json.loads(a);p=json.loads((D/'stock'/f'{part}-a.stdout.json').read_bytes());assert j['rom']==p['rom']
 assert len(j['runs'])==2
 for r,b in zip(j['runs'],p['runs'][-2:]):
  assert {k:v for k,v in r.items() if k!='retryWitness'}==b
  w=r['retryWitness'];polls=[e for e in w if e['p']==0x400 and e['kind']=='read' and e['pc'] in [0x16c1,0x16ba]]
  assert len(polls)==10 and all(e['result']&8 for e in polls)
  sts=next(e for e in w if e['p']==0x1029 and e['kind']=='read');data=next(e for e in w if e['p']==0x102a and e['kind']=='read')
  assert sts['result']==0 and sts['after']['statusAt']==sts['clock'] and data['result']==r['reply']
  assert data['clock']==sts['clock']+4 and data['before']['statusAt']==data['after']['statusAt']==sts['clock']
  release=next(e for e in w if e['p']==0x403 and e['kind']=='write' and e['v']&1)
  assert release['clock']>data['clock'] and release['after']['statusAt']==sts['clock']
  assert not any(e['p']==0x1028 and e['kind']=='write' for e in w)
  end=w[-1];assert end['error']=='Error: Link strobe order' and end['clock']==r['clock'] and end['before']==end['after'] and end['before']['statusAt']==sts['clock']
  for e in w:
   for side in ['before','after']:
    s=e[side];assert not s['active'] and s['record']==-1 and s['phase']=='idle' and s['selected'] is None and s['owner'] is None and s['spiPending'] is None and not s['busy'] and s['used']=={'driver':1,'link':0} and s['receive']==r['reply']
  if r['reply']==0:rows.append(dict(part=part,spsr_e=sts['clock'],retained_spdr_e=data['clock'],release_e=release['clock'],third_strobe_e=end['clock'],spcr_rewrite=False,status_at_third_strobe=sts['clock'],raw_ab_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='STEADY_STATE_TRANSITION_WITNESS_PASS',roms=4,unique_cases=8,cpu_runs_ab=16,exact_candidate_projection=True,rows=rows),indent=2))
