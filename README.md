# Ahmed Arafa portfolio (v3)

Plain HTML, CSS and JavaScript. No build step, no server code, no database. English at `/`, Arabic (RTL) at `/ar/`, with a language toggle in the header. Animations: GSAP + ScrollTrigger and Lenis, copied into `assets/` (the public site loads nothing from other websites). "Reduce motion" is respected.

## Edit without code: the /admin panel (Decap CMS)
Open `https://YOUR-SITE/admin/`, log in with GitHub, edit, press Publish. The change is saved to GitHub and the host rebuilds the site in about a minute. Setup steps (Arabic, step by step): see `SETUP-GUIDE-AR.pdf` (sent separately with this zip, not part of the site).

What the panel edits (all in `data/`):
| Panel section | File |
|---|---|
| Projects (name, texts, type, industry, mockup, images, brief, en + ar) | `data/projects.json` |
| General settings: client counter (`clientCount`, `clientCountPlus`), email, links | `data/site.json` |
| Industries (food, real estate...) | `data/industries.json` |
| Moving logos (upload an image per client) | `data/logos.json` |
| All English text / all Arabic text (hero, about, services, skills, experience, contact...) | `data/en.json`, `data/ar.json` |

Panel settings: `admin/config.template.yml`. Nothing to edit by hand: the site serves it at `/api/config` with your repo name and site address filled in from Cloudflare settings (`functions/api/config.js`).
Sign-in: `functions/api/auth.js` and `functions/api/callback.js` (Cloudflare Pages Functions) do the GitHub sign-in. Three settings go in Cloudflare Pages > Settings > Variables and secrets: `GITHUB_REPO` (username/repo), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (from a free GitHub OAuth App; callback URL `https://YOUR-SITE/api/callback`). Decap itself loads from unpkg.com at version 3.18.0 with an integrity hash, only on `/admin`. Uploaded images go to `assets/img/uploads/`. Image sizes are read automatically.

Hosting: **Cloudflare Pages free plan** (500 builds a month, so many panel saves are fine). Netlify's free plan counts each publish as a paid-credit deploy (15 of 300 free credits, hard limit), so it is not recommended for a panel that deploys on every save. Nothing is published and no account was created.

## Preview on your computer
Run `python3 -m http.server 8000` in this folder and open http://localhost:8000 (double-clicking index.html will not work, the browser blocks loading the data files).

## Before publishing
1. Replace `YOUR-DOMAIN` with the real address in: `index.html`, `ar/index.html` (canonical, hreflang, og:url, og:image, JSON-LD), `sitemap.xml`, `robots.txt`.
2. Set the three Cloudflare variables above.

## Security
- Static files only. `_headers` sets safe defaults and blocks framing. The public pages carry a Content-Security-Policy in a meta tag (self only, plus Google Apps Script for the contact form). `/admin` has no CSP because Decap needs GitHub and Cloudflare.
- All text from the data files is escaped before it is shown. Links in the data must start with https:// or mailto:.
- Only people with push access to your GitHub repo can use the panel. Turn on two-step verification on GitHub and Cloudflare.

## Contact form to Google Sheet (optional, not wired)
Create a Google Apps Script web app that appends name, email, message and lang to a sheet, then paste its URL into "Contact form link" in the panel (`site.formEndpoint`). Empty means only the email buttons show.

## How the site is built
- Work: 3 type sections (Social media, Branding & campaigns, Outdoor & print), industry groups inside, an animated filter. Every card is a full project that opens in a viewer with mockups (phone, framed print, billboard, browser, plain), arrows, keys, swipe, thumbnails and a brief. Deep links: `/#p-<project id>`.
- Hero counters: clients (`site.clientCount`, "40+"), designs (computed), since 2022, 3 in 1.
- Logo marquee: shows the client names (from "Brands I worked with") until you upload logos in the panel. After that it shows the logos.
- Skills as dot cards, services, "What do you need?" contact chips.
- The phone mockup shows the client name only (no profile circle).

## Notes
- Arabic keeps company, client and project names in English exactly as written (District 9, Nextrich, Sama Logistic...). Only the surrounding text is Arabic. Keep it that way when editing in the panel.
- All 15 project briefs were written by the builder from the visible designs (no real brief text, no numbers or client quotes). Edit them in the panel under Projects > Brief.
- Behance projects have one cover image each (Behance blocked automated access). Add images in the panel to make full galleries.
- Several projects are client work. The user said client rights are fine.
- Image tip: keep each image under about 1 MB (WebP or JPG, around 1000 px wide).

## Files
`index.html`, `ar/index.html` (shells), `admin/` (panel), `functions/` (sign-in for the panel), `data/` (content), `assets/css/style.css`, `assets/js/main.js`, `assets/img/` (photo, projects, uploads), `assets/vendor/` (GSAP, ScrollTrigger, Lenis), `assets/fonts/`, `_headers`.

## Preview from disk
Double-clicking index.html works. It reads data/bundle.js and assets/css/fonts-file.css when opened from disk. After hand-editing the JSON files, run: python3 tools/make-bundle.py. Online, the site ignores the bundle and reads the JSON directly.

No Python? Run `node tools/make-bundle.mjs` or double-click tools/make-bundle.bat (needs Node). Fonts file only needs the Python script if you replace the fonts.
