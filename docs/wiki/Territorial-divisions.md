The map uses the same four levels and outline colours as the São Paulo State Health Department *Mapa da Saúde*: Municipality (white), DRS (yellow), RRAS (green) and Health Region (blue).

Boundaries in `public/data/geo/*.geojson` are unions of the IBGE municipal mesh. The municipality → division table is `public/data/geo/divisoes_sp.json`, built by `pipeline/build_divisions.py`; the DRS of each municipality is derived from its health region and checked against the DRS polygons.

Above the municipality level, the choropleth shows the share of municipalities above the usual range.
