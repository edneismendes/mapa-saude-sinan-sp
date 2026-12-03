// Health Map widget: Sao Paulo state only, Azure Maps with toggleable layers, a side dashboard
// for the selected disease, and an AI "attention" comparison against the previous week.
// Data contract: public/data/sinan_sp.json (slice of sinan.json made by pipeline/extract_state.py)
//   [{ code, name, uf, lat, lon, pop, series: { dengue: [52 weekly counts], ... }, usual: { dengue: '52 chars' } }]

import { T as TT } from './i18n.js';

const DISEASES = {
  dengue: { en: 'Dengue', pt: 'Dengue', es: 'Dengue' },
  chikungunya: { en: 'Chikungunya', pt: 'Chikungunya', es: 'Chikungunya' },
  zika: { en: 'Zika', pt: 'Zika', es: 'Zika' },
  leptospirosis: { en: 'Leptospirosis', pt: 'Leptospirose', es: 'Leptospirosis' },
};
const SP_BOUNDS = [-53.3, -25.4, -44.0, -19.6]; // west, south, east, north
const LV_COLOR = { high: '#fb7185', medium: '#fbbf24', low: '#38bdf8' };

const M = {
  en: {
    'mx.title': 'Health Map · São Paulo State',
    'mx.layers': 'Layers', 'mx.l.inc': 'Incidence', 'mx.l.sit': 'Situation vs usual', 'mx.l.heat': 'Case heat map', 'mx.l.names': 'Names',
    'mx.div': 'Territorial division', 'mx.d.municipio': 'Municipality', 'mx.d.drs': 'DRS', 'mx.d.rras': 'RRAS', 'mx.d.rs': 'Health region',
    'mx.color': 'Color by', 'mx.l.fill': 'Areas (choropleth)', 'mx.l.bub': 'Bubbles', 'mx.sel': 'Selected', 'mx.sel.x': 'Clear',
    'mx.pop.above': 'Municipalities above usual: {a} of {n} ({p}%)', 'mx.leg.share': 'Municipalities above usual', 'mx.leg.zero': 'none',
    'mx.kpi.cases': 'Cases in week {w}', 'mx.kpi.inc': 'Incidence per 100k (4 wk)', 'mx.kpi.above': 'Municipalities above usual', 'mx.kpi.with': 'Municipalities with cases', 'mx.vs': 'vs previous week',
    'mx.chart': 'Weekly cases · {a} (click to pick a week)', 'mx.rank': 'Highest incidence (4 wk, at least 5 cases)', 'mx.cases': 'cases',
    'mx.ai.t': 'AI attention: this week vs previous week', 'mx.ai.btn': 'Compare with previous week', 'mx.ai.loading': 'Reading the numbers…',
    'mx.ai.note': 'The AI ranks the attention level from the numbers above; it does not diagnose. Recent weeks are still being reported and tend to be revised upward.',
    'mx.ai.fallback': 'AI unavailable right now; levels below follow a simple rule (absolute and relative increase).',
    'mx.none': 'No municipality with a relevant increase (at least 5 cases and more than last week).',
    'mx.lv.high': 'High', 'mx.lv.medium': 'Medium', 'mx.lv.low': 'Low', 'mx.prev': 'previous week', 'mx.cur': 'this week', 'mx.state': 'São Paulo State',
    'mx.load': 'Could not load the data file.',
  },
  pt: {
    'mx.title': 'Mapa da Saúde · Estado de São Paulo',
    'mx.layers': 'Camadas', 'mx.l.inc': 'Incidência', 'mx.l.sit': 'Situação em relação ao usual', 'mx.l.heat': 'Mapa de calor de casos', 'mx.l.names': 'Nomes',
    'mx.div': 'Divisão territorial', 'mx.d.municipio': 'Município', 'mx.d.drs': 'DRS', 'mx.d.rras': 'RRAS', 'mx.d.rs': 'Região de Saúde',
    'mx.color': 'Colorir por', 'mx.l.fill': 'Áreas (mapa coroplético)', 'mx.l.bub': 'Bolhas', 'mx.sel': 'Selecionado', 'mx.sel.x': 'Limpar',
    'mx.pop.above': 'Municípios acima do usual: {a} de {n} ({p}%)', 'mx.leg.share': 'Municípios acima do usual', 'mx.leg.zero': 'nenhum',
    'mx.kpi.cases': 'Casos na semana {w}', 'mx.kpi.inc': 'Incidência por 100 mil (4 sem.)', 'mx.kpi.above': 'Municípios acima do usual', 'mx.kpi.with': 'Municípios com casos', 'mx.vs': 'vs semana anterior',
    'mx.chart': 'Casos por semana · {a} (clique para escolher a semana)', 'mx.rank': 'Maior incidência (4 sem., ao menos 5 casos)', 'mx.cases': 'casos',
    'mx.ai.t': 'Atenção pela IA: esta semana vs semana anterior', 'mx.ai.btn': 'Comparar com a semana anterior', 'mx.ai.loading': 'Lendo os números…',
    'mx.ai.note': 'A IA classifica o nível de atenção a partir dos números acima; não faz diagnóstico. As semanas recentes ainda estão sendo notificadas e costumam ser revisadas para cima.',
    'mx.ai.fallback': 'IA indisponível agora; os níveis abaixo seguem uma regra simples (aumento absoluto e relativo).',
    'mx.none': 'Nenhum município com aumento relevante (ao menos 5 casos e mais que na semana passada).',
    'mx.lv.high': 'Alta', 'mx.lv.medium': 'Média', 'mx.lv.low': 'Baixa', 'mx.prev': 'semana anterior', 'mx.cur': 'esta semana', 'mx.state': 'Estado de São Paulo',
    'mx.load': 'Não foi possível carregar o arquivo de dados.',
  },
  es: {
    'mx.title': 'Mapa de Salud · Estado de São Paulo',
    'mx.layers': 'Capas', 'mx.l.inc': 'Incidencia', 'mx.l.sit': 'Situación frente a lo usual', 'mx.l.heat': 'Mapa de calor de casos', 'mx.l.names': 'Nombres',
    'mx.div': 'División territorial', 'mx.d.municipio': 'Municipio', 'mx.d.drs': 'DRS', 'mx.d.rras': 'RRAS', 'mx.d.rs': 'Región de Salud',
    'mx.color': 'Colorear por', 'mx.l.fill': 'Áreas (mapa coroplético)', 'mx.l.bub': 'Burbujas', 'mx.sel': 'Seleccionado', 'mx.sel.x': 'Limpiar',
    'mx.pop.above': 'Municipios sobre lo usual: {a} de {n} ({p}%)', 'mx.leg.share': 'Municipios sobre lo usual', 'mx.leg.zero': 'ninguno',
    'mx.kpi.cases': 'Casos en la semana {w}', 'mx.kpi.inc': 'Incidencia por 100 mil (4 sem.)', 'mx.kpi.above': 'Municipios sobre lo usual', 'mx.kpi.with': 'Municipios con casos', 'mx.vs': 'vs semana anterior',
    'mx.chart': 'Casos por semana · {a} (clic para elegir la semana)', 'mx.rank': 'Mayor incidencia (4 sem., al menos 5 casos)', 'mx.cases': 'casos',
    'mx.ai.t': 'Atención por la IA: esta semana vs semana anterior', 'mx.ai.btn': 'Comparar con la semana anterior', 'mx.ai.loading': 'Leyendo los números…',
    'mx.ai.note': 'La IA clasifica el nivel de atención a partir de los números de arriba; no diagnostica. Las semanas recientes aún se están notificando y suelen revisarse al alza.',
    'mx.ai.fallback': 'IA no disponible ahora; los niveles siguen una regla simple (aumento absoluto y relativo).',
    'mx.none': 'Ningún municipio con aumento relevante (al menos 5 casos y más que la semana pasada).',
    'mx.lv.high': 'Alta', 'mx.lv.medium': 'Media', 'mx.lv.low': 'Baja', 'mx.prev': 'semana anterior', 'mx.cur': 'esta semana', 'mx.state': 'Estado de São Paulo',
    'mx.load': 'No se pudo cargar el archivo de datos.',
  },
};
for (const l of Object.keys(M)) Object.assign(TT[l], M[l]);

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Math.round(n).toLocaleString();
const $ = id => document.getElementById(id);

