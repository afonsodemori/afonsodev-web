// Builds the static site into dist/: copies public/ and src/assets/, renders one page per language,
// the 404 page and sitemap.xml. No dependencies: run with `node scripts/build.mjs` (or `make build`).
//
// Every `/assets/...` reference in the pages, the CSS and manifest.json gets a `?v=<content hash>`, so nginx can let
// browsers cache assets for a year: a changed file gets a new URL.

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import layout from '../src/templates/layout.mjs';
import page from '../src/templates/page.mjs';
import notFound from '../src/templates/404.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

const site = {
  origin: 'https://afonso.dev',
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

/** Content hash of each file under dist/assets/, by URL path, e.g. '/assets/css/site.css' → '3f9a1c2b'. */
const versions = new Map();
const hash = (content) => createHash('sha256').update(content).digest('hex').slice(0, 8);

/** Adds `?v=<hash>` to every `/assets/...` URL in `text`. Fails on a file that doesn't exist or isn't hashed yet. */
function versionAssets(text, file) {
  return text.replace(/\/assets\/[\w./-]+/g, (url) => {
    if (!versions.has(url)) throw new Error(`${file}: ${url} is not a built asset`);
    return `${url}?v=${versions.get(url)}`;
  });
}

function write(file, content) {
  const target = join(DIST, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, /\.(html|json)$/.test(file) ? versionAssets(content, file) : content);
  console.log(`  dist/${file}`);
}

// 1. Start clean, copy static files and version the assets. CSS goes last: its url()s point at fonts and icons, so
//    those must be hashed before the CSS is rewritten and hashed.
rmSync(DIST, { recursive: true, force: true });
cpSync(join(ROOT, 'public'), DIST, { recursive: true });
cpSync(join(ROOT, 'src/assets'), join(DIST, 'assets'), { recursive: true });
{
  const files = readdirSync(join(DIST, 'assets'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort((a, b) => (extname(a) === '.css') - (extname(b) === '.css'));
  for (const path of files) {
    const url = '/' + relative(DIST, path);
    let content = readFileSync(path);
    if (extname(path) === '.css') {
      content = versionAssets(content.toString(), url);
      writeFileSync(path, content);
    }
    versions.set(url, hash(content));
  }
  const manifest = 'manifest.json';
  if (existsSync(join(DIST, manifest))) write(manifest, readFileSync(join(DIST, manifest), 'utf8'));
}

// 2. Load translations, English as fallback.
const fallback = readJson('src/locales/en.json');
const translations = Object.fromEntries(
  site.locales.map((l) => [l.code, merge(fallback, readJson(`src/locales/${l.code}.json`))]),
);

// 3. One page per language.
for (const locale of site.locales) {
  const t = translations[locale.code];
  write(locale.file, layout({ site, locale, t, path: locale.path, body: page({ t, locale }) }));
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
