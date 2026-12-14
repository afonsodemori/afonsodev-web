import { esc, each } from '../lib/html.mjs';

/** `<time>` for a { date, label } pair from the locale file. */
const time = (d) => `<time datetime="${esc(d.date)}">${esc(d.label)}</time>`;

const period = (t, { start, end }) => `${time(start)} – ${end ? time(end) : esc(t.ui.present)}`;

/** Label/value pairs, e.g. contact details, languages and skills. */
const pairs = (items) =>
  `<dl>${each(items, ([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`)}</dl>`;

const bullets = (items) => (items?.length ? `<ul>${each(items, (b) => `<li>${esc(b)}</li>`)}</ul>` : '');

/** Jobs always shown; the rest go in a collapsed "earlier career" block. */
const RECENT_JOBS = 3;

const job = (t, job) => `<article>
          <h3>${esc(job.role || job.company)}</h3>
          <p class="meta">${job.role ? `${esc(job.company)} · ` : ''}${esc(job.place)} · ${period(t, job)}</p>
          ${bullets(job.bullets)}
          ${job.tech?.length ? `<p><strong>${esc(t.ui.technologies)}:</strong> ${esc(job.tech.join(', '))}</p>` : ''}
        </article>`;

function experience(t) {
  const recent = t.experience.slice(0, RECENT_JOBS);
  const earlier = t.experience.slice(RECENT_JOBS);
  return `${each(recent, (j) => job(t, j))}${
    earlier.length
      ? `
        <details class="earlier">
          <summary><span class="earlier-show">${esc(t.ui.earlierShow)}</span><span class="earlier-hide">${esc(
            t.ui.earlierHide,
          )}</span></summary>
          ${each(earlier, (j) => job(t, j))}
        </details>`
      : ''
  }`;
}

/**
 * The single page of each language: profile, resume sections and contact form.
 * @param {{ t: object }} ctx
 */
export default function page({ t }) {
  const { profile } = t;
  const email = profile.details.find((d) => d.href?.startsWith('mailto:'));

  return `      <section class="intro" aria-labelledby="name">
        <h1 id="name">${esc(profile.fullName)}</h1>
        <p class="headline">${esc(profile.headline)}</p>
        ${pairs(
          profile.details.map((d) => [d.label, d.href ? `<a href="${esc(d.href)}">${esc(d.text)}</a>` : esc(d.text)]),
        )}
      </section>

      <section aria-labelledby="profile">
        <h2 id="profile">${esc(t.ui.profile)}</h2>
        <p>${esc(profile.summary)}</p>
      </section>

      <section aria-labelledby="experience">
        <h2 id="experience">${esc(t.ui.experience)}</h2>
        ${experience(t)}
      </section>

      <section aria-labelledby="education">
        <h2 id="education">${esc(t.ui.education)}</h2>
        ${each(
          t.education,
          (edu) => `<article>
          <h3>${esc(edu.title)}${edu.note ? ` <span class="note">(${esc(edu.note)})</span>` : ''}</h3>
          <p class="meta">${esc(edu.school)} · ${period(t, edu)}</p>
          ${bullets(edu.bullets)}
        </article>`,
        )}
      </section>

      <section aria-labelledby="languages">
        <h2 id="languages">${esc(t.ui.languages)}</h2>
        ${pairs(t.languages.map((l) => [l.name, esc(l.level)]))}
      </section>

      <section aria-labelledby="skills">
        <h2 id="skills">${esc(t.ui.skills)}</h2>
        ${pairs(t.skills.map((s) => [s.group, esc(s.items.join(', '))]))}
      </section>

      <section aria-labelledby="contact">
        <h2 id="contact">${esc(t.ui.contact)}</h2>
        <form class="contact-form" ${Object.entries(t.contact.messages)
          .map(([key, text]) => `data-msg-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${esc(text)}"`)
          .join(' ')}>
          <p>
            <label for="contact-name">${esc(t.contact.name)}</label>
            <input id="contact-name" name="name" type="text" autocomplete="name" required />
          </p>
          <p>
            <label for="contact-email">${esc(t.contact.email)}</label>
            <input id="contact-email" name="email" type="email" autocomplete="email" required />
          </p>
          <p>
            <label for="contact-subject">${esc(t.contact.subject)}</label>
            <input id="contact-subject" name="subject" type="text" required />
          </p>
          <p>
            <label for="contact-message">${esc(t.contact.message)}</label>
            <textarea id="contact-message" name="message" rows="8" required></textarea>
          </p>
          <div class="turnstile"></div>
          <p><button type="submit" disabled>${esc(t.contact.submit)}</button></p>
          <p role="status" aria-live="polite" hidden></p>
        </form>
        <p>${esc(t.contact.emailInstead)} <a href="${esc(email.href)}">${esc(email.text)}</a></p>
      </section>
      <script src="/assets/js/contact.js" defer></script>
      <script src="/assets/js/page.js" defer></script>`;
}
