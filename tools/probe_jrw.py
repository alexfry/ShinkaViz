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
for lid in [1797,1798,2234,2827,2831,2834,2835,2836,2837,2838,2839]:
    try:
        p = fetch(f'{B}/line-timetable/{lid}?date=20261130', tries=1)
    except Exception as e:
        continue
    L = text_lines(p); k = next((i for i, l in enumerate(L) if '新幹線' in l and ('上り' in l or '下り' in l or '~' in l)), None)
    print(lid, '|', ' / '.join(L[k:k+3]) if k is not None else ' / '.join(L[:12]))
