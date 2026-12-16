# AGENTS.md

Static site for afonso.dev, also served in production at afonsodemori.com (never `www`), by nginx (Docker Hardened Image `dhi.io/nginx:1-alpine3.23`, port 8080).

## Layout

- One page per language: `/` (English, default), `/es`, `/pt`. Profile, resume and contact form are all on it.
- `/` sends readers to `/es` or `/pt` by their `lang` cookie, else their browser's Accept-Language, and stores the detected language in that cookie (the `map`s and `location = /` in `nginx/default.conf`). Clicking a language in the header sets the cookie (`src/assets/js/page.js`).
- Canonical URLs, hreflang links and the sitemap always use `https://afonso.dev` (`site.origin` in `scripts/build.mjs`), whichever domain serves the page, so search engines list only afonso.dev.
- `scripts/build.mjs`: the build, plain Node with no dependencies (version in `.nvmrc`). No `package.json`.
- `src/locales/{en,es,pt}.json`: all text, resume data included. English is the fallback: a key missing in `es`/`pt` uses the `en` value.
- The resume keys in the locale files (`profile`, `experience`, `education`, `languages`, `skills`, `updated` and the section labels in `ui`) come from `scripts/import-resume.mjs`. Change the published Markdown resume and run `make import-resume`; don't edit those keys by hand.
- `src/templates/`: page templates, JS functions returning HTML strings. Escape every interpolated value with `esc()` from `src/lib/html.mjs`.
- Links to other sites, and site paths that redirect to one (`/resume.pdf`, …), open in a new tab: add `NEW_TAB` from `src/lib/html.mjs`.
- Experience shows the 3 most recent jobs (`RECENT_JOBS` in `src/templates/page.mjs`); the rest sit in a `<details class="earlier">` that is closed by default but always in the HTML. `src/assets/js/page.js` opens it for printing.
- The intro links the current language's resume files (`FORMATS` in `src/templates/page.mjs`) and its Google Docs copy through the short `/<lang>/resume.<ext>` paths in `nginx/redirects.conf`.
- `src/assets/`: CSS, JS, the Inter font (`fonts/`, variable, Latin subset, OFL; preloaded in `layout.mjs`), app icons and the sharing image (`icons/og.png`), copied to `dist/assets/`. `favicon.ico`, `apple-touch-icon.png` and `manifest.json` are in `public/`, at the site root.
- The build adds `?v=<content hash>` to every `/assets/...` URL in the pages, the CSS and `public/manifest.json`, and fails on one that isn't a file in `src/assets/`. Write plain `/assets/...` paths and let the build version them. nginx caches `/assets/` URLs that carry `?v=` for a year (`immutable`); pages, root files and unversioned assets get `no-cache`.
- `src/assets/js/contact.js`: the contact form. Pages served from a production host (`afonso.dev`, `afonsodemori.com`; never `www`) post to `https://api.afonso.dev/contact`; every other host, `make preview` included, posts to `https://api.staging.afonso.dev/contact`. Hosts and Turnstile site keys are at the top of the file.
- `public/`: files copied to `dist/` as they are, including the go-import pages for the Go projects (`api`, `fns-cli`, …).
- `dist/`: build output that nginx serves (gitignored). Don't edit it directly.
- `nginx/default.conf`: site config, packed into the image. `server_tokens off` stays on.
- `nginx/redirects.conf`: redirects and go-import subpath rewrites.
- `nginx/preview.conf`: used only by `make preview`.
- `.dockerignore`: an allowlist. If the Dockerfile copies a new file, add it here too.
- `.data/`: the user's local, gitignored scripts. `.data/build.sh` builds and **pushes** the image (`ghcr.io/afonsodemori/afonsodev-web`), so never run it unless asked.

## Commands

- `make build`: build the site into `dist/` (`node scripts/build.mjs`).
- `make import-resume`: fetch the published resumes (en, es, pt) and update the locale files. Needs network; `make build` doesn't.
- `make check`: validate the nginx config (`default.conf` and `redirects.conf`) with `nginx -t`.
- `make preview`: serve `dist/` with the production site config at http://localhost:8080.
- The devcontainer has no Docker. Check changes with `make check`, `make preview` and `curl`, not by building the image.
- Playwright (global, with Chromium) is in the devcontainer for browser checks against `make preview`. An ES module can't `import` a global package: load it with `createRequire(globalRoot + '/')('playwright')`, where `globalRoot` is the output of `npm root -g`.

## CI

- `.github/workflows/ci.yml` runs the `build` job (`make build`, `make check`) on every push.
- The `image` job pushes `ghcr.io/afonsodemori/afonsodev-web:<branch-slug>-<sha7>`: automatically on `main` (plus `latest`), on other branches only when the workflow is run by hand.

## Conventions

- Formatting follows EditorConfig and Prettier: 2 spaces, LF, 120 columns, single quotes. Format shell scripts with shfmt.
- New Go project: add `public/<name>.html` (copy an existing go-import page) and `location ^~ /<name>/ { rewrite ^ /<name> last; }` in `nginx/redirects.conf`.

## Git workflow

- Branch off an up-to-date `main` and name the branch `<type>/<short-desc>`, for example `feat/nginx-redirects`.
- Feature branches go back into `main` through a PR. The repo only allows squash merges.
- Use Conventional Commits: `type(scope): summary` (`feat`, `fix`, `chore`, `docs`, `refactor`). **PR titles must follow it too**.
- Agents may commit on feature branches, but never commit directly to `main`.
- Agents must **not** push, open a PR or merge a PR unless explicitly asked.

## Before committing

- `make build && make check && make preview`, then check the changed routes, for example `curl -I localhost:8080/es`.
- For changes to pages or styles, also look at them with Playwright: light and dark, a desktop width and a phone width (390px).
