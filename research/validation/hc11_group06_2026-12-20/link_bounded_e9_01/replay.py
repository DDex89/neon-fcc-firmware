import hashlib,subprocess,json,concurrent.futures as cf,sys
from pathlib import Path
D=Path('evidence');T=Path('work/tools');P=Path('retry2_evidence')
parts=['4874154','5007033','5269646','5269709']
def run(item):
 path,args=item
 r=subprocess.run(['node',str(T/path),*args],capture_output=True)
 if r.returncode or r.stderr:raise RuntimeError((path,args,r.stderr[:600]))
 h=hashlib.sha256(r.stdout).hexdigest()
 if not args:
  matches=[p for p in P.glob('*.stdout.json') if p.read_bytes()==r.stdout]
  assert matches,(path,h)
  dest=D/(path+'.out')
 else:dest=D/(path+'.'+args[1]+'.'+args[2]+'.json')
 dest.write_bytes(r.stdout);print(dest,h[:10],flush=True)
 return dict(path=path,args=args,sha256=h,exit=r.returncode,stderr=len(r.stderr),prior=matches[0].name if not args else None)
mode=sys.argv[1]
if mode=='tests':tasks=[(p.name,[])for p in sorted(T.glob('test*.mjs')) if '20261220' not in p.name]
else:tasks=[('probe_hc11e_link_'+mode+'_20261220.mjs',[f'roms/{p}.bin',p,l])for l in 'ab' for p in parts]
with cf.ThreadPoolExecutor(max_workers=3) as pool:res=list(pool.map(run,tasks))
if mode!='tests':assert [i['sha256']for i in res[:4]]==[i['sha256']for i in res[4:]]
(D/(mode+'.json')).write_text(json.dumps(res,indent=2))
