# Health Map · São Paulo State

Weekly Sinan notifications (dengue, chikungunya, zika and leptospirosis) by municipality in São Paulo State, drawn on Azure Maps. It has toggleable layers (choropleth, bubbles, heat map, names), the four territorial divisions used by the São Paulo State Health Department (Municipality, DRS, RRAS and Health Region), a side dashboard with KPIs, weekly curve and ranking, a "situation vs usual range" view, and an AI card that compares the selected week with the previous one.

**Live demo:** [https://edneimendes.com.br/#map](https://edneimendes.com.br/#map)

**Data:** only public files from DATASUS (Sinan), IBGE population estimates and the IBGE municipal mesh, aggregated by municipality and week. No personal identification.

## Quick start

```bash
npm install
npm run dev
```

The side dashboard works with no backend. The map and the AI need the API. Create `api/local.settings.json`:

```json
{
  "IsEncrypted": false,
  "Values": {
    "FUNCTIONS_WORKER_RUNTIME": "node",
    "AzureWebJobsStorage": "",
    "AZURE_MAPS_KEY": "<Azure Maps primary key>",
    "FOUNDRY_ENDPOINT": "https://<resource>.openai.azure.com",
    "FOUNDRY_DEPLOYMENT": "<deployment name>",
    "FOUNDRY_API_KEY": "<key>"
  }
}
```

```bash
npx @azure/static-web-apps-cli start http://localhost:5173 --run "npm run dev" --api-location api
```

Keys never live in the code: the API reads environment variables. Locally, use `api/local.settings.json` (already in `.gitignore`); on Azure Static Web Apps, set them under *Environment variables*. The Azure Maps key is handed to the browser by `/api/maps-config` (the client-side use Microsoft intends); put a budget alert on the resource.

## Data pipeline

```bash
pip install -r pipeline/requirements.txt
python pipeline/build_sinan.py --year 2025   # downloads Sinan and IBGE, writes public/data/sinan.json
python pipeline/extract_state.py --uf SP     # slices public/data/sinan_sp.json
```

`pipeline/build_divisions.py` builds `public/data/geo/divisoes_sp.json` (municipality → DRS, RRAS, Health Region).

## Method

- Counts by epidemiological week of symptom onset and municipality of residence; incidence per 100,000 people.
- Situation vs usual: the last 4 weeks compared with the same 4 weeks in up to 5 previous years (above Q3 = above usual, below Q1 = below; at least 3 prior years; fewer than 5 cases is never flagged).
- Dengue, chikungunya and zika use probable cases; leptospirosis uses confirmed cases. Current-year data is preliminary and under-reporting is not corrected.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; every change reaches `master` through a pull request reviewed by the maintainer. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) and report vulnerabilities as described in [SECURITY.md](SECURITY.md).

More detail lives in the [wiki](https://github.com/edneismendes/mapa-saude-sinan-sp/wiki).

## License

[MIT](LICENSE) © Ednei Mendes · [edneimendes.com.br](https://edneimendes.com.br)