async function loadData() {
  try {
    const r = await fetch('/data/sinan_sp.json', { headers: { accept: 'application/json' } });
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) return await r.json();
  } catch {}
  return null;
}

// ---- territorial divisions (same four levels and outline colors as the SES-SP "Mapa da Saude") ----------------------
// Boundaries: public/data/geo/*.geojson (IBGE municipal mesh; DRS / RRAS / Health Regions are unions of municipalities).
// Municipality -> division table: public/data/geo/divisoes_sp.json (pipeline/build_divisions.py).
const LEVELS = ['municipio', 'drs', 'rras', 'rs'];
const OUTLINE = { municipio: '#FFFFFF', drs: '#FFD600', rras: '#00E676', rs: '#2979FF' };
const GEO = {
  municipio: ['municipios_sp', f => String(f.properties.CD_MUN).slice(0, 6)],
  drs: ['drs_sp', f => String(f.properties.DRS_ID)],
  rras: ['rras_sp', f => String(f.properties.RRAS_ID)],
  rs: ['regioes_saude_sp', f => String(f.properties.RS_ID)],
};
const geoCache = {};
async function loadGeo(level) {
  if (geoCache[level]) return geoCache[level];
  const [file, idOf] = GEO[level];
  const gj = await (await fetch(`/data/geo/${file}.geojson`)).json();
  const byId = new Map();
  for (const f of gj.features) {
    let w = 180, s = 90, e = -180, n = -90;
    const walk = c => { if (typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); } else c.forEach(walk); };
    walk(f.geometry.coordinates);
    byId.set(idOf(f), { geometry: f.geometry, bbox: [w, s, e, n] });
  }
  return (geoCache[level] = byId);
}
async function loadDivisions() {
  try { const r = await fetch('/data/geo/divisoes_sp.json'); if (r.ok) return await r.json(); } catch {}
  return null;
}

