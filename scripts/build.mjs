// Builds the static site into dist/: copies public/ and src/assets/, renders one page per language,
// the 404 page and sitemap.xml. No dependencies: run with `node scripts/build.mjs` (or `make build`).

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import layout from '../src/templates/layout.mjs';
import page from '../src/templates/page.mjs';
import notFound from '../src/templates/404.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

const site = {
  origin: 'https://afonso.dev',
  contactEndpoint: 'https://api.afonso.dev/contact',
  // English is the default (served at /) and the fallback for missing keys.
  locales: [
    { code: 'en', label: 'English', path: '/', file: 'index.html' },
    { code: 'es', label: 'Español', path: '/es', file: 'es.html' },
    { code: 'pt', label: 'Português', path: '/pt', file: 'pt.html' },
  ],
};

const readJson = (file) => JSON.parse(readFileSync(join(ROOT, file), 'utf8'));

/** Deep-merge `override` over `base`. Arrays and scalars in `override` replace those in `base`. */
function merge(base, override) {
  if (!isObject(base) || !isObject(override)) return override ?? base;
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) out[key] = merge(base[key], value);
  return out;
}
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function write(file, content) {
  const target = join(DIST, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(`  dist/${file}`);
}

// 1. Start clean and copy static files.
rmSync(DIST, { recursive: true, force: true });
cpSync(join(ROOT, 'public'), DIST, { recursive: true });
cpSync(join(ROOT, 'src/assets'), join(DIST, 'assets'), { recursive: true });

// 2. Load translations, English as fallback.
const fallback = readJson('src/locales/en.json');
const translations = Object.fromEntries(
  site.locales.map((l) => [l.code, merge(fallback, readJson(`src/locales/${l.code}.json`))]),
);

// 3. One page per language.
for (const locale of site.locales) {
  const t = translations[locale.code];
  write(locale.file, layout({ site, locale, t, path: locale.path, body: page({ site, t }) }));
}

// 4. 404 page (English).
{
  const locale = site.locales[0];
  const t = { ...translations.en, meta: { ...translations.en.meta, title: translations.en.notFound.title } };
  write('404.html', layout({ site, locale, t, path: '/404', body: notFound({ locale, t }), nav: false }));
}

// 5. Sitemap with hreflang alternates.
const alternates = site.locales
  .map((l) => `<xhtml:link rel="alternate" hreflang="${l.code}" href="${site.origin}${l.path}"/>`)
  .join('');
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${site.locales.map((l) => `  <url><loc>${site.origin}${l.path}</loc>${alternates}</url>`).join('\n')}
</urlset>
`,
);
