#!/usr/bin/env python3
"""Probe (log only): where JR Kyushu publishes station timetables for the Nishi-Kyushu Shinkansen."""
import re, sys, os
from urllib.parse import urljoin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
def links(u, p):
    return [(urljoin(u, h), re.sub(r'<[^>]+>|\s+', ' ', t).strip()) for h, t in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', p, re.S)]
seen = set()
for u in ['https://www.jrkyushu.co.jp/byarea/nagasaki/', 'https://www.jrkyushu.co.jp/railway/station/']:
    try:
        p = fetch(u, tries=2)
    except Exception as e:
        print('!!', u, e); continue
    L = links(u, p)
    print('==', u, len(L))
    for h, t in L:
        if re.search(r'時刻|timetable|jikoku|station|駅', h + t) and h not in seen:
            seen.add(h); print('  ', h, '|', t[:40])
# try likely candidates found above
for h in [h for h in seen if re.search(r'時刻|timetable|jikoku', h)][:6]:
    try:
        p = fetch(h, tries=1); print('\n== page', h); print(' / '.join(text_lines(p))[:1500])
        for hh, t in links(h, p)[:80]:
            if re.search(r'長崎|武雄|諫早|新大村|嬉野|timetable|jikoku', hh + t): print('    ', hh, '|', t[:30])
    except Exception as e:
        print('!!', h, e)
