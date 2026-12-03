#!/usr/bin/env python
"""Build public/data/geo/divisoes_sp.json: municipality -> DRS / RRAS / Health Region (Regiao de Saude), Sao Paulo State.

These are public administrative divisions of the state health system. The municipality -> RRAS and -> RS tables come
from the two JS data files of the SES-SP "Mapa da Saude" app (geo_rras.js, geo_rs.js; both generated from the
`commons.tb_aux_municipios` reference table). The DRS of a municipality is not in those files, so it is derived here:
every Health Region lies inside exactly one DRS, so each region takes the DRS that holds most of its municipalities'
centroids (point in polygon on public/data/geo/drs_sp.geojson); every municipality then inherits its region's DRS.
Municipalities whose own centroid falls in another DRS (border cases) are reported, not silently moved.

Usage:
  python pipeline/build_divisions.py --rras <geo_rras.js> --rs <geo_rs.js>
"""
import argparse, json, re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GEO = ROOT / 'public' / 'data' / 'geo'


def js_obj(path, var):
    """Value of `window.<var>=...;` in a generated JS data file."""
    txt = Path(path).read_text(encoding='utf-8')
    m = re.search(r'window\.' + var + r'\s*=\s*', txt)
    obj, _ = json.JSONDecoder().raw_decode(txt[m.end():])
    return obj


def in_ring(x, y, ring):
    ins = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            ins = not ins
        j = i
    return ins


def in_geom(x, y, geom):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    for poly in polys:
        if in_ring(x, y, poly[0]) and not any(in_ring(x, y, h) for h in poly[1:]):
            return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--rras', required=True)
    ap.add_argument('--rs', required=True)
    a = ap.parse_args()

    mun_rras = js_obj(a.rras, 'MUN_RRAS')        # 7-digit IBGE code -> RRAS id (6-digit keys in older files)
    rras_names = js_obj(a.rras, 'RRAS_NOMES')
    mun_rs = js_obj(a.rs, 'MUN_RS')
    rs_names = js_obj(a.rs, 'RS_NOMES')
    drs_geo = json.loads((GEO / 'drs_sp.geojson').read_text(encoding='utf-8'))
    drs_names = {f['properties']['DRS_ID']: f['properties']['DRS_NOME'] for f in drs_geo['features']}
    munis = json.loads((ROOT / 'public' / 'data' / 'sinan_sp.json').read_text(encoding='utf-8'))
    cent = {m['code']: (m['lon'], m['lat']) for m in munis}

    k6 = lambda c: str(c)[:6]
    mun_rras = {k6(k): v for k, v in mun_rras.items()}
    mun_rs = {k6(k): v for k, v in mun_rs.items()}

    own = {}                                       # DRS of each municipality's centroid
    for code, (x, y) in cent.items():
        for f in drs_geo['features']:
            if in_geom(x, y, f['geometry']):
                own[code] = f['properties']['DRS_ID']
                break

    votes = defaultdict(Counter)
    for code, rs in mun_rs.items():
        if code in own:
            votes[rs][own[code]] += 1
    rs_drs = {rs: c.most_common(1)[0][0] for rs, c in votes.items()}
    split = {rs: dict(c) for rs, c in votes.items() if len(c) > 1}

    mun = {}
    for code in sorted(set(mun_rs) | set(mun_rras)):
        rs = mun_rs.get(code, '')
        mun[code] = {'drs': rs_drs.get(rs, own.get(code, '')), 'rras': mun_rras.get(code, ''), 'rs': rs}

    out = {
        'drs': dict(sorted(drs_names.items(), key=lambda kv: int(kv[0]))),
        'rras': dict(sorted(rras_names.items(), key=lambda kv: int(kv[0]))),
        'rs': dict(sorted(rs_names.items(), key=lambda kv: kv[1])),
        'mun': mun,
    }
    (GEO / 'divisoes_sp.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')

    print(f'{len(mun)} municipalities | {len(out["drs"])} DRS | {len(out["rras"])} RRAS | {len(out["rs"])} health regions')
    print('missing a division:', [c for c, v in mun.items() if not all(v.values())])
    print('not in sinan_sp.json:', sorted(set(mun) - set(cent))[:5], '| sinan_sp without mapping:', sorted(set(cent) - set(mun))[:5])
    print('regions whose municipalities fall in >1 DRS (centroid test):', split or 'none')
    moved = [(c, mun[c]['drs'], own[c]) for c in mun if c in own and own[c] != mun[c]['drs']]
    print(f'municipalities whose centroid is outside the DRS of their region: {len(moved)}', moved[:10])
    nR = Counter(v['rras'] for v in mun.values())
    print('DRS sizes:', dict(sorted(Counter(v['drs'] for v in mun.values()).items(), key=lambda kv: int(kv[0]))))
    print('RRAS sizes:', dict(sorted(nR.items(), key=lambda kv: int(kv[0]))))


if __name__ == '__main__':
    main()
