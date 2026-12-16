// Small helpers shared by the templates.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text for use in HTML content and attribute values. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Render a list of items with `fn` and join the results. */
export const each = (items, fn) => (items ?? []).map(fn).join('');

/** Attributes for links that leave the site, or redirect away from it: they open in a new tab. */
export const NEW_TAB = ' target="_blank" rel="noopener"';
