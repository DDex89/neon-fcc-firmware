import copy, json, pathlib, sys, tempfile, zipfile, warnings
import verify_hc11_native_evidence as v
root=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path.home() / 'Downloads'
expected={
'06_HC11_NATIVE_ADC_SLOT_20261215_064530_078386.zip':'5270f9224e37512794e570bb992e5bb95a499e544cc9f9e3754227a4fef201ea',
'06_HC11_NATIVE_ADC_OPTIONAL_SLOT_20261215_070525_653646.zip':'cb47334ad68dc60da2c97dab59e5b4c0b0dc1916c82f4e84910213b7af54cb87',
'06_HC11_NATIVE_ADC_REGRESSION_20261215_074657_049386.zip':'dbc1fe68c0066662f515ee48760be8629305f510e377409bbf3d2490a1752e21'}
positives=[v.verify(root/n,h) for n,h in expected.items()]
base=root/list(expected)[-1]
with zipfile.ZipFile(base) as z: orig={n:z.read(n) for n in z.namelist()}
def j(d): return json.dumps(d).encode()
def update_record(d,fn):
 top=json.loads(d['result.json']); rec=top['suites']['cpu']; fn(rec); d['result.json']=j(top); d['cpu/result.json']=j(rec)
def forged(d):
 for label in ('a','b'): d[f'cpu/{label}.stdout.json']=b'{"changed":true}\n'
 update_record(d,lambda rec:[r.update(stdout_sha256=v.sha256(d['cpu/a.stdout.json'])) for r in rec['runs'].values()])
def wrong_plan(d):
 p=json.loads(d['regression-plan.json']);p['sources'][next(iter(p['sources']))]='0'*40;d['regression-plan.json']=j(p)
def wrong_ref(d):
 for n in ('a.stdout.json','b.stdout.json','expected-host.json'): d['cpu/'+n]=b'{"changed":true}\n'
 update_record(d,lambda rec:[r.update(stdout_sha256=v.sha256(d['cpu/a.stdout.json'])) for r in rec['runs'].values()])
controls=[('member_tamper',lambda d:d.update({'cpu/a.stdout.json':b'{}'}),False),('forged_ab',forged,True),('forged_reference',wrong_ref,True),('stderr_nonempty',lambda d:d.update({'cpu/a.stderr.log':b'error'}),True),('nonzero_exit',lambda d:update_record(d,lambda r:r['runs']['a'].update(exit=1)),True),('suite_record_mismatch',lambda d:d.update({'cpu/result.json':b'{}'}),True),('source_inventory_missing',lambda d:d.update({'source-sha256.txt':b'\n'.join(d['source-sha256.txt'].splitlines()[1:])+b'\n'}),True),('plan_source_mismatch',wrong_plan,True),('unrecognized_member',lambda d:d.update({'unrecognized.txt':b'x'}),True),('traversal_name',lambda d:d.update({'../outside.txt':b'x'}),True),('uncovered_member',lambda d:d.update({'unrecognized.txt':b'x'}),False),('missing_member',lambda d:d.pop('cpu/a.stderr.log'),True)]
results=[]
with tempfile.TemporaryDirectory() as temp:
 p=pathlib.Path(temp)/'control.zip'
 for name,mutate,refresh in controls:
  d=copy.copy(orig);mutate(d)
  if refresh: d['SHA256SUMS.txt']=''.join(v.sha256(d[n])+'  '+n+'\n' for n in sorted(d) if n!='SHA256SUMS.txt').encode()
  with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z:
   for n,b in d.items():z.writestr(n,b)
  try:v.verify(p);raise AssertionError(name+' accepted')
  except (ValueError,KeyError) as e:results.append({'name':name,'rejected':True,'reason':str(e)})
 with warnings.catch_warnings():
  warnings.simplefilter('ignore');
  with zipfile.ZipFile(p,'w') as z:
   for n,b in orig.items():z.writestr(n,b)
   z.writestr('result.json',orig['result.json'])
 try:v.verify(p);raise AssertionError('duplicate accepted')
 except ValueError as e:results.append({'name':'duplicate_member','rejected':True,'reason':str(e)})
 try:v.verify(base,'0'*64);raise AssertionError('wrong external digest accepted')
 except ValueError as e:results.append({'name':'wrong_external_digest','rejected':True,'reason':str(e)})
print(json.dumps({'positive':positives,'negative':results,'summary':{'positive_pass':len(positives),'negative_rejected':len(results),'recorded_processes':sum(x['recorded_processes'] for x in positives),'archive_members':sum(x['members'] for x in positives),'member_hashes':sum(x['member_hashes'] for x in positives)}},indent=2))
