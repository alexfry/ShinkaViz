#!/usr/bin/env python3
"""Probe (log only): JR Kyushu tt_dep.cgi structure for Nagasaki."""
import re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch
url = 'https://www.jrkyushu-timetable.jp/cgi-bin/jr-k_time/tt_dep.cgi?c=28533'
q = fetch(url, tries=2)
print('== len', len(q))
for m in re.finditer(r'<(form|select|option|a|frame|iframe)[^>]*>', q): print('  TAG', m.group(0)[:200])
i = q.find('かもめ'); print('== kamome at', i)
print('== raw', re.sub(r'\s+', ' ', q[max(0, i - 3000):i + 3000]) if i >= 0 else re.sub(r'\s+', ' ', q[-6000:]))
