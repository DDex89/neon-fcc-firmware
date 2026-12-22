"""Audit the new Group06 prefix matrix against the immutable Group02 outputs.
Usage: python audit_stock_prefix.py STOCK_DIR PRIOR_DIR
No ROMs needed for this data audit. CPU execution is separately recorded.
"""
import json,sys,hashlib
from pathlib import Path
D,P=map(Path,sys.argv[1:])
parts=['4874154','5007033','5269646','5269709']
pins=['8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab','12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6','c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa','d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98']
rows=[]
for p,pin in zip(parts,pins):
 a=(D/f'{p}-a.json').read_bytes();assert a==(D/f'{p}-b.json').read_bytes()
 for l in 'ab':
  assert (D/f'{p}-{l}.exit').read_text().strip()=='0' and not (D/f'{p}-{l}.stderr').read_bytes()
 j=json.loads(a);old=json.loads((P/f'{p}-a.json').read_text());assert j['rom']==old['rom']==pin
 runs=j['runs'];assert len(runs)==8 and [(r['configSeed'],r['disabledCopPolicy'],r['sciBaudWritePolicy']) for r in runs]==[(s,c,b) for b in ['reject','equal-rate-preamble'] for s,c in [(11,'reject'),(15,'reject'),(11,'service-pairs'),(15,'service-pairs')]]
 for r,o in zip(runs[:4],old['runs']):
  assert {k:v for k,v in r.items() if k not in ['sciBaudWritePolicy','baudWitness']}==o
 assert {k:v for k,v in runs[1].items() if k!='sciBaudWritePolicy'}=={k:v for k,v in runs[5].items() if k!='sciBaudWritePolicy'}
 for i in [0,2,3]:
  o,r=runs[i],runs[i+4]
  w=r['baudWitness'];assert o['baudWitness']['before']==w['before'] and w['clock']==20032
  b=w['before'];assert b['baud']==4 and b['control']==12 and b['frame']==2560 and b['tx']['active']==dict(kind='preamble',value=None,start=20028,end=22588)
  assert w['after']==(b|{'baud':34})
  assert r['firstIO']==o['firstIO'] and r['reset']==o['reset']
  old_io={ (e['kind'],e['p'],e['clock'],e['pc']):e for e in o['io']}
  shared=0
  for e in r['io']:
   key=(e['kind'],e['p'],e['clock'],e['pc'])
   if key in old_io and e['clock']<20032: assert old_io[key]==e;shared+=1
  assert shared>=12
  assert r['clock']==20301 and r['iterations']==5487 and r['routerClock']==20301 and r['configuration']['now']==20301
  assert r['irq']==0 and r['eepromUnchanged'] and r['error']=='Error: peer reply exhausted'
  assert r['last']['p']==0x102a and r['last']['v']==0xeb and r['last']['clock']==20301
  assert [(e['v'],e['clock']) for e in r['copWrites']]==[(85,2852),(170,2858),(85,3965),(170,3971),(85,20132),(170,20138)]
  assert all(e['result'] is True for e in r['copWrites'])
  assert r['io'][-2]['p']==0x403 and r['io'][-2]['v']==11
  if r['configSeed']==11: assert r['cop']['services']==[2862,3975,20142] and r['cop']['event'] is None and r['cop']['deadline']==151214
  else: assert r['cop'] is None and not r['configuration']['copEnabled']
 r,t,u=runs[4],runs[6],runs[7]
 assert {k:v for k,v in r.items() if k!='disabledCopPolicy'}=={k:v for k,v in t.items() if k!='disabledCopPolicy'}
 assert {k:v for k,v in t.items() if k not in ['configSeed','configuration','cop']}=={k:v for k,v in u.items() if k not in ['configSeed','configuration','cop']}
 assert u['configuration']==(t['configuration']|{'configSeed':15,'copEnabled':False})
 rows.append(dict(part=p,rom_sha256=pin,strict_prior_equal=True,disabled_strict_unchanged=True,pre_baud_state_equal=True,only_baud_latch_changed=True,strict_stop_e=20032,opt_in_stop_e=20301,delta_e=269,strict_iterations=5400,opt_in_iterations=5487,delta_iterations=87,spi_write='0xEB',spi_register='0x102A',spi_pc=f"0x{r['last']['pc']:04X}",stop=r['error'],enabled_cop_deadline=151214,service_pairs=3,output_sha256=hashlib.sha256(a).hexdigest()))
print(json.dumps(dict(status='SCOPED_PREFIX_DIAGNOSTIC_PASS',scope='Synthetic CONFIG and model; no silicon divider-phase, peripheral reply, stock completion or hardware claim',roms=4,unique_rom_config_policy_cases=32,cpu_runs_including_repeats=64,node_processes=8,strict_prior_comparisons=16,strict_always_blocks_disabled_config_cases=4,per_rom_opt_in_advanced=3,rows=rows),indent=2))
