#!/usr/bin/env python3
"""Inert audit of the pinned FCC V9 nominal observation archive; no ECU execution."""
import argparse
import bisect
import collections
import hashlib
import json
from pathlib import Path
import zipfile

SHA = '85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def ordered(values, label):
    require(all(a < b for a, b in zip(values, values[1:])), label + ': not strictly ordered')
    return values


def partition(boundaries, events):
    cuts = [bisect.bisect_left(events, b) for b in boundaries]
    counts = [b-a for a, b in zip(cuts, cuts[1:])]
    before, after = cuts[0], len(events)-cuts[-1]
    require(before+sum(counts)+after == len(events), 'partition accounting')
    return {'beforeFirst':before, 'atOrAfterLast':after,
            'inside':sum(counts), 'histogram':dict(sorted(collections.Counter(counts).items())),
            'boundaryTies':len(set(events)&set(boundaries))}, counts


def audit_row(row):
    sensor = ordered([s['cycle'] for s in row['sensorSamples']], 'sensor clocks')
    rpm = ordered([s['cycle'] for s in row['rpmSamples']], 'RPM clocks')
    require(len(sensor)==row['main'] and sensor[0]==row['boot'], 'MAIN count or boot mismatch')
    require(bool(rpm) and rpm==sensor[-len(rpm):], 'RPM is not the sensor clock suffix')
    require(row['loopCycles']==[b-a for a,b in zip(rpm,rpm[1:])], 'loop interval mismatch')
    require(row['error'] is None, 'reported model error')
    adc = ordered([x['observed'] for x in row['adcTimeline']], 'ADC observation clocks')
    abort = ordered([x['cycle'] for x in row['adcAbortTimeline']], 'ADC abort clocks')
    phase = ordered([x['cycle'] for x in row['phaseTimeline']], 'phase clocks')
    require(len(adc)==row['adc']['conversions'] and len(abort)==row['adc']['aborts'], 'ADC counts mismatch')
    require(len(phase)==row['phaseCount'], 'phase count mismatch')
    require(all(x['reference'] is True and x['expected']==x['phase'] for x in row['phaseTimeline']), 'phase label mismatch')
    partitions={}
    counts={}
    for name, events in [('adcCompletions',adc),('adcAborts',abort),('phaseEvents',phase)]:
        partitions[name], counts[name]=partition(sensor,events)
    intervals=[b-a for a,b in zip(sensor,sensor[1:])]
    i=min(range(len(intervals)),key=intervals.__getitem__)
    return {'part':row['part'], 'mainSnapshots':len(sensor), 'rpmSuffixMatches':len(rpm),
            'sensorOnlyPrefix':len(sensor)-len(rpm), 'loopIntervalsMatch':len(row['loopCycles']),
            'mainIntervals':len(intervals), 'partitions':partitions,
            'shortestObservedInterval':{'ordinal1Based':i+1,'from':sensor[i],'to':sensor[i+1],
            'cycles':intervals[i], **{k:v[i] for k,v in counts.items()}},
            'lowAdcOccupancyIntervals':[{'ordinal1Based':j+1,'cycles':intervals[j],'adcCompletions':n}
                for j,n in enumerate(counts['adcCompletions']) if n<9]}


def audit(path):
    raw=path.read_bytes()
    require(hashlib.sha256(raw).hexdigest()==SHA,'unexpected original SHA-256')
    with zipfile.ZipFile(path) as z:
        require(z.testzip() is None,'archive CRC failure')
        summary=json.loads(z.read('summary.json'))
        results=json.loads(z.read('results.json'))
        require(summary['status']=='observation_complete' and summary['exitcode']==0,'owner verdict mismatch')
        require(summary['fulllifecyclequalification'] is False and summary['physicalqualification'] is False,'scope mismatch')
        require([r['part'] for r in results['rows']]==[5007033,5269718],'unexpected ROM labels')
        rows=[audit_row(r) for r in results['rows']]
        return {'status':'RETROSPECTIVE_PARTITION_PASS','archiveSHA256':SHA,
            'resultsSHA256':hashlib.sha256(z.read('results.json')).hexdigest(),
            'revision':results['revision'],'ownerStatus':summary['status'],
            'lifecycleQualified':False,'physicalQualified':False,'rows':rows,
            'newNativeExecutions':0,'additiveGlobalCoverage':0,
            'scope':'Clock-based occupancy of half-open MAIN snapshot intervals [left,right); not causality, conversion identity, completed foreground iterations, hardware time or scheduler guarantees. Low occupancy <9 is descriptive, not a fault threshold.'}


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive',type=Path)
    print(json.dumps(audit(p.parse_args().archive),indent=2))
