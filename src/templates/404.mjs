import { esc } from '../lib/html.mjs';

/** Not-found page (rendered in English only for now). */
export default function notFound({ locale, t }) {
  return `      <h1>${esc(t.notFound.title)}</h1>
      <p>${esc(t.notFound.text)} <a href="${esc(locale.path)}">${esc(t.notFound.back)}</a></p>`;
}
