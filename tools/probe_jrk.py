#!/usr/bin/env python3
"""Probe (log only): JR Kyushu station timetables (tt_dep.cgi) for the Nishi-Kyushu Shinkansen."""
import re, sys, os
from urllib.parse import urljoin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
u = 'https://www.jrkyushu-timetable.jp/jr-k_time/map_nagasaki.html'
p = fetch(u, tries=2)
A = re.findall(r'<area[^>]+href="([^"]*tt_dep\.cgi\?c=\d+)"[^>]*title="([^"]+)"', p)
print('== areas', len(A)); [print('  ', h, t) for h, t in A if re.search(r'長崎|武雄|諫早|新大村|嬉野', t)]
for h, t in A:
    if t not in ('長崎', '武雄温泉'): continue
    url = urljoin(u, h); q = fetch(url, tries=2)
    print('\n== station', t, url); print(' / '.join(text_lines(q))[:1500])
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', q, re.S):
        tt = re.sub(r'<[^>]+>|\s+', ' ', m.group(2)).strip()
        if 'cgi' in m.group(1): print('    ', urljoin(url, m.group(1)), '|', tt[:40])
