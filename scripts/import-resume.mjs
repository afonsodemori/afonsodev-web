// Imports the resume from the published Markdown files into the resume keys of src/locales/<lang>.json.
// Other keys (meta, contact, notFound and the ui labels not found in the resume) are left as they are.
//
//   node scripts/import-resume.mjs                 # fetch all languages from static.afonso.dev
//   node scripts/import-resume.mjs es ./cv-es.md   # one language from a local file
//
// The parser expects the resume's fixed structure and stops with the line number on anything else.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = (lang) => `https://static.afonso.dev/afonso-de-mori-cv-${lang}-full.md`;
const LANGS = ['en', 'es', 'pt'];

const MONTHS = {
  en: ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
};

// Section headings (h2) in the order the resume has them, mapped to the locale key they fill.
const SECTIONS = ['profile', 'experience', 'education', 'languages', 'skills'];

/** Remove Markdown escapes and emphasis: `\|` → `|`, `**a**` → `a`. */
const plain = (s) =>
  s
    .replace(/\\([\\`*_{}[\]()#+\-.!|:])/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1$2')
    .trim();

/** `**Label:** value` → { label, value } (value still in Markdown). */
const labelled = (s) => {
  const m = s.match(/^\*\*(.+?):\*\*\s*(.*)$/);
  return m && { label: plain(m[1]), value: m[2].trim() };
};

/** `[text](href)` → { text, href }; otherwise { text }. */
const link = (md) => {
  const m = md.match(/^\[(.+?)\]\((.+?)\)$/);
  return m ? { text: plain(m[1]), href: m[2] } : { text: plain(md) };
};

/** `AFONSO DE MORI` → `Afonso de Mori` (Portuguese particles stay lowercase). */
const nameCase = (s) =>
  s
    .toLowerCase()
    .split(' ')
    .map((w) => (['de', 'da', 'do', 'das', 'dos', 'e'].includes(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ');

/** `PERFIL` → `Perfil` */
const sentenceCase = (s, lang) => {
  const lower = s.toLocaleLowerCase(lang);
  return lower[0].toLocaleUpperCase(lang) + lower.slice(1);
};

export function parse(markdown, lang) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  let n = 0; // next line to read
  let at = 0; // line being parsed, for error messages
  const fail = (msg) => {
    throw new Error(`${lang}: line ${at + 1}: ${msg}: ${JSON.stringify(lines[at] ?? '')}`);
  };

  /** "octubre de 2023" → { date: "2023-10", label: "octubre de 2023" }; "2014" → { date: "2014", ... } */
  const date = (label) => {
    const year = label.match(/^(\d{4})$/);
    if (year) return { date: year[1], label };
    const m = label.match(/^(\p{L}+)(?: de)? (\d{4})$/u);
    const month = m && MONTHS[lang].indexOf(m[1].toLocaleLowerCase(lang)) + 1;
    if (!month) fail(`unknown date "${label}"`);
    return { date: `${m[2]}-${String(month).padStart(2, '0')}`, label };
  };
  /** "July 2016 – June 2018", "2014–2016" → { start, end } */
  const period = (text) => {
    const parts = text.split(/\s*–\s*/);
    if (parts.length !== 2) fail('expected "start – end"');
    return { start: date(parts[0]), end: date(parts[1]) };
  };

  // Line helpers: skip blank lines, then read a line of the expected kind.
  const skip = () => {
    while (n < lines.length && lines[n].trim() === '') n++;
  };
  const peek = () => (skip(), (at = n), lines[n] ?? '');
  const take = (re, what) => {
    const m = peek().match(re);
    if (!m) fail(`expected ${what}`);
    n++;
    return m;
  };
  const bullets = () => {
    const out = [];
    while (peek().startsWith('* ')) out.push(lines[n++].slice(2).trim());
    return out;
  };

  const resume = { ui: {}, profile: {}, experience: [], education: [], languages: [], skills: [] };

  // Header: name, headline, "**Label:** value" details.
  resume.profile.fullName = nameCase(plain(take(/^# (.+)$/, 'name heading')[1]));
  resume.profile.headline = plain(take(/^\*\*([^*:]+)\*\*$/, 'headline')[1]);
  resume.profile.details = [];
  while (labelled(peek())) {
    const { label, value } = labelled(lines[n++]);
    const detail = { label, ...link(value) };
    if (!detail.href && /^\+[\d ]+/.test(detail.text)) detail.href = `tel:${detail.text.match(/^\+[\d ]+/)[0].replace(/ /g, '')}`;
    resume.profile.details.push(detail);
  }

  for (const key of SECTIONS) {
    resume.ui[key] = sentenceCase(plain(take(/^## (.+)$/, `"${key}" section`)[1]), lang);

    if (key === 'profile') {
      const summary = [];
      while (peek() && !peek().startsWith('#')) summary.push(plain(lines[n++]));
      resume.profile.summary = summary.join(' ');
    }

    if (key === 'experience') {
      while (peek().startsWith('### ')) {
        const [company, place] = plain(take(/^### (.+)$/, 'company')[1]).split(/\s*\|\s*/);
        const parts = plain(take(/^#### (.+)$/, 'role and period')[1]).split(/\s*\|\s*/);
        const job = { company, place, role: parts.length > 1 ? parts[0] : '', ...period(parts.at(-1)), bullets: [] };
        for (const bullet of bullets()) {
          const item = labelled(bullet);
          if (item && /^(technologies|tecnologías|tecnologias)$/i.test(item.label)) {
            resume.ui.technologies = item.label;
            job.tech = plain(item.value).replace(/\.$/, '').split(/,\s*/);
          } else {
            job.bullets.push(plain(bullet));
          }
        }
        resume.experience.push(job);
      }
    }

    if (key === 'education') {
      while (peek().startsWith('### ')) {
        const heading = take(/^### (.+)$/, 'degree')[1];
        const note = heading.match(/\*\(([^)]+)\)\*/);
        const title = plain(heading.replace(/\s*\*\([^)]+\)\*/, ''));
        const [school, years] = plain(take(/^#### (.+)$/, 'school and years')[1]).split(/\s*\|\s*/);
        resume.education.push({ title, note: note ? note[1] : '', school, ...period(years), bullets: bullets().map(plain) });
      }
    }

    if (key === 'languages' || key === 'skills') {
      for (const bullet of bullets()) {
        const item = labelled(bullet) ?? fail('expected "**Label:** value"');
        resume[key].push(
          key === 'languages'
            ? { name: item.label, level: plain(item.value) }
            : { group: item.label, items: plain(item.value).split(/,\s*/) },
        );
      }
    }
  }

  // Footer: "*Updated: December 2026 — [link](…)*"
  const updated = take(/^\*(.+?):\s*(.+?)\s*—/, '"Updated: …" line');
  const when = date(plain(updated[2]));
  resume.updated = { label: plain(updated[1]), date: when.date, text: when.label };
  if (peek() !== '') fail('unexpected content after the "Updated" line');

  return resume;
}

/** Write the parsed resume into the locale file, keeping every key it doesn't own. */
function save(lang, resume) {
  const file = join(ROOT, `src/locales/${lang}.json`);
  const locale = JSON.parse(readFileSync(file, 'utf8'));
  const { ui, profile, ...rest } = resume;
  locale.ui = { ...locale.ui, ...ui };
  locale.profile = { ...(lang === 'en' ? { name: locale.profile?.name } : {}), ...profile };
  Object.assign(locale, rest);
  writeFileSync(file, JSON.stringify(locale, null, 2) + '\n');
  console.log(`  src/locales/${lang}.json`);
}

const [lang, path] = process.argv.slice(2);
if (lang && !LANGS.includes(lang)) throw new Error(`unknown language "${lang}" (expected ${LANGS.join(', ')})`);

for (const l of lang ? [lang] : LANGS) {
  let markdown;
  if (path) {
    markdown = readFileSync(path, 'utf8');
  } else {
    const res = await fetch(SOURCE(l));
    if (!res.ok) throw new Error(`${SOURCE(l)}: HTTP ${res.status}`);
    markdown = await res.text();
  }
  save(l, parse(markdown, l));
}
