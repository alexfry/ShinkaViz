#!/usr/bin/env python3
"""Probe (log only): run the JR Kyushu builder for today and tomorrow."""
import datetime, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_jrkyushu
jst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
for d in (jst, jst + datetime.timedelta(days=1)):
    T = build_jrkyushu.collect(d.strftime('%Y%m%d'))
    print('== date', d.date(), len(T), 'up', sum(t['num'] % 2 == 0 for t in T), 'down', sum(t['num'] % 2 for t in T))
    for t in sorted(T, key=lambda t: t['stops'][0][2] or 0)[:60]:
        print('  ', t['num'], t['stock'], t['cars'], ' '.join(f"{s[0]}{(s[2] or s[1])//3600:02d}:{(s[2] or s[1])%3600//60:02d}" for s in t['stops']))
# rerun
