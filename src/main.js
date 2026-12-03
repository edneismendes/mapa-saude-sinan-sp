import './style.css';
import { detectLang, applyLang, T } from './i18n.js';
import { initMap } from './map.js';

let lang = detectLang();
function setLang(l) {
  lang = l;
  applyLang(l);
  document.dispatchEvent(new CustomEvent('langchange', { detail: l }));
}
document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

applyLang(lang);
initMap({ getLang: () => lang, T });
