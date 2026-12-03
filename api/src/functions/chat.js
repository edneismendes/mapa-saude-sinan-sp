const { app } = require('@azure/functions');

const LANG = { en: 'English', pt: 'Brazilian Portuguese', es: 'Spanish' };

const SYSTEM = (lang, ctx) => `You are the data assistant on Ednei Mendes' personal website, next to a map built from open Sinan notification data published by DATASUS / Brazil's Ministry of Health (public files, no personal identification).
Answer in ${LANG[lang] || 'English'}, in at most 120 words.
Brazilian epidemiological weeks run Sunday to Saturday, and week 1 is the first week of the year with at least 4 days in January.
Scope: explain the methodology (counts by epidemiological week of symptom onset and municipality of residence; usual range = median and quartiles of the same week in previous years; incidence per 100k with IBGE population; preliminary current-year data; under-reporting not corrected), how to read the map, and Ednei's professional background (Lead Data & AI Engineer, Databricks Lakehouse, GenAI, RAG, MLOps, Chryso Framework).
Never give medical advice, diagnosis or treatment; point to official health bulletins instead. If the map is showing demo data (demo=${Boolean(ctx.demo)}), say the numbers are illustrative. Current view: disease=${String(ctx.disease || '').slice(0, 40)}, week=${Number(ctx.week) || 0}.
If asked something outside this scope, politely decline.`;

const TREND_SYSTEM = (lang) => `You are an epidemiological-surveillance assistant on Ednei Mendes' personal website. You receive Sinan notification counts (public DATASUS data) for municipalities of Sao Paulo state, for one epidemiological week versus the previous week, plus each municipality's situation code (st: 2 above the usual range, 1 usual, 0 below, -1 unknown).
Reply with ONLY minified JSON, no markdown: {"summary": string, "items": [{"code": string, "level": "high"|"medium"|"low", "note": string}]}.
Write summary and notes in ${LANG[lang] || 'English'}. summary: at most 55 words on how the state moved (use the state totals) and where attention should go. items: exactly one entry per input municipality, same code, no others; level reflects absolute increase, relative increase and whether st is 2; note: at most 16 words, factual, based only on the numbers.
Never print the raw code names or values (st, st=2, JSON keys); say "above the usual range", "within the usual range" or "below the usual range" in plain words instead. Recent weeks are often incomplete because of late reporting, so mention that caution once in the summary. Never give medical advice, diagnoses or causes; do not invent numbers.`;

function trendInput(c) {
  const n = v => (Number.isFinite(+v) ? Math.round(+v) : 0);
  const items = (Array.isArray(c.items) ? c.items : []).slice(0, 8).map(i => ({
    code: String(i.code || '').slice(0, 8), name: String(i.name || '').slice(0, 60), cur: n(i.cur), prev: n(i.prev), st: n(i.st),
  }));
  return JSON.stringify({ disease: String(c.disease || '').slice(0, 40), epi_week: n(c.week), state: { cur: n(c.state?.cur), prev: n(c.state?.prev) }, municipalities_above_usual: n(c.above), items });
}

// Simple per-instance rate limit (best effort; add Azure Front Door / APIM for real limits).
const hits = new Map();
function limited(ip) {
  const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60_000);
  w.push(now); hits.set(ip, w);
  return w.length > 8;
}

app.http('chat', {
  route: 'chat',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: async (req, c) => {
    const { FOUNDRY_ENDPOINT, FOUNDRY_DEPLOYMENT, FOUNDRY_API_KEY } = process.env;
    if (!FOUNDRY_ENDPOINT || !FOUNDRY_DEPLOYMENT || !FOUNDRY_API_KEY) return { status: 503, jsonBody: { error: 'assistant not configured' } };
    if (limited(req.headers.get('x-forwarded-for') || 'anon')) return { status: 429, jsonBody: { error: 'slow down' } };

    let body;
    try { body = await req.json(); } catch { return { status: 400, jsonBody: { error: 'bad json' } }; }
    const question = String(body.question || '').slice(0, 400).trim();
    if (!question) return { status: 400, jsonBody: { error: 'empty question' } };
    const lang = LANG[body.lang] ? body.lang : 'en';

    const url = `${FOUNDRY_ENDPOINT.replace(/\/$/, '')}/openai/deployments/${encodeURIComponent(FOUNDRY_DEPLOYMENT)}/chat/completions?api-version=2025-04-01-preview`;
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'api-key': FOUNDRY_API_KEY },
        body: JSON.stringify({
          messages: body.mode === 'trend'
            ? [{ role: 'system', content: TREND_SYSTEM(lang) }, { role: 'user', content: trendInput(body.context || {}) }]
            : [{ role: 'system', content: SYSTEM(lang, body.context || {}) },
              { role: 'user', content: question }],
          max_completion_tokens: body.mode === 'trend' ? 1600 : 700,
        }),
      });
      if (!r.ok) { c.error('foundry', r.status); return { status: 502, jsonBody: { error: 'upstream' } }; }
      const j = await r.json();
      return { jsonBody: { answer: j.choices?.[0]?.message?.content?.trim() || '' } };
    } catch (e) { c.error(e); return { status: 502, jsonBody: { error: 'upstream' } }; }
  },
});
