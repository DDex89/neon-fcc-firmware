import sys, json, hashlib, zipfile, tempfile, pathlib, shutil
archive_root=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path.home()/'Downloads'
import verify_hc11_published_evidence as v
import verify_hc11_native_evidence as a
expected={
'06_HC11_NATIVE_ADC_SLOT_20261215_064530_078386.zip':'5270f9224e37512794e570bb992e5bb95a499e544cc9f9e3754227a4fef201ea',
'06_HC11_NATIVE_ADC_OPTIONAL_SLOT_20261215_070525_653646.zip':'cb47334ad68dc60da2c97dab59e5b4c0b0dc1916c82f4e84910213b7af54cb87',
'06_HC11_NATIVE_ADC_REGRESSION_20261215_074657_049386.zip':'dbc1fe68c0066662f515ee48760be8629305f510e377409bbf3d2490a1752e21'}
pos=[];neg=[]
with tempfile.TemporaryDirectory() as t:
 root=pathlib.Path(t)/'evidence'
 for name, sha in expected.items():
  p=archive_root/name
  a.verify(p,sha)
  if root.exists(): shutil.rmtree(root)
  with zipfile.ZipFile(p) as z:
   raw={n:z.read(n) for n in z.namelist()}
  root.mkdir()
  for n,b in raw.items():
   f=root/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
  pin=hashlib.sha256(''.join(a.git_blob(raw[n])+'  '+n+'\n' for n in sorted(raw)).encode()).hexdigest()
  r=v.verify_directory(root,pin)
  pos.append({'archive':name,'members':r['members'],'digest':pin,'status':r['status']})
 assert pin=='6389c5a92353948f2818291f36c8c93c8a7ee2195262ff3ddfa37966bcb4227d'
 def reject(name, fn):
  try: fn()
  except (ValueError,OSError,KeyError) as e: neg.append({'name':name,'rejected':True,'reason':str(e)})
  else: raise AssertionError(name+' accepted')
 reject('wrong_pin',lambda:v.verify_directory(root,'0'*64))
 reject('invalid_pin',lambda:v.verify_directory(root,'invalid'))
 p=root/'cpu/a.stdout.json';orig=p.read_bytes();p.write_bytes(b'{}\n')
 reject('changed_member',lambda:v.verify_directory(root,pin));p.write_bytes(orig)
 p.unlink();reject('missing_member',lambda:v.verify_directory(root,pin));p.write_bytes(orig)
 extra=root/'unexpected.txt';extra.write_bytes(b'extra');reject('extra_member',lambda:v.verify_directory(root,pin));extra.unlink()
 link=root/'linked';link.symlink_to(root/'cpu',target_is_directory=True);reject('directory_symlink',lambda:v.verify_directory(root,pin));link.unlink()
 link.symlink_to(p);reject('file_symlink',lambda:v.verify_directory(root,pin));link.unlink()
 # A changed member tree with a freshly calculated pin still fails the internal checks.
 p.write_bytes(b'{}\n'); raw2=dict(raw);raw2['cpu/a.stdout.json']=b'{}\n';pin2=hashlib.sha256(''.join(a.git_blob(raw2[n])+'  '+n+'\n' for n in sorted(raw2)).encode()).hexdigest()
 reject('new_pin_but_inconsistent_payload',lambda:v.verify_directory(root,pin2));p.write_bytes(orig)
 assert v.verify_directory(root,pin)['status']=='PINNED_MEMBER_CONSISTENCY_PASS'
print(json.dumps({'positive':pos,'negative':neg,'summary':{'positive_pass':len(pos),'negative_rejected':len(neg),'members':sum(x['members'] for x in pos)}},indent=2))
