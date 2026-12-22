from pathlib import Path
import json,hashlib,sys
D=Path(sys.argv[1]);rows=[]
for p in ['4874154','5007033','5269646','5269709']:
 a=(D/'sweep'/f'{p}-a.stdout.json').read_bytes();assert a==(D/'sweep'/f'{p}-b.stdout.json').read_bytes()
 for l in 'ab':assert (D/'sweep'/f'{p}-{l}.exit').read_text().strip()=='0' and not (D/'sweep'/f'{p}-{l}.stderr').read_bytes()
 j=json.loads(a);m=json.loads((D/'stock'/f'{p}-a.stdout.json').read_bytes());assert j['rom']==m['rom']
 z,o=m['runs'][-2:];assert j['reference']=={k:v for k,v in z.items() if k!='memorySha256'}
 r=j['rows'];assert [x['reply']for x in r]==list(range(256))
 assert all(x['memoryEqual'] and x['readCount']==3 for x in r)
 assert all(x['clock']==z['clock'] and x['memorySha256']==z['memorySha256'] and x['pathSha256']==z['pathSha256'] and x['error']==z['error'] and x['last']==z['last'] for x in r)
 assert len({x['normalizedResultSha256']for x in r})==1
 assert r[-1]['memorySha256']==o['memorySha256']
 rows.append(dict(part=p,rom_sha256=j['rom'],values=256,third_guard_e=z['clock'],memory_sha256=z['memorySha256'],normalized_result_sha256=r[0]['normalizedResultSha256'],raw_ab_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='FULL_FIRST_REPLY_DOMAIN_PASS',roms=4,unique_cases=1024,cpu_runs_ab=2048,repeat_processes=8,exact_full_memory_compare=True,rows=rows),indent=2))
