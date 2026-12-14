import { esc, each } from '../lib/html.mjs';

// TODO: final markup for each section once the real resume data is in the locale files.

const period = (t, { start, end }) =>
  `<time datetime="${esc(start)}">${esc(start)}</time> – ${
    end ? `<time datetime="${esc(end)}">${esc(end)}</time>` : esc(t.ui.present)
  }`;

/**
 * The single page of each language: profile, resume sections and contact form.
 * @param {{ site: object, t: object }} ctx
 */
export default function page({ site, t }) {
  return `      <section aria-labelledby="profile">
        <h1 id="profile">${esc(t.profile.name)}</h1>
        <p>${esc(t.profile.headline)}</p>
        <p>${esc(t.profile.location)}</p>
        <p>${esc(t.profile.summary)}</p>
        <ul>
          ${each(t.profile.links, (link) => `<li><a href="${esc(link.href)}">${esc(link.label)}</a></li>`)}
        </ul>
      </section>

      <section aria-labelledby="experience">
        <h2 id="experience">${esc(t.ui.experience)}</h2>
        ${each(
          t.experience,
          (job) => `<article>
          <h3>${esc(job.company)}, ${esc(job.place)}</h3>
          <p>${esc(job.role)} · ${period(t, job)}</p>
          <ul>${each(job.bullets, (b) => `<li>${esc(b)}</li>`)}</ul>
          <p>${esc(t.ui.technologies)}: ${esc((job.tech ?? []).join(', '))}</p>
        </article>`,
        )}
      </section>

      <section aria-labelledby="education">
        <h2 id="education">${esc(t.ui.education)}</h2>
        <p>TODO</p>
      </section>

      <section aria-labelledby="languages">
        <h2 id="languages">${esc(t.ui.languages)}</h2>
        <p>TODO</p>
      </section>

      <section aria-labelledby="skills">
        <h2 id="skills">${esc(t.ui.skills)}</h2>
        <p>TODO</p>
      </section>

      <section aria-labelledby="contact">
        <h2 id="contact">${esc(t.ui.contact)}</h2>
        <p>${esc(t.contact.intro)}</p>
        <form method="post" action="${esc(site.contactEndpoint)}">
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
          <p><button type="submit">${esc(t.contact.submit)}</button></p>
          <p role="status" aria-live="polite" hidden></p>
        </form>
      </section>
      <script src="/assets/js/contact.js" defer></script>`;
}
