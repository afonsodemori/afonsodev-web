// Contact form: loads the Turnstile bot check when the form comes near the viewport, sends the message as JSON to the
// API of the environment the page is served from, and shows the result in the form's status line.
// Texts come from the form's data-msg-* attributes, rendered from src/locales/<lang>.json (contact.messages).

(() => {
  const form = document.querySelector('form.contact-form');
  if (!form) return;

  // API and Turnstile site key for each site host. Any other host (a local preview) gets the local API and
  // Turnstile's public test key, which always passes.
  const ENVIRONMENTS = {
    'afonso.dev': { api: 'https://api.afonso.dev', sitekey: '0x4AAAAAACYga6jKWHDk8SGH' },
    'staging.afonso.dev': { api: 'https://api.staging.afonso.dev', sitekey: '0x4AAAAAACkkrRDGldRdAsLC' },
  };
  const LOCAL = { api: 'http://api.afonsodev.localhost:8080', sitekey: '1x00000000000000000000AA' };
  const env = ENVIRONMENTS[location.hostname] ?? LOCAL;

  const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
  const FIELDS = ['name', 'email', 'subject', 'message'];

  const button = form.querySelector('button[type="submit"]');
  const buttonLabel = button.textContent;
  const status = form.querySelector('[role="status"]');
  const widget = form.querySelector('.turnstile');

  let widgetId = null;
  let token = null;
  let sending = false;

  /**
   * Text for a message key. Accepts the API's keys ("contact.form.captcha.invalid") and short ones
   * ("loadError"): both map to a data-msg-* attribute (data-msg-captcha-invalid, data-msg-load-error).
   */
  const text = (key, fallback = 'failure') => {
    const name = (k) =>
      'msg' +
      k
        .replace(/^contact\.form\./, '')
        .split(/[._]/)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
    return form.dataset[name(key ?? '')] ?? form.dataset[name(fallback)];
  };

  const show = (message, ok) => {
    status.textContent = message;
    status.dataset.state = ok ? 'success' : 'error';
    status.hidden = false;
  };

  const update = () => {
    button.disabled = sending || !token;
    button.textContent = sending ? text('submitting') : buttonLabel;
    form.setAttribute('aria-busy', String(sending));
  };

  const setToken = (value) => {
    token = value;
    update();
  };

  // Load Turnstile once, when the form is about to be seen or gets focus, so visitors who never reach it don't load it.
  let loading = false;
  const loadTurnstile = () => {
    if (loading) return;
    loading = true;
    observer?.disconnect();

    window.onTurnstileLoad = () => {
      widgetId = window.turnstile.render(widget, {
        sitekey: env.sitekey,
        language: document.documentElement.lang || 'auto',
        theme: 'auto',
        callback: (value) => setToken(value),
        'expired-callback': () => setToken(null),
        'error-callback': () => setToken(null),
      });
    };

    const script = document.createElement('script');
    script.src = TURNSTILE_URL;
    script.async = true;
    script.addEventListener('error', () => show(text('loadError'), false));
    document.head.append(script);
  };

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadTurnstile(), {
        rootMargin: '600px 0px',
      })
    : null;
  if (observer) observer.observe(form);
  else loadTurnstile();
  form.addEventListener('focusin', loadTurnstile, { once: true });

  // The browser has already checked the required fields and the email format when this runs.
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!token) {
      show(text('contact.form.captcha.missing'), false);
      return;
    }

    const body = Object.fromEntries(FIELDS.map((field) => [field, form.elements[field].value.trim()]));
    body.token = token;

    sending = true;
    status.hidden = true;
    update();

    try {
      const response = await fetch(`${env.api}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      const ok = Boolean(data.success);
      show(text(data.message || data.error, ok ? 'success' : 'failure'), ok);
      if (ok) form.reset();
    } catch {
      show(text('unexpected'), false);
    } finally {
      sending = false;
      // A token is good for one submission: get a new one for the next message.
      setToken(null);
      if (widgetId !== null) window.turnstile.reset(widgetId);
    }
  });
})();
