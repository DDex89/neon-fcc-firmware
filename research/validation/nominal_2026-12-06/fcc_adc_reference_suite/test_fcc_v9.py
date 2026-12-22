#!/usr/bin/env python3
"""Offline regression of the FCC V9 observation partition; source archive untouched."""
import argparse
import copy
import json
from pathlib import Path
import tempfile
import zipfile
from audit_fcc_v9 import audit, audit_row, partition, require


def run(path):
    checks=[]
    def check(name, ok):
        require(ok,name)
        checks.append(name)
    def reject(name, fn, expected):
        try:
            fn()
        except ValueError as e:
            check(name,expected in str(e))
        else:
            raise AssertionError(name+' accepted')
    result=audit(path)
    a,b=result['rows']
    check('complete historical accounting', [r['mainSnapshots'] for r in (a,b)]==[312,312] and [r['rpmSuffixMatches'] for r in (a,b)]==[309,309])
    check('ADC partition counts', [r['partitions']['adcCompletions']['inside'] for r in (a,b)]==[3860,3865])
    check('short interval retained', a['shortestObservedInterval']['cycles']==710 and a['shortestObservedInterval']['adcCompletions']==1)
    check('scope not promoted', not result['physicalQualified'] and not result['lifecycleQualified'] and result['newNativeExecutions']==result['additiveGlobalCoverage']==0)
    p,c=partition([10,20,30],[1,10,19,20,29,30,31])
    check('half-open boundary ties', c==[2,2] and p['beforeFirst']==1 and p['atOrAfterLast']==2 and p['boundaryTies']==3)
    with zipfile.ZipFile(path) as z:
        row=json.loads(z.read('results.json'))['rows'][0]
    mutations=[('reordered sensor clock','sensor clocks',lambda r:r['sensorSamples'].reverse()),
        ('missing RPM snapshot','RPM is not the sensor clock suffix',lambda r:r['rpmSamples'].pop(5)),
        ('changed loop duration','loop interval mismatch',lambda r:r['loopCycles'].__setitem__(1,0)),
        ('missing ADC completion','ADC counts mismatch',lambda r:r['adcTimeline'].pop()),
        ('changed phase label','phase label mismatch',lambda r:r['phaseTimeline'][0].__setitem__('expected',999))]
    for name,expected,mutate in mutations:
        bad=copy.deepcopy(row);mutate(bad)
        reject(name,lambda:audit_row(bad),expected)
    with tempfile.TemporaryDirectory() as d:
        bad=Path(d)/'bad.zip';bad.write_bytes(path.read_bytes()[:-1])
        reject('altered archive rejected',lambda:audit(bad),'unexpected original SHA-256')
    check('original result reproduced',audit(path)==result)
    return {'status':'PASS','passed':len(checks),'checks':checks,'newNativeExecutions':0,'additiveGlobalCoverage':0}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('archive',type=Path)
    print(json.dumps(run(p.parse_args().archive),indent=2))
