#!/usr/bin/env python
"""Build public/data/sinan.json from public, de-identified open data.

Sources (all public, no personal identification):
  * Sinan notification files (.dbc) from DATASUS / Ministry of Health FTP
      ftp://ftp.datasus.gov.br/dissemin/publicos/SINAN/DADOS/{FINAIS,PRELIM}
  * IBGE municipal population estimates (SIDRA table 6579, variable 9324)
  * IBGE municipality mesh (centroids computed here)

Only aggregates leave this script: weekly counts per municipality of residence.
No row-level record is written to disk outside the download cache.

Case definitions (as in the SymptomPulse methodology):
  dengue, chikungunya, zika -> probable (everything except discarded/inconclusive-free closure)
  leptospirosis             -> confirmed
Week = epidemiological week of symptom onset (SEM_PRI), municipality = residence (ID_MN_RESI).
"""
import argparse, json, statistics, subprocess, sys, time
from collections import defaultdict
from datetime import date, datetime, timezone
from pathlib import Path

import pyreaddbc
from dbfread import DBF

FTP = 'ftp://ftp.datasus.gov.br/dissemin/publicos/SINAN/DADOS'
# disease key -> (file prefix, predicate over CLASSI_FIN)
DISEASES = {
    'dengue': ('DENGBR', lambda c: c != '5'),            # 5 = discarded
    'chikungunya': ('CHIKBR', lambda c: c not in ('5',)),  # 5 = discarded
    'zika': ('ZIKABR', lambda c: c != '2'),              # 2 = discarded
    'leptospirosis': ('LEPTBR', lambda c: c == '1'),     # 1 = confirmed
}


def fetch(url, dest, quiet_missing=False):
    """Download with curl (more reliable than urllib for the DATASUS FTP). Returns True on success."""
    if dest.exists() and dest.stat().st_size > 0:
        return True
    print(f'  downloading {url}', flush=True)
    for attempt in range(1, 7):
        r = subprocess.run(['curl', '-fsS', '--connect-timeout', '30', '--max-time', '1500', '-o', str(dest), url],
                           capture_output=True, text=True)
        if r.returncode == 0 and dest.stat().st_size > 0:
            return True
        dest.unlink(missing_ok=True)
        if r.returncode in (78, 19):   # 78/19: RETR failed -> the file does not exist on the server
            if not quiet_missing:
                print(f'  not found: {url}', file=sys.stderr)
            return False
        print(f'  attempt {attempt} failed ({r.returncode}): {r.stderr.strip()[:120]}', file=sys.stderr, flush=True)
        time.sleep(10 * attempt)
    raise RuntimeError(f'could not download {url} after retries (network), not treating as missing')


def get_dbc(prefix, year, cache):
    yy = f'{year % 100:02d}'
    name = f'{prefix}{yy}.dbc'
    for folder in ('FINAIS', 'PRELIM'):
        dest = cache / f'{folder}_{name}'
        if fetch(f'{FTP}/{folder}/{name}', dest, quiet_missing=True):
            return dest
    return None


def weekly_counts(dbc, year, pred):
    dbf = dbc.with_suffix('.dbf')
    if not dbf.exists():
        pyreaddbc.dbc2dbf(str(dbc), str(dbf))
    table = DBF(str(dbf), encoding='latin-1', load=False, ignore_missing_memofile=True)
    counts = defaultdict(lambda: [0] * 52)
    prefix = str(year)
    n = used = 0
    for r in table:
        n += 1
        sem = (r.get('SEM_PRI') or '').strip()
        mun = (r.get('ID_MN_RESI') or '').strip()
        if not sem.startswith(prefix) or len(mun) != 6 or not mun.isdigit():
            continue
        if not pred((r.get('CLASSI_FIN') or '').strip()):
            continue
        try:
            wk = int(sem[4:6])
        except ValueError:
            continue
        if wk < 1 or wk > 52:
            continue  # week 53 (53-week epi years) is dropped: folding it into 52 would double that bar
        counts[mun][wk - 1] += 1
        used += 1
    dbf.unlink(missing_ok=True)
    print(f'  {dbc.name}: {n} records read, {used} counted for {year}')
    return counts


WINDOW, MIN_YEARS, MIN_CASES = 4, 3, 5


def quantile(vals, q):
    v = sorted(vals)
    pos = (len(v) - 1) * q
    lo = int(pos)
    hi = min(lo + 1, len(v) - 1)
    return v[lo] + (v[hi] - v[lo]) * (pos - lo)


def usual_status(cur, prior):
    """52-char string, one per week: '0' below usual, '1' within, '2' above, '.' not enough history.

    For week w, the current 4-week window ending at w is compared with the same window in each prior year:
    above if > Q3, below if < Q1. Tiny counts (< MIN_CASES) are never flagged, to damp small-town noise.
    """
    if len(prior) < MIN_YEARS:
        return '.' * 52
    out = []
    for w in range(1, 53):
        lo = max(0, w - WINDOW)
        c = sum(cur[lo:w])
        ps = [sum(p[lo:w]) for p in prior]
        q1, q3 = quantile(ps, 0.25), quantile(ps, 0.75)
        med = statistics.median(ps)
        if c > q3 and c >= MIN_CASES:
            out.append('2')
        elif c < q1 and med >= MIN_CASES:
            out.append('0')
        else:
            out.append('1')
    return ''.join(out)


