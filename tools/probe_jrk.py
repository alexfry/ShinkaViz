#!/usr/bin/env python3
"""Probe (log only): JR Kyushu's station timetables (jrkyushu-timetable.jp) for the Nishi-Kyushu Shinkansen."""
import re, sys, os
from urllib.parse import urljoin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
def links(u, p):
    return [(urljoin(u, h), re.sub(r'<[^>]+>|\s+', ' ', t).strip()) for h, t in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', p, re.S)]
u = 'https://www.jrkyushu-timetable.jp/jr-k_time/map_nagasaki.html'
p = fetch(u, tries=2); L = links(u, p)
print('== map', len(L)); st = [(h, t) for h, t in L if re.search(r'長崎|武雄温泉|諫早|新大村|嬉野温泉', t)]; [print('  ', h, '|', t) for h, t in st[:20]]
if not st: print(re.sub(r'\s+', ' ', p)[:3000])
for h, t in st[:2]:
    q = fetch(h, tries=2); LL = links(h, q); print('\n== station', t, h, len(LL)); print(' / '.join(text_lines(q))[:1200])
    for hh, tt in LL[:120]: print('    ', hh, '|', tt[:40])
    sk = [hh for hh, tt in LL if '新幹線' in tt or 'shinkansen' in hh.lower()]
    for s1 in sk[:1]:
        r = fetch(s1, tries=2); L3 = links(s1, r); print('\n== shinkansen tt', s1, len(L3)); print(' / '.join(text_lines(r))[:1500])
        for hh, tt in L3[:40]: print('      ', hh, '|', tt[:30])
        tr = [hh for hh, tt in L3 if re.search(r'\d', tt) and 'html' in hh]
        if tr:
            x = fetch(tr[0], tries=2); print('\n== train', tr[0]); print('\n'.join(text_lines(x))[:2000])
    break
