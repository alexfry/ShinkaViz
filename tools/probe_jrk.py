#!/usr/bin/env python3
"""Probe (log only): JR Kyushu station page sections + a train page."""
import re, sys, os
from urllib.parse import urljoin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timetable import fetch, text_lines
url = 'https://www.jrkyushu-timetable.jp/cgi-bin/jr-k_time/tt_dep.cgi?c=28533'
q = fetch(url, tries=2)
i = q.find('/jr-k_time/2612/'); print('== raw', re.sub(r'\s+', ' ', q[max(0, i - 2500):i + 1500]))
for m in re.finditer(r'(新幹線|在来線|方面|行き|上り|下り)[^<]{0,30}', q): print('  HDR', m.group(0))
hs = re.findall(r'href="(/jr-k_time/\d+/\d+/\d+\.html[^"]*)"', q)
for h in hs[:2] + hs[5:6]:
    x = fetch(urljoin(url, h), tries=2); print('\n== train', h, len(x)); print('\n'.join(text_lines(x))[:1800])
    j = x.find('長崎'); print('== trraw', re.sub(r'\s+', ' ', x[max(0, j - 1500):j + 1500]))
