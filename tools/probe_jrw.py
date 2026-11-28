#!/usr/bin/env python3
"""Probe (log only): Kamome train pages on JR West's site, around a known id."""
import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
from concurrent.futures import ThreadPoolExecutor
B = 'https://timetable.jr-odekake.net'
def one(i):
    try:
        p = fetch(f'{B}/train-timetable/{i}?date=20261130', tries=1)
    except Exception:
        return i, None
    t = '\n'.join(text_lines(p)); m = re.findall(r'(新幹線|特急|普通|快速)\s*([^\n]{0,20}?\d+号)?\s*([^\n]{0,12}行)', t)
    return i, [' '.join(x) for x in m[:2]]
with ThreadPoolExecutor(8) as ex:
    for i, r in ex.map(one, list(range(223700, 224000, 3))):
        if r: print(i, r)
