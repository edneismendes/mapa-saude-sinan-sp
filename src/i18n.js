export const LANGS = ['en', 'pt', 'es'];

// Textos compartilhados; cada módulo junta os seus em T.
export const T = {
  "en": {
    "map.title": "Mapa da Saúde, open data edition",
    "map.sub": "A public companion to my work: weekly notification counts from Sinan, published by DATASUS / Ministry of Health as open files, with no personal identification. Aggregated by municipality, rendered on Azure Maps.",
    "map.mode": "View",
    "map.mode.inc": "Incidence per 100k",
    "map.mode.sit": "Situation vs usual",
    "map.sit.below": "Below usual",
    "map.sit.usual": "Usual",
    "map.sit.above": "Above usual",
    "map.sit.na": "Not enough history",
    "map.cases4": "cases in 4 weeks",
    "map.method.usual": "Usual range: for each week, the last 4 weeks of cases are compared with the same 4 weeks in up to 5 previous years. Above usual means higher than the third quartile of those years, below usual means lower than the first quartile. At least 3 previous years are required, and fewer than 5 cases are never flagged, so small towns do not swing the picture. Limits: the history is short and includes record-epidemic years, which widens the usual range; the most recent weeks are still being entered and look lower than they will end up; it shows what was notified to Sinan, not true incidence.",
    "map.disease": "Disease",
    "map.year": "Epi. week window",
    "map.demo": "Illustrative demo data until the open-data pipeline is connected. Not for health decisions.",
    "map.real": "Sinan open data, year {year}: weekly counts by symptom-onset week and municipality of residence (4-week window per 100k, IBGE population {pop}). Preliminary; under-reporting not corrected; small municipalities swing widely. Does not replace official bulletins.",
    "map.method.t": "Method",
    "map.method.b": "Counts by epidemiological week of symptom onset and municipality of residence · usual range from the median and quartiles of the same week in previous years · incidence per 100k from IBGE population · current-year data is preliminary and under-reporting is not corrected. Inspired by the Sinan methodology of SymptomPulse (TechTrials).",
    "map.legend": "Cases per 100k",
    "ai.title": "Ask the data assistant",
    "ai.hint": "Powered by Azure AI Foundry. It explains the methodology and the numbers on this map; it does not give medical advice.",
    "ai.placeholder": "e.g. What does the usual range mean?",
    "ai.send": "Ask",
    "ai.thinking": "Thinking…",
    "ai.error": "The assistant is offline right now."
  },
  "pt": {
    "map.title": "Mapa da Saúde, edição dados abertos",
    "map.sub": "Um complemento público do meu trabalho: contagem semanal de notificações do Sinan, publicada pelo DATASUS / Ministério da Saúde como arquivos abertos, sem identificação de pessoas. Agregada por município e exibida no Azure Maps.",
    "map.mode": "Visão",
    "map.mode.inc": "Incidência por 100 mil",
    "map.mode.sit": "Situação em relação ao usual",
    "map.sit.below": "Abaixo do usual",
    "map.sit.usual": "Usual",
    "map.sit.above": "Acima do usual",
    "map.sit.na": "Histórico insuficiente",
    "map.cases4": "casos em 4 semanas",
    "map.method.usual": "Faixa usual: para cada semana, os casos das últimas 4 semanas são comparados com as mesmas 4 semanas de até 5 anos anteriores. Acima do usual é maior que o terceiro quartil desses anos, abaixo do usual é menor que o primeiro quartil. São exigidos pelo menos 3 anos anteriores, e menos de 5 casos nunca são sinalizados, para que cidades pequenas não distorçam o quadro. Limites: o histórico é curto e inclui anos de epidemia recorde, o que alarga a faixa usual; as semanas mais recentes ainda estão sendo digitadas e parecem menores do que ficarão; o mapa mostra o notificado ao Sinan, não a incidência real.",
    "map.disease": "Agravo",
    "map.year": "Janela de semanas epidemiológicas",
    "map.demo": "Dados de demonstração ilustrativos até a conexão do pipeline de dados abertos. Não use para decisões de saúde.",
    "map.real": "Dados abertos do Sinan, ano {year}: contagem semanal por semana de início dos sintomas e município de residência (janela de 4 semanas por 100 mil, população IBGE {pop}). Preliminar; subnotificação não corrigida; municípios pequenos oscilam muito. Não substitui os boletins oficiais.",
    "map.method.t": "Método",
    "map.method.b": "Contagem por semana epidemiológica de início dos sintomas e município de residência · faixa usual pela mediana e quartis da mesma semana nos anos anteriores · incidência por 100 mil com população do IBGE · dados do ano corrente são preliminares e a subnotificação não é corrigida. Inspirado na metodologia do Sinan do SymptomPulse (TechTrials).",
    "map.legend": "Casos por 100 mil",
    "ai.title": "Pergunte ao assistente de dados",
    "ai.hint": "Com tecnologia Azure AI Foundry. Explica a metodologia e os números deste mapa; não dá orientação médica.",
    "ai.placeholder": "ex.: O que significa a faixa usual?",
    "ai.send": "Perguntar",
    "ai.thinking": "Pensando…",
    "ai.error": "O assistente está offline no momento."
  },
  "es": {
    "map.title": "Mapa da Saúde, edición datos abiertos",
    "map.sub": "Un complemento público de mi trabajo: conteo semanal de notificaciones del Sinan, publicado por DATASUS / Ministerio de Salud como archivos abiertos, sin identificación de personas. Agregado por municipio y mostrado en Azure Maps.",
    "map.mode": "Vista",
    "map.mode.inc": "Incidencia por 100 mil",
    "map.mode.sit": "Situación frente a lo habitual",
    "map.sit.below": "Bajo lo habitual",
    "map.sit.usual": "Habitual",
    "map.sit.above": "Sobre lo habitual",
    "map.sit.na": "Historial insuficiente",
    "map.cases4": "casos en 4 semanas",
    "map.method.usual": "Rango habitual: para cada semana, los casos de las últimas 4 semanas se comparan con las mismas 4 semanas de hasta 5 años previos. Sobre lo habitual es mayor que el tercer cuartil de esos años, bajo lo habitual es menor que el primer cuartil. Se exigen al menos 3 años previos y menos de 5 casos nunca se señalan, para que los municipios pequeños no distorsionen el cuadro. Límites: el historial es corto e incluye años de epidemia récord, lo que ensancha el rango habitual; las semanas más recientes aún se están digitando y parecen menores de lo que serán; el mapa muestra lo notificado al Sinan, no la incidencia real.",
    "map.disease": "Enfermedad",
    "map.year": "Ventana de semanas epidemiológicas",
    "map.demo": "Datos de demostración ilustrativos hasta conectar el pipeline de datos abiertos. No usar para decisiones de salud.",
    "map.real": "Datos abiertos del Sinan, año {year}: conteo semanal por semana de inicio de síntomas y municipio de residencia (ventana de 4 semanas por 100 mil, población IBGE {pop}). Preliminar; subregistro no corregido; los municipios pequeños oscilan mucho. No sustituye los boletines oficiales.",
    "map.method.t": "Método",
    "map.method.b": "Conteo por semana epidemiológica de inicio de síntomas y municipio de residencia · rango habitual por mediana y cuartiles de la misma semana en años previos · incidencia por 100 mil con población del IBGE · los datos del año en curso son preliminares y no se corrige el subregistro. Inspirado en la metodología Sinan de SymptomPulse (TechTrials).",
    "map.legend": "Casos por 100 mil",
    "ai.title": "Pregunta al asistente de datos",
    "ai.hint": "Con tecnología Azure AI Foundry. Explica la metodología y los números de este mapa; no da consejo médico.",
    "ai.placeholder": "p. ej.: ¿Qué significa el rango habitual?",
    "ai.send": "Preguntar",
    "ai.thinking": "Pensando…",
    "ai.error": "El asistente está fuera de línea por ahora."
  }
};

export function detectLang() {
  try { const s = localStorage.getItem('lang'); if (LANGS.includes(s)) return s; } catch {}
  const n = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS.includes(n) ? n : 'en';
}

export function applyLang(lang) {
  const d = T[lang];
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { const v = d[el.dataset.i18n]; if (v) el.textContent = v; });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = d[el.dataset.i18nPh] || ''; });
  document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  try { localStorage.setItem('lang', lang); } catch {}
}