def population(cache):
    p = cache / 'pop.json'
    if not p.exists():
        fetch('https://apisidra.ibge.gov.br/values/t/6579/n6/all/v/9324/p/last', p)
    data = json.loads(p.read_text(encoding='utf-8'))[1:]
    year = data[0]['D3C']
    return {d['D1C'][:6]: int(d['V']) for d in data if d['V'].isdigit()}, year


def centroid(geom):
    """Area-weighted centroid of the largest polygon (planar approximation, fine at this scale)."""
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    best = None
    for poly in polys:
        ring = poly[0]
        a = cx = cy = 0.0
        for (x0, y0), (x1, y1) in zip(ring, ring[1:] + ring[:1]):
            cr = x0 * y1 - x1 * y0
            a += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr
        if a == 0:
            continue
        a /= 2
        c = (cx / (6 * a), cy / (6 * a), abs(a))
        if best is None or c[2] > best[2]:
            best = c
    return (best[1], best[0]) if best else None  # lat, lon


def municipalities(cache):
    p = cache / 'mesh.json'
    if not p.exists():
        fetch('https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?intrarregiao=municipio'
              '&formato=application/vnd.geo+json&qualidade=minima', p)
    out = {}
    for f in json.loads(p.read_text(encoding='utf-8'))['features']:
        c = centroid(f['geometry'])
        if c:
            out[f['properties']['codarea'][:6]] = c
    return out


def names(cache):
    p = cache / 'names.json'
    if not p.exists():
        fetch('https://servicodados.ibge.gov.br/api/v1/localidades/municipios', p)
    def uf(m):  # microrregiao is null for some municipalities; fall back to the immediate region
        if m.get('microrregiao'):
            return m['microrregiao']['mesorregiao']['UF']['sigla']
        return m['regiao-imediata']['regiao-intermediaria']['UF']['sigla']

    return {str(m['id'])[:6]: (m['nome'], uf(m)) for m in json.loads(p.read_text(encoding='utf-8'))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--year', type=int, default=date.today().year - 1, help='epidemiological year (default: last complete year)')
    ap.add_argument('--out', default=str(Path(__file__).resolve().parents[1] / 'public' / 'data'))
    ap.add_argument('--cache', default=str(Path(__file__).resolve().parent / '.cache'))
    ap.add_argument('--diseases', default=','.join(DISEASES))
    ap.add_argument('--history', type=int, default=5, help='prior years used for the usual range (up to 5)')
    a = ap.parse_args()

    cache = Path(a.cache); cache.mkdir(parents=True, exist_ok=True)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)

    pop, pop_year = population(cache)
    cent = municipalities(cache)
    nm = names(cache)

    series, hist, status = {}, {}, {}
    hist_years = {}
    for key in a.diseases.split(','):
        prefix, pred = DISEASES[key]
        print(f'[{key}] {a.year}')
        dbc = get_dbc(prefix, a.year, cache)
        if dbc is None:
            raise RuntimeError(f'{prefix}{a.year % 100:02d} not available')
        series[key] = weekly_counts(dbc, a.year, pred)
        hist[key], hist_years[key] = {}, []
        for y in range(a.year - a.history, a.year):
            d = get_dbc(prefix, y, cache)
            if d is None:
                print(f'  {y}: file not published, skipped')
                continue
            hist[key][y] = weekly_counts(d, y, pred)
            hist_years[key].append(y)

    codes = sorted({c for s in series.values() for c in s})
    rows, skipped = [], 0
    for code in codes:
        if code not in cent or code not in pop or code not in nm:
            skipped += 1
            continue
        lat, lon = cent[code]
        name, uf = nm[code]
        rows.append({
            'code': code, 'name': name, 'uf': uf, 'lat': round(lat, 4), 'lon': round(lon, 4), 'pop': pop[code],
            'series': {k: series[k].get(code, [0] * 52) for k in series},
            'usual': {k: usual_status(series[k].get(code, [0] * 52),
                                      [hist[k][y].get(code, [0] * 52) for y in hist[k]]) for k in series},
        })
    print(f'{len(rows)} municipalities written, {skipped} skipped (no centroid/population/name match)')

    (out / 'sinan.json').write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    (out / 'meta.json').write_text(json.dumps({
        'year': a.year, 'population_year': pop_year,
        'generated_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'diseases': list(series),
        'history_years': hist_years,
        'usual_range': {'window_weeks': WINDOW, 'min_prior_years': MIN_YEARS, 'min_cases_to_flag': MIN_CASES,
                        'rule': 'above if window > Q3 of prior years, below if < Q1; "." = not enough history'},
        'case_definition': {'dengue': 'probable', 'chikungunya': 'probable', 'zika': 'probable', 'leptospirosis': 'confirmed'},
        'sources': ['DATASUS/MS Sinan public files', 'IBGE SIDRA 6579', 'IBGE municipality mesh'],
        'note': 'Aggregated weekly counts by week of symptom onset and municipality of residence. Preliminary data; under-reporting not corrected.',
    }, indent=2), encoding='utf-8')


if __name__ == '__main__':
    main()