export async function initMap({ getLang, T }) {
  const el = $('azmap'), sel = $('disease'), week = $('week'), weekOut = $('weekOut');
  const L = () => T[getLang()];
  // keep the state clear of the floating layers panel on wide screens
  const pad = (p = 18) => ({ top: p, right: p, bottom: p, left: p + (el.clientWidth > 640 ? 150 : 0) });
  const rows = await loadData();
  if (!rows) { el.innerHTML = `<p class="map-off">${esc(L()['mx.load'])}</p>`; return; }

  let meta = {};
  try { meta = await (await fetch('/data/meta.json')).json(); } catch {}
  const note = $('mapNote');
  const renderNote = () => {
    note.removeAttribute('data-i18n');
    note.style.color = 'var(--muted)';
    note.textContent = L()['map.real'].replace('{year}', meta.year ?? '').replace('{pop}', meta.population_year ?? '');
  };
  renderNote();

  // ---- numbers -------------------------------------------------------------------------
  const wk = (r, d, w) => (w >= 1 ? (r.series[d] || [])[w - 1] || 0 : 0);
  const c4 = (r, d, w) => { let n = 0; for (let i = Math.max(1, w - 3); i <= w; i++) n += wk(r, d, i); return n; };
  const inc4 = (r, d, w) => +(c4(r, d, w) / r.pop * 1e5).toFixed(1);
  const st = (r, d, w) => { const c = (r.usual?.[d] || '')[w - 1]; return c === '0' || c === '1' || c === '2' ? +c : -1; };
  const hasUsual = rows.some(r => r.usual);

  // ---- divisions: which municipalities belong to each DRS / RRAS / health region -------------
  const divs = await loadDivisions();
  const levels = divs ? LEVELS : ['municipio'];
  const rowByCode = new Map(rows.map(r => [r.code, r]));
  const groupCache = {};
  const groupsFor = lv => {
    if (groupCache[lv]) return groupCache[lv];
    const g = new Map();
    for (const r of rows) {
      const id = lv === 'municipio' ? r.code : divs?.mun[r.code]?.[lv];
      if (!id) continue;
      if (!g.has(id)) g.set(id, []);
      g.get(id).push(r);
    }
    return (groupCache[lv] = g);
  };
  let level = 'municipio', selId = null;
  const unitName = (lv, id) => lv === 'drs' ? `DRS ${id} – ${divs.drs[id]}` : lv === 'rras' ? divs.rras[id] : lv === 'rs' ? divs.rs[id]
    : `${rowByCode.get(id)?.name ?? id} - SP`;
  const unitLabel = (lv, id) => lv === 'drs' ? `DRS ${id}` : unitName(lv, id).replace(' - SP', '');
  // scope of the dashboard: the whole state, or the selected area
  const sr = () => (selId ? groupsFor(level).get(selId) || [] : rows);
  const scopeName = () => (selId ? unitName(level, selId) : L()['mx.state']);
  const stateSeries = d => { const rs = sr(); return Array.from({ length: 52 }, (_, i) => rs.reduce((a, r) => a + wk(r, d, i + 1), 0)); };
  const metrics = (rs, d, w) => {
    let cases = 0, pop = 0, above = 0;
    for (const r of rs) { cases += c4(r, d, w); pop += r.pop; if (st(r, d, w) === 2) above++; }
    return { cases, pop, n: rs.length, above, inc: pop ? +(cases / pop * 1e5).toFixed(1) : 0, share: rs.length ? above / rs.length : 0 };
  };

  const lastWeek = d => { const s = stateSeries(d); for (let i = 51; i >= 0; i--) if (s[i] > 0) return i + 1; return 52; };
  week.value = lastWeek('dengue'); weekOut.textContent = week.value;

  const fillSelect = () => {
    const cur = sel.value || 'dengue';
    sel.innerHTML = Object.keys(DISEASES).map(k => `<option value="${k}">${DISEASES[k][getLang()]}</option>`).join('');
    sel.value = cur;
  };
  fillSelect();

  // ---- dashboard -------------------------------------------------------------------------
  const delta = (cur, prev) => {
    if (!prev) return cur ? '<em class="dl up">▲ new</em>' : '';
    const p = (cur - prev) / prev * 100;
    return `<em class="dl ${p > 0 ? 'up' : p < 0 ? 'down' : ''}">${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(Math.round(p))}% ${esc(L()['mx.vs'])}</em>`;
  };

  function renderKpis() {
    const d = sel.value, w = +week.value, scope = sr();
    const cur = scope.reduce((a, r) => a + wk(r, d, w), 0), prev = scope.reduce((a, r) => a + wk(r, d, w - 1), 0);
    const pop = scope.reduce((a, r) => a + r.pop, 0), cases4 = scope.reduce((a, r) => a + c4(r, d, w), 0);
    const above = scope.filter(r => st(r, d, w) === 2).length, withCases = scope.filter(r => c4(r, d, w) > 0).length;
    const l = L();
    $('kpis').innerHTML = `
      <div class="kpi"><b>${nf(cur)}</b><span>${esc(l['mx.kpi.cases'].replace('{w}', w))}</span>${delta(cur, prev)}</div>
      <div class="kpi"><b>${pop ? (cases4 / pop * 1e5).toFixed(1) : '0.0'}</b><span>${esc(l['mx.kpi.inc'])}</span></div>
      ${hasUsual ? `<div class="kpi"><b>${above}</b><span>${esc(l['mx.kpi.above'])}</span></div>` : ''}
      <div class="kpi"><b>${withCases}</b><span>${esc(l['mx.kpi.with'])}</span></div>`;
  }

  function renderTrend() {
    const d = sel.value, w = +week.value, s = stateSeries(d);
    const tt = $('trendT'); tt.removeAttribute('data-i18n'); tt.textContent = L()['mx.chart'].replace('{a}', scopeName());
    const W = 320, H = 112, pl = 30, pr = 6, pt = 8, pb = 18, max = Math.max(1, ...s);
    const x = i => pl + (i / 51) * (W - pl - pr), y = v => pt + (1 - v / max) * (H - pt - pb);
    const line = s.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const area = `${line}L${x(51)} ${y(0)}L${x(0)} ${y(0)}Z`;
    const ticks = [1, 13, 26, 39, 52].map(t => `<text class="eixo" x="${x(t - 1)}" y="${H - 4}" text-anchor="middle">${t}</text>`).join('');
    $('trend').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L()['mx.chart'])}">
      <line class="grade" x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}"/><line class="grade" x1="${pl}" x2="${W - pr}" y1="${y(max / 2)}" y2="${y(max / 2)}"/>
      <text class="eixo" x="${pl - 4}" y="${y(max) + 3}" text-anchor="end">${nf(max)}</text><text class="eixo" x="${pl - 4}" y="${y(max / 2) + 3}" text-anchor="end">${nf(max / 2)}</text>
      <path class="area" d="${area}"/><path class="ln" d="${line}"/>
      <line class="cur" x1="${x(w - 1)}" x2="${x(w - 1)}" y1="${pt}" y2="${y(0)}"/><circle class="cur" cx="${x(w - 1)}" cy="${y(s[w - 1])}" r="3.5"/>${ticks}</svg>`;
    const svg = $('trend').firstElementChild;
    svg.addEventListener('click', e => {
      const b = svg.getBoundingClientRect();
      const vx = (e.clientX - b.left) / b.width * W;
      const i = Math.min(51, Math.max(0, Math.round((vx - pl) / (W - pl - pr) * 51)));
      week.value = i + 1; week.dispatchEvent(new Event('input'));
    });
  }

  const dotColor = c => (c === 2 ? '#fb7185' : c === 0 ? '#38bdf8' : c === 1 ? '#94a3b8' : '#475569');
  let selectUnit = () => {};
  // ranking of the units of the chosen division level (municipalities, DRS, RRAS or health regions)
  function renderRank() {
    const d = sel.value, w = +week.value;
    const top = [...groupsFor(level)].map(([id, rs]) => ({ id, ...metrics(rs, d, w), s: level === 'municipio' ? st(rs[0], d, w) : -1 }))
      .filter(o => o.cases >= 5).sort((a, b) => b.inc - a.inc).slice(0, 8);
    $('rankList').innerHTML = top.map((o, k) => `<li><button type="button" data-id="${esc(o.id)}"><i class="pos">${k + 1}</i>
      <span class="nm">${esc(level === 'municipio' ? rowByCode.get(o.id).name : unitName(level, o.id))}<small>${nf(o.cases)} ${esc(L()['mx.cases'])}</small></span>
      <span class="vl">${level === 'municipio' ? `<i class="dot" style="background:${dotColor(o.s)}"></i>` : ''}${o.inc}</span></button></li>`).join('');
  }
  $('rankList').addEventListener('click', e => {
    const b = e.target.closest('button[data-id]'); if (b) selectUnit(b.dataset.id);
  });

  // ---- AI attention comparison -----------------------------------------------------------
  const ruleLevel = (it, ratio) => {
    const diff = it.cur - it.prev;
    if ((diff >= 20 && ratio >= 1.5) || (it.st === 2 && ratio >= 1.3 && diff >= 8)) return 'high';
    if (ratio >= 1.25 || diff >= 10) return 'medium';
    return 'low';
  };
  const bar = (v, max, cls) => `<i class="b ${cls}" style="width:${Math.max(2, v / max * 100)}%"></i>`;
  function attRow(name, it, max, level, noteTxt) {
    const l = L();
    return `<div class="att-row"><div class="att-name"><b>${esc(name)}</b>${level ? `<em class="lv" style="--c:${LV_COLOR[level]}">${esc(l['mx.lv.' + level])}</em>` : ''}</div>
      <div class="att-bars"><div><span>${esc(l['mx.prev'])}</span>${bar(it.prev, max, 'prev')}<u>${nf(it.prev)}</u></div>
      <div><span>${esc(l['mx.cur'])}</span>${bar(it.cur, max, 'now')}<u style="color:${level ? LV_COLOR[level] : 'inherit'}">${nf(it.cur)}</u></div></div>
      ${noteTxt ? `<p class="att-note">${esc(noteTxt)}</p>` : ''}</div>`;
  }

  let attBusy = false;
  async function compare() {
    if (attBusy) return;
    const d = sel.value, w = +week.value, out = $('attOut'), l = L(), scope = sr();
    const stateCur = scope.reduce((a, r) => a + wk(r, d, w), 0), statePrev = scope.reduce((a, r) => a + wk(r, d, w - 1), 0);
    const items = scope.map(r => ({ code: r.code, name: r.name, cur: wk(r, d, w), prev: wk(r, d, w - 1), st: st(r, d, w) }))
      .filter(i => i.cur >= 5 && i.cur > i.prev).sort((a, b) => (b.cur - b.prev) - (a.cur - a.prev)).slice(0, 8);
    if (!items.length) { out.innerHTML = `<p class="att-note">${esc(l['mx.none'])}</p>`; return; }
    attBusy = true; $('attBtn').disabled = true;
    out.innerHTML = `<p class="att-note">${esc(l['mx.ai.loading'])}</p>`;

    let summary = '', ai = null;
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        mode: 'trend', lang: getLang(), question: 'compare',
        context: { disease: DISEASES[d].en, week: w, state: { cur: stateCur, prev: statePrev }, above: scope.filter(r => st(r, d, w) === 2).length, items },
      }) });
      if (!r.ok) throw new Error(r.status);
      const txt = (await r.json()).answer || '';
      const m = txt.match(/\{[\s\S]*\}/);
      ai = JSON.parse(m ? m[0] : txt);
      summary = String(ai.summary || '');
    } catch { ai = null; }

    const byCode = new Map((ai?.items || []).map(i => [String(i.code), i]));
    const max = Math.max(1, ...items.map(i => Math.max(i.cur, i.prev)));
    const smax = Math.max(1, stateCur, statePrev);
    const body = items.map(it => {
      const a = byCode.get(it.code);
      const lv = a && LV_COLOR[a.level] ? a.level : ruleLevel(it, it.prev ? it.cur / it.prev : 9);
      return attRow(it.name, it, max, lv, a ? String(a.note || '') : '');
    }).join('');
    out.innerHTML = `${ai ? (summary ? `<p class="att-sum">${esc(summary)}</p>` : '') : `<p class="att-note">${esc(l['mx.ai.fallback'])}</p>`}
      ${attRow(scopeName(), { cur: stateCur, prev: statePrev }, smax, '', '')}<div class="att-list">${body}</div>`;
    attBusy = false; $('attBtn').disabled = false;
  }
  $('attBtn').addEventListener('click', compare);

  // ---- map -------------------------------------------------------------------------------
  let refreshMap = () => {};
  const renderChip = () => {
    const c = $('selChip');
    if (!selId) { c.hidden = true; c.innerHTML = ''; return; }
    c.hidden = false;
    c.innerHTML = `<span><i class="sw" style="--c:${OUTLINE[level]}"></i>${esc(L()['mx.sel'])}: <b>${esc(unitName(level, selId))}</b></span><button type="button" id="selX">${esc(L()['mx.sel.x'])}</button>`;
    $('selX').addEventListener('click', () => selectUnit(null));
  };
  const renderAll = () => { weekOut.textContent = week.value; renderChip(); renderKpis(); renderTrend(); renderRank(); refreshMap(); };
  sel.addEventListener('change', () => { $('attOut').innerHTML = ''; renderAll(); });
  week.addEventListener('input', () => { $('attOut').innerHTML = ''; renderAll(); });
  document.addEventListener('langchange', () => { fillSelect(); renderNote(); renderAll(); $('attOut').innerHTML = ''; });
  renderAll();
  wireAssistant(getLang, T, () => ({ disease: sel.value, week: +week.value, demo: false }));
  $('layersBtn').addEventListener('click', () => {
    const b = $('layersBody'); b.hidden = !b.hidden; $('layersBtn').setAttribute('aria-expanded', String(!b.hidden));
  });
  $('bubSit').hidden = !hasUsual;
  $('divGroup').hidden = levels.length < 2;

  let cfg;
  try {
    const r = await fetch('/api/maps-config');
    if (!r.ok) throw new Error(r.status);
    cfg = await r.json();
  } catch { el.innerHTML = '<p class="map-off">Azure Maps key not configured (see README).</p>'; return; }

  const map = new atlas.Map(el, {
    bounds: SP_BOUNDS, padding: pad(), minZoom: 5, style: 'night', language: getLang() === 'pt' ? 'pt-BR' : getLang(),
    authOptions: { authType: 'subscriptionKey', subscriptionKey: cfg.key },
  });
  document.addEventListener('langchange', e => map.setStyle({ language: e.detail === 'pt' ? 'pt-BR' : e.detail }));

  map.events.add('ready', () => {
    const ds = new atlas.source.DataSource();    // municipality points: bubbles and heat map
    const dsA = new atlas.source.DataSource();   // polygons of the chosen division, carrying the numbers of the week
    const dsS = new atlas.source.DataSource();   // the selected polygon
    const dsN = new atlas.source.DataSource();   // labels of the chosen division
    map.sources.add([ds, dsA, dsS, dsN]);
    // areas sit under the base-map labels, outline of the chosen division in its own color (as in the SES-SP Mapa da Saude)
    const fill = new atlas.layer.PolygonLayer(dsA, null, { fillOpacity: 0.6, fillColor: '#475569' });
    const outline = new atlas.layer.LineLayer(dsA, null, { strokeColor: OUTLINE.municipio, strokeWidth: 1.1 });
    const selLine = new atlas.layer.LineLayer(dsS, null, { strokeColor: '#f472b6', strokeWidth: 3.2 });
    map.layers.add([fill, outline, selLine], 'labels');

    const heat = new atlas.layer.HeatMapLayer(ds, null, {
      radius: 24, opacity: 0.8, visible: false,
      weight: ['interpolate', ['linear'], ['get', 'cases'], 0, 0, 30, 0.35, 300, 1],
      color: ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.25, '#22d3ee', 0.5, '#a78bfa', 0.75, '#f472b6', 1, '#fb923c'],
    });
    const bubbles = new atlas.layer.BubbleLayer(ds, null, { opacity: 0.75, strokeColor: 'white', strokeWidth: 1, visible: false });
    const names = new atlas.layer.SymbolLayer(dsN, null, {
      minZoom: 7.5, visible: false, iconOptions: { image: 'none' },
      textOptions: { textField: ['get', 'nm'], size: 11, color: '#ffffff', haloColor: '#07080d', haloWidth: 1.2, offset: [0, 1.4], allowOverlap: false },
    });
    map.layers.add([heat, bubbles, names]);

    const metric = () => document.querySelector('input[name=met]:checked').value;
    const p98 = vals => { const s = [...vals].sort((a, b) => a - b); return Math.max(1, s[Math.floor(s.length * 0.98)] || 1); };
    const incRamp = hi => ['interpolate', ['linear'], ['get', 'inc'], 0, '#22d3ee', hi * 0.35, '#a78bfa', hi * 0.7, '#f472b6', hi, '#fb923c'];
    let feats = null, queued = false;

    function draw() {
      queued = false;
      if (!feats) return;
      const d = sel.value, w = +week.value, m = metric(), muni = level === 'municipio';
      const feat = [], incs = [];
      groupsFor(level).forEach((rs, id) => {
        const g = feats.get(id); if (!g) return;
        const x = metrics(rs, d, w); incs.push(x.inc);
        feat.push({ type: 'Feature', geometry: g.geometry, properties: { id, name: unitName(level, id), cases: x.cases, inc: x.inc, n: x.n, above: x.above, share: x.share, st: muni ? st(rs[0], d, w) : -1 } });
      });
      dsA.clear(); dsA.add({ type: 'FeatureCollection', features: feat });
      const hi = p98(incs);
      fill.setOptions({
        fillColor: m === 'sit'
          ? (muni ? ['match', ['get', 'st'], 2, '#fb7185', 1, '#94a3b8', 0, '#38bdf8', '#475569']
            : ['step', ['get', 'share'], '#94a3b8', 0.0001, '#fde68a', 0.1, '#fbbf24', 0.25, '#fb923c', 0.5, '#fb7185'])
          : ['case', ['<=', ['get', 'cases'], 0], 'rgba(100,116,139,0.18)', incRamp(hi)],
      });
      $('lo').textContent = '0'; $('hi').textContent = Math.round(hi);
      $('legInc').hidden = m !== 'inc';
      $('legSit').hidden = !(m === 'sit' && muni);
      $('legShare').hidden = !(m === 'sit' && !muni);

      // selection outline
      dsS.clear();
      if (selId && feats.get(selId)) dsS.add({ type: 'Feature', geometry: feats.get(selId).geometry, properties: {} });

      // municipality bubbles / heat map (always at municipality grain)
      ds.clear();
      ds.add({ type: 'FeatureCollection', features: rows.map(r => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] },
        properties: { nm: r.name, name: `${r.name} - SP`, inc: inc4(r, d, w), cases: c4(r, d, w), st: st(r, d, w) } })) });
      if (m === 'sit') {
        bubbles.setOptions({ color: ['match', ['get', 'st'], 2, '#fb7185', 1, '#94a3b8', 0, '#38bdf8', '#475569'],
          radius: ['interpolate', ['linear'], ['get', 'cases'], 0, 3, 20, 8, 200, 18, 2000, 34] });
      } else {
        const bhi = p98(rows.map(r => inc4(r, d, w)));
        bubbles.setOptions({ color: incRamp(bhi), radius: ['interpolate', ['linear'], ['get', 'inc'], 0, 5, bhi, 26] });
      }
    }
    refreshMap = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };   // sliders fire many events: draw once per frame

    async function setLevel(lv) {
      level = lv; selId = null;
      const geo = await loadGeo(lv);
      if (level !== lv) return;                       // another level was chosen meanwhile
      feats = geo;
      outline.setOptions({ strokeColor: OUTLINE[lv], strokeWidth: lv === 'municipio' ? 1.1 : 2.6 });
      names.setOptions({ minZoom: lv === 'municipio' ? 7.5 : 0 });
      const labels = [];
      groupsFor(lv).forEach((rs, id) => {
        const lat = rs.reduce((a, r) => a + r.lat, 0) / rs.length, lon = rs.reduce((a, r) => a + r.lon, 0) / rs.length;
        labels.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: { nm: unitLabel(lv, id) } });
      });
      dsN.clear(); dsN.add({ type: 'FeatureCollection', features: labels });
      map.setCamera({ bounds: SP_BOUNDS, padding: pad(), type: 'ease', duration: 500 });
      renderAll();
    }

    selectUnit = id => {
      selId = id || null;
      if (selId && feats?.get(selId)) map.setCamera({ bounds: feats.get(selId).bbox, padding: pad(50), maxZoom: 10.5, type: 'ease', duration: 700 });
      else map.setCamera({ bounds: SP_BOUNDS, padding: pad(), type: 'ease', duration: 600 });
      renderAll();
    };

    document.querySelectorAll('input[name=div]').forEach(i => i.addEventListener('change', e => { if (e.target.checked) setLevel(e.target.value); }));
    document.querySelectorAll('input[name=met]').forEach(i => i.addEventListener('change', refreshMap));
    $('lyFill').addEventListener('change', e => fill.setOptions({ visible: e.target.checked }));
    $('lyBub').addEventListener('change', e => bubbles.setOptions({ visible: e.target.checked }));
    $('lyHeat').addEventListener('change', e => heat.setOptions({ visible: e.target.checked }));
    $('lyNames').addEventListener('change', e => names.setOptions({ visible: e.target.checked }));

    const popup = new atlas.Popup({ closeButton: false });
    const props = e => { const s = e.shapes && e.shapes[0]; return s ? (s.getProperties ? s.getProperties() : s.properties) : null; };
    const sitText = (l, s) => (s === 2 ? l['map.sit.above'] : s === 0 ? l['map.sit.below'] : s === 1 ? l['map.sit.usual'] : l['map.sit.na']);
    map.events.add('mousemove', bubbles, e => {
      const p = props(e); if (!p) return;
      const l = L();
      popup.setOptions({ position: e.position, content: `<div class="pop"><b>${esc(p.name)}</b><br>${p.inc} / 100k<br>${p.cases} ${esc(l['map.cases4'])} · ${esc(sitText(l, p.st))}</div>` });
      popup.open(map);
    });
    map.events.add('mouseleave', bubbles, () => popup.close());
    // areas: hover card with the division's numbers, click to select (click again to clear)
    map.events.add('mousemove', fill, e => {
      if ($('lyBub').checked) return;                 // bubbles on top own the hover
      const p = props(e); if (!p) return;
      const l = L(), muni = level === 'municipio';
      const extra = muni ? `${p.cases} ${esc(l['map.cases4'])} · ${esc(sitText(l, p.st))}`
        : `${nf(p.cases)} ${esc(l['map.cases4'])}${hasUsual ? `<br>${esc(l['mx.pop.above'].replace('{a}', p.above).replace('{n}', p.n).replace('{p}', Math.round(p.share * 100)))}` : ''}`;
      popup.setOptions({ position: e.position, content: `<div class="pop"><b>${esc(p.name)}</b><br>${p.inc} / 100k<br>${extra}</div>` });
      popup.open(map);
    });
    map.events.add('mouseleave', fill, () => popup.close());
    map.events.add('click', fill, e => { const p = props(e); if (p) selectUnit(selId === String(p.id) ? null : String(p.id)); });

    // the panel can be opened after the map was created: re-fit once it has its real size
    window.addEventListener('resize', () => map.setCamera({ bounds: SP_BOUNDS, padding: pad() }), { once: true });
    setLevel('municipio');
  });
}

function wireAssistant(getLang, T, ctx) {
  const form = $('ai'), q = $('q'), out = $('answer');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const question = q.value.trim();
    if (!question) return;
    out.textContent = T[getLang()]['ai.thinking'];
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question, lang: getLang(), context: ctx() }) });
      if (!r.ok) throw new Error(r.status);
      out.textContent = (await r.json()).answer;
    } catch { out.textContent = T[getLang()]['ai.error']; }
  });
}
