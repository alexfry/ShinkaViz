#!/usr/bin/env python3
"""Probe (log only): find JR West line-timetable pages and where the Nishi-Kyushu Kamome appears."""
import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
B = 'https://timetable.jr-odekake.net'
for u in [B + '/', B + '/line-timetable/', B + '/train-timetable/223831']:
    try:
        p = fetch(u)
    except Exception as e:
        print('!!', u, e); continue
    L = sorted(set(re.findall(r'href="([^"]*(?:line|station)-timetable[^"]*)"', p)))
    print('==', u, len(L)); [print('  ', l) for l in L[:120]]
    if 'train-timetable' in u:
        print('\n'.join(text_lines(p))[:1500])
# line ids near the known ones
for lid in list(range(1790, 1800)) + list(range(2225, 2235)) + list(range(2825, 2840)):
    try:
        p = fetch(f'{B}/line-timetable/{lid}?date=20261130', tries=1)
    except Exception as e:
        continue
    t = re.search(r'<title>(.*?)</title>', p, re.S)
    print(lid, t.group(1).strip()[:80] if t else '', len(set(re.findall(r'train-timetable/(\d+)', p))))
