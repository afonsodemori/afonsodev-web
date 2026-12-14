import { esc, each } from '../lib/html.mjs';

/**
 * Wraps a page body in the shared document: <head> (SEO, alternates, JSON-LD), header, main and footer.
 * @param {{ site: object, locale: object, t: object, path: string, body: string, nav?: boolean }} ctx
 */
export default function layout({ site, locale, t, path, body, nav = true }) {
  const url = site.origin + path;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: t.profile.fullName,
    alternateName: t.profile.name,
    jobTitle: t.profile.headline,
    url: site.origin,
    sameAs: t.profile.details.map((d) => d.href).filter((href) => href?.startsWith('https://')),
  };

  return `<!doctype html>
<html lang="${esc(t.meta.lang)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(t.meta.title)}</title>
    <meta name="description" content="${esc(t.meta.description)}" />
    <link rel="canonical" href="${esc(url)}" />
    ${each(site.locales, (l) => `<link rel="alternate" hreflang="${esc(l.code)}" href="${esc(site.origin + l.path)}" />`)}
    <link rel="alternate" hreflang="x-default" href="${esc(site.origin)}/" />
    <meta property="og:type" content="profile" />
    <meta property="og:title" content="${esc(t.meta.title)}" />
    <meta property="og:description" content="${esc(t.meta.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:locale" content="${esc(t.meta.locale)}" />
    <meta name="twitter:card" content="summary" />
    <link rel="stylesheet" href="/assets/css/site.css" />
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
  </head>
  <body>
    <a class="skip-link" href="#content">${esc(t.ui.skip)}</a>
    <header class="site-header">
      <a class="site-name" href="${esc(locale.path)}">${esc(t.profile.name)}</a>
      ${
        nav
          ? `<nav aria-label="${esc(t.ui.sections)}">
        <ul>
          <li><a href="#experience">${esc(t.ui.experience)}</a></li>
          <li><a href="#education">${esc(t.ui.education)}</a></li>
          <li><a href="#skills">${esc(t.ui.skills)}</a></li>
          <li><a href="#contact">${esc(t.ui.contact)}</a></li>
        </ul>
      </nav>`
          : ''
      }
      <nav aria-label="${esc(t.ui.language)}">
        <ul>
          ${each(
            site.locales,
            (l) =>
              `<li><a href="${esc(l.path)}" hreflang="${esc(l.code)}" lang="${esc(l.code)}"${
                l.code === locale.code ? ' aria-current="page"' : ''
              }>${esc(l.label)}</a></li>`,
          )}
        </ul>
      </nav>
    </header>
    <main id="content">
${body}
    </main>
    <footer class="site-footer">
      <p>
        ${esc(t.updated.label)}: <time datetime="${esc(t.updated.date)}">${esc(t.updated.text)}</time>
      </p>
    </footer>
  </body>
</html>
`;
}
