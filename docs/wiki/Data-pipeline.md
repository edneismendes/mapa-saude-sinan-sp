`pipeline/build_sinan.py` downloads the public Sinan DBC files from the DATASUS FTP, the IBGE population estimate and the municipality mesh, and writes only aggregated weekly counts.

```bash
pip install -r pipeline/requirements.txt
python pipeline/build_sinan.py --year 2025
python pipeline/extract_state.py --uf SP
```

Large downloads are cached in `pipeline/.cache` (git-ignored); a full run downloads about 600 MB. Epidemiological week 53 is dropped rather than folded into week 52.

### Output contract

```json
[{ "code": "3550308", "name": "São Paulo", "uf": "SP", "lat": -23.55, "lon": -46.63, "pop": 11451999,
   "series": { "dengue": [52 weekly counts] }, "usual": { "dengue": "52 chars" } }]
```
