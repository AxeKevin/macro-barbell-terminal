"""Refresh safety tests. No network access or writes to project snapshots."""
from copy import deepcopy
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import refresh as r

ASOF='2026-12-28'
OLD=dict(name='测试序列',unit='点',freq='D',source='FRED',url='https://fred.stlouisfed.org/series/VIXCLS',
         points=[['2026-12-21',17.0], ['2026-12-22',17.35]],note='fixture')
CURRENT=dict(OLD,points=[['2026-12-22',17.35],['2026-12-23',15.68]])


class RefreshSafety(unittest.TestCase):
    def test_keeps_tail_and_original(self):
        original=deepcopy(OLD)
        got=r._merge('us',OLD,CURRENT,ASOF)
        self.assertEqual(got['points'],[OLD['points'][0]]+CURRENT['points'])
        self.assertEqual(original,OLD)
        self.assertEqual(got,r._merge('us',got,CURRENT,ASOF))

    def test_revisions_logged_only_once(self):
        v=dict(CURRENT,points=[['2026-12-22',17.34],['2026-12-23',15.68]])
        rec=r._merge('us',OLD,v,ASOF)
        self.assertEqual(rec['revisions'][0]['old'],17.35)
        self.assertEqual(rec['revisions'][0]['new'],17.34)
        self.assertEqual(r._merge('us',rec,v,ASOF),rec)

    def test_reject_bad_observations(self):
        invalid=[[],[['2026-12-21',9]], [['2027-01-02',0]], [['2026-12-25',1],['2026-12-25',2]],
                 [['2026-12-25',1],['2026-12-23',2]]]
        invalid += [[['2026-12-25',val]] for val in (True,'NaN',float('nan'),float('inf'),None)]
        for points in invalid:
            with self.subTest(points=points):
                got,err=r._batch('us',{'k':OLD},{'k':dict(CURRENT,points=points)},ASOF)
                self.assertIn('k',err)
                self.assertEqual(got['k']['points'],OLD['points'])
                self.assertIn('error',got['k'])

    def test_reject_nonofficial(self):
        for value in ['http://fred.stlouisfed.org/','https://fred.stlouisfed.org.example/',
                      'https://bad.org@fred.stlouisfed.org/','https://www.random.test/']:
            for key in ('url','api'):
                with self.assertRaises(ValueError):
                    r._merge('us',OLD,dict(CURRENT,**{key:value}),ASOF)

    def test_cold_start(self):
        got,errors=r._batch('us',{},dict(a=CURRENT,b=dict(CURRENT,points=[])),ASOF)
        self.assertEqual(set(errors),{'b'})
        self.assertEqual(got['b']['points'],[])
        self.assertTrue(got['b']['error'])
        self.assertNotIn('error',got['a'])

    def test_releases(self):
        uri='https://www.stats.gov.cn/sj/'
        old=dict(OLD,url=uri,points=[['2026-10-01',49.3]],
                 releases={'2026-10-01':['2026-10-31',uri]})
        new=dict(OLD,url=uri,points=[['2026-11-01',49.4]],
                 releases={'2026-11-01':['2026-11-30',uri]})
        rec=r._merge('cn',old,new,ASOF)
        self.assertEqual(len(rec['releases']),2)
        self.assertEqual(rec['released'],'2026-11-30')
        for stamp,url in [('2027-01-01',uri),('2026-11-30','https://unverified.invalid/')]:
            with self.assertRaises(ValueError):
                r._merge('cn',old,dict(new,releases={'2026-11-01':[stamp,url]}),ASOF)

    def test_external_failure_and_recovery(self):
        with tempfile.TemporaryDirectory() as path,patch.object(r,'INPUT',Path(path)),\
             patch.object(r,'MODULES',{'us':r.usfeed}),\
             patch.object(r.usfeed,'fetch',side_effect=[TimeoutError(),{'a':CURRENT}]):
            target=Path(path)/'us.json'
            target.write_text(json.dumps({'a':OLD}))
            self.assertIn('a',r.refresh(ASOF))
            result=json.loads(target.read_text())['a']
            self.assertIn('error',result)
            self.assertEqual(result['points'],OLD['points'])
            self.assertEqual(r.refresh(ASOF),{})
            self.assertNotIn('error',json.loads(target.read_text())['a'])
            self.assertEqual(list(Path(path).iterdir()),[target])

    def test_rollback_between_two_replacements(self):
        real=os.replace
        def sometimes_fail(source,target):
            if source.name=='cn.tmp':
                raise OSError('simulated disk failure')
            real(source,target)
        with tempfile.TemporaryDirectory() as tmp,patch.object(r.os,'replace',sometimes_fail):
            root=Path(tmp)
            (root/'us.json').write_text('original')
            with self.assertRaises(OSError):
                r._commit(root,{'us':{'a':1},'cn':{'b':2}})
            self.assertEqual((root/'us.json').read_text(),'original')
            self.assertEqual(list(root.iterdir()),[root/'us.json'])


if __name__=='__main__':
    unittest.main()
