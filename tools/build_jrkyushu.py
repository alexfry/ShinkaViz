#!/usr/bin/env python3
"""JR Kyushu source for the Nishi-Kyushu Shinkansen (Kamome, Takeo-Onsen ~ Nagasaki), from www.jrkyushu-timetable.jp.

Station pages (tt_dep.cgi) list that day's departures, grouped by line and direction, each linking to a train page. Every
up train leaves Nagasaki and every down train leaves Isahaya, so those two stations give the whole day. Train pages
are a table with a column per train (the Kamome first, then its connecting Relay Kamome / Midori); only the
Shinkansen column is read. Used by build_timetable.py; run alone to print the trains:  python3 tools/build_jrkyushu.py [YYYYMMDD]"""
import datetime, re, sys, unicodedata, urllib.parse, urllib.request
from urllib.parse import urljoin
from build_timetable import UA, fetch, fetch_many, secs

BASE = 'https://www.jrkyushu-timetable.jp/cgi-bin/jr-k_time/tt_dep.cgi'
STATIONS = {'長崎': '28533', '諫早': '28443'}
LINE = ['武雄温泉', '嬉野温泉', '新大村', '諫早', '長崎']


def clean(h):
    return unicodedata.normalize('NFKC', re.sub(r'\s+', ' ', re.sub(r'<[^>]+>|&nbsp;', ' ', h))).strip()


def station_page(code, d):
    """The station's departures for date d (the form posts the month and day; the default page is today)."""
    want = f'{d.year}年{d.month}月{d.day}日'
    body = urllib.parse.urlencode({'c': code, 'year_month': f'{d.year}{d.month:02d}', 'date': f'{d.day:02d}',
                                   'disp_tt': '時刻表を表示する'}).encode()
    for k in range(3):
        try:
            req = urllib.request.Request(f'{BASE}?c={code}', data=body, headers={'User-Agent': UA, 'Accept-Language': 'ja'})
            with urllib.request.urlopen(req, timeout=30) as r:
                p = r.read().decode('utf-8', 'replace')
            if want in clean(p).replace(' ', ''): return p
            print(f'  JR Kyushu {code}: posted page is not for {want}', file=sys.stderr)
        except Exception as e:
            print(f'  JR Kyushu {code} retry {k + 1}: {e}', file=sys.stderr)
    p = fetch(f'{BASE}?c={code}')
    return p if want in clean(p).replace(' ', '') else None


def shinkansen_links(url, page):
    """Train page links in the page's 西九州新幹線 sections (it also lists the conventional lines)."""
    out = []
    for sec in re.split(r'(?=<th[^>]*colspan="2")', page):
        h = re.search(r'<th[^>]*colspan="2"[^>]*>(.*?)</th>', sec, re.S)
        if not h or '新幹線' not in clean(h.group(1)): continue
        out += [urljoin(url, x) for x in re.findall(r'href="(/jr-k_time/[^"]+\.html[^"]*)"', sec)]
    return out


def parse(page):
    """The train page's Shinkansen column: name, number, formation and its timed stops. Info rows have a cell per train;
    time rows two (time, platform). Through trains list the Kamome first going up and second going down."""
    rows = [[clean(x) for x in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S)]
    info = {r[0]: r[1:] for r in rows if len(r) >= 2 and r[0] in ('列車種', '列車名', '列車番号', '列車設備')}
    k = next((i for i, v in enumerate(info.get('列車種', [])) if '新幹線' in v), None)
    if k is None: return None
    col = lambda key: (info.get(key) or [''] * (k + 1))[k] if len(info.get(key, [])) > k else ''
    m = re.search(r'かもめ\s*(\d+)\s*号', col('列車名'))
    if not m: return None
    stops = []
    for r in rows:
        st = r[0].replace(' ', '') if r else ''
        if st not in LINE or len(r) < 2 + 2 * k: continue
        ts = re.findall(r'(\d{1,2}):(\d{2})\s*(着|発)', r[1 + 2 * k])
        if not ts: continue                                 # blank, or レ / || (passes, or not on this train)
        arr = dep = None
        for h, mm, lab in ts:
            if lab == '着': arr = secs(h, mm)
            else: dep = secs(h, mm)
        stops.append([st, arr, dep])
    if len(stops) < 2: return None
    eq = col('列車設備')
    s = re.search(r'(N700S|N700)\s*系', eq); c = re.search(r'(\d{1,2})\s*両', eq)
    stops[0][1] = None                                       # origin: departure only; terminus: arrival only
    stops[-1] = [stops[-1][0], stops[-1][1] if stops[-1][1] is not None else stops[-1][2], None]
    return {'name': 'かもめ', 'type': 'kamome', 'num': int(m.group(1)), 'stock': s.group(1) if s else 'N700S',
            'cars': int(c.group(1)) if c else 6, 'dest': stops[-1][0], 'stops': stops}


def collect(date_s, workers=6, show=0):
    d = datetime.date(int(date_s[:4]), int(date_s[4:6]), int(date_s[6:]))
    links = []
    for name, code in STATIONS.items():
        p = station_page(code, d)
        if not p:
            print(f'JR Kyushu: no {name} timetable for {d}', flush=True); continue
        links += [u for u in shinkansen_links(BASE, p) if u not in links]
    out, seen = [], set()
    for u, page in fetch_many(links, workers):
        t = page and parse(page)
        if not t: continue                                  # conventional trains share the station pages
        if t['num'] in seen: continue
        seen.add(t['num']); out.append(t)
        if show and len(out) <= show: print('  ', t, flush=True)
    print(f'JR Kyushu: {len(links)} train pages, {len(out)} Kamome', flush=True)
    return out


if __name__ == '__main__':
    jst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
    for t in collect(sys.argv[1] if len(sys.argv) > 1 else jst.strftime('%Y%m%d'), show=99):
        pass
