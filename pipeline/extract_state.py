"""Slice public/data/sinan.json down to one state (default SP) for the site's map widget.
Usage: python pipeline/extract_state.py [--uf SP]"""
import argparse, json, pathlib

ap = argparse.ArgumentParser()
ap.add_argument('--uf', default='SP')
a = ap.parse_args()
d = pathlib.Path('public/data')
rows = [r for r in json.loads((d / 'sinan.json').read_text(encoding='utf-8')) if r.get('uf') == a.uf]
out = d / f'sinan_{a.uf.lower()}.json'
out.write_text(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(a.uf, len(rows), 'municipalities ->', out, round(out.stat().st_size / 1e6, 2), 'MB')
