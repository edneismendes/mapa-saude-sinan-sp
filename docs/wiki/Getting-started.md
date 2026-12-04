## Requirements

- Node.js 20+
- Azure Maps account (for the map) and, optionally, an Azure AI Foundry deployment (for the AI card and chat)
- Python 3.11+ only if you want to rebuild the data

## Run

```bash
npm install
npm run dev
```

Without the API the dashboard, curve and ranking still work from `public/data/sinan_sp.json`; the map shows a short message instead.
