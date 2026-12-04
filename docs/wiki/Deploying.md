Built for **Azure Static Web Apps** with the managed Functions API in `api/`.

1. Create a Static Web App (source *Other*).
2. `npm run build`, then deploy `dist` with `api` (SWA CLI or the deploy action).
3. Set `AZURE_MAPS_KEY`, `FOUNDRY_ENDPOINT`, `FOUNDRY_DEPLOYMENT`, `FOUNDRY_API_KEY`.
4. Add budget alerts on the Azure Maps and Foundry resources.
