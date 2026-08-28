/* Dependency-free smoke checks. Run with `npm test`.
 *
 * These guard the i18n layer: every key referenced by index.html or app.js
 * must exist, every locale must carry the same key set, and placeholders
 * must line up across translations.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(join(root, name), 'utf8');

let failures = 0;
function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${label}${detail ? `\n       ${detail}` : ''}`);
  }
}

/* ---- load i18n.js in a sandbox with just enough browser surface ---- */
function loadI18N() {
  const noop = () => {};
  const element = { lang: '', textContent: '', innerHTML: '', title: '', placeholder: '', childNodes: [], dataset: {}, setAttribute: noop, prepend: noop };
  const context = {
    window: {},
    navigator: { languages: ['ko'], language: 'ko' },
    localStorage: { getItem: () => null, setItem: noop },
    document: {
      documentElement: element,
      title: '',
      querySelectorAll: () => [],
      createTextNode: () => ({})
    },
    Node: { TEXT_NODE: 3 },
    console
  };
  vm.createContext(context);
  vm.runInContext(read('i18n.js'), context, { filename: 'i18n.js' });
  return context.window.I18N;
}

const I18N = loadI18N();
const locales = Object.keys(I18N.messages);
const base = 'ko';

console.log('i18n catalogue');
check('at least two locales are registered', locales.length >= 2, `found: ${locales.join(', ')}`);
check('every locale has a display label', locales.every(code => I18N.locales[code]?.label && I18N.locales[code]?.lang));

/* ---- key sets must match across locales ---- */
const baseKeys = new Set(Object.keys(I18N.messages[base]));
for (const locale of locales) {
  if (locale === base) continue;
  const keys = new Set(Object.keys(I18N.messages[locale]));
  const missing = [...baseKeys].filter(key => !keys.has(key));
  const extra = [...keys].filter(key => !baseKeys.has(key));
  check(`${locale} defines every ${base} key`, missing.length === 0, `missing: ${missing.join(', ')}`);
  check(`${locale} defines no unknown keys`, extra.length === 0, `unknown: ${extra.join(', ')}`);
}

/* ---- {0}, {1}, ... placeholders must line up ---- */
const placeholders = value => [...new Set(String(value).match(/\{\d+\}/g) || [])].sort().join(',');
for (const locale of locales) {
  if (locale === base) continue;
  const mismatched = [...baseKeys].filter(key =>
    placeholders(I18N.messages[base][key]) !== placeholders(I18N.messages[locale][key] ?? ''));
  check(`${locale} placeholders match ${base}`, mismatched.length === 0, `mismatched: ${mismatched.join(', ')}`);
}

/* ---- keys referenced by the markup must exist ---- */
const html = read('index.html');
const htmlKeys = [...html.matchAll(/data-i18n(?:-html|-node|-title|-aria-label|-placeholder)?="([^"]+)"/g)].map(m => m[1]);
const unknownHtml = [...new Set(htmlKeys)].filter(key => !baseKeys.has(key));
console.log('\nindex.html');
check('markup references only known keys', unknownHtml.length === 0, `unknown: ${unknownHtml.join(', ')}`);
check('markup carries i18n hooks', htmlKeys.length > 150, `found ${htmlKeys.length}`);

/* ---- keys referenced by app.js must exist ---- */
const app = read('app.js');
const appKeys = [...app.matchAll(/\bT\((['`])([a-zA-Z][\w.]*)\1/g)].map(m => m[2]);
const unknownApp = [...new Set(appKeys)].filter(key => !baseKeys.has(key));
console.log('\napp.js');
check('runtime strings reference only known keys', unknownApp.length === 0, `unknown: ${unknownApp.join(', ')}`);
check('no untranslated Hangul literals remain', !/[가-힣]/.test(app));
check('no untranslated Hangul literals remain in index.html',
  ![...html.matchAll(/[가-힣]/g)].length || html.split('\n').every(line => !/[가-힣]/.test(line) || /data-i18n|<title>|timeReadout/.test(line)));

/* ---- rune readings ---- */
console.log('\nrune readings');
const runeNames = [...app.matchAll(/\['[^']*', '[^']*', '([^']*)'\]/g)].map(m => m[1]);
check('rune sets were parsed', runeNames.length === 69, `found ${runeNames.length}`);
for (const locale of locales) {
  if (locale === base) continue;
  const missing = runeNames.filter(name => !I18N.runeReadings[locale][name]);
  check(`${locale} has a reading for every rune`, missing.length === 0, `missing: ${missing.join(', ')}`);
}

/* ---- translation lookup behaviour ---- */
console.log('\nlookup');
check('t() interpolates positional arguments', I18N.t('align.count', 3).includes('3'));
check('t() falls back to the key when unknown', I18N.t('no.such.key') === 'no.such.key');

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
