// Small enhancements: remembering the chosen language and the collapsed "earlier career" section. The page works
// without this file.

(() => {
  const root = document.documentElement;

  // Choosing a language in the header remembers it, so nginx stops sending "/" to the browser's language (see the
  // `lang` maps in nginx/default.conf).
  for (const link of document.querySelectorAll('.lang-nav a[hreflang]')) {
    link.addEventListener('click', () => {
      document.cookie = `lang=${link.hreflang}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`;
    });
  }

  // Closing from far down the list: bring the toggle back into view instead of leaving the reader below the
  // collapsed section.
  for (const details of document.querySelectorAll('details.earlier')) {
    details.addEventListener('toggle', () => {
      const summary = details.querySelector('summary');
      if (!details.open && summary.getBoundingClientRect().top < 0) summary.scrollIntoView({ block: 'start' });
    });
  }

  // Printing: open collapsed sections before and close them again after. The `printing` class turns off the slide
  // animation, so they are fully open when the print layout is made.
  window.addEventListener('beforeprint', () => {
    root.classList.add('printing');
    for (const details of document.querySelectorAll('details:not([open])')) {
      details.dataset.openedForPrint = '';
      details.open = true;
    }
  });

  window.addEventListener('afterprint', () => {
    for (const details of document.querySelectorAll('details[data-opened-for-print]')) {
      delete details.dataset.openedForPrint;
      details.open = false;
    }
    root.classList.remove('printing');
  });
})();
