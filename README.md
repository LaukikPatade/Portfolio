# Portfolio — Ledger

Personal portfolio for Laukik Patade. Single page, four sections reached by a sticky
top nav: Experience, Projects, Research, Contact.

Static HTML/CSS/JS with no build step — deployed to GitHub Pages by
`.github/workflows/static.yml` on every push to `main`.

## Files

```
index.html    markup and all page content
styles.css    the full design system (tokens at the top of the file)
script.js     contact-form validation + mailto handoff
assets/
  portrait.jpg  hero photo ("Fig. 01")
  RESUME.pdf    résumé (not currently linked from the page)
design_handoff_portfolio_ledger/   design reference bundle, not shipped code
```

## Design

Editorial "ledger" aesthetic — warm beige paper, ruled full-bleed rows, serif display
type, mono metadata labels, square corners everywhere. The only shadow on the page is
the photo plate's `6px 6px 0` hard offset.

Every token lives in `:root` in `styles.css`:

| Token | Value | Role |
| --- | --- | --- |
| `--paper` | `#ddd4c2` | page background |
| `--ink` | `#1b1917` | text, rules, borders |
| `--body` | `#3f3931` | body copy |
| `--muted` | `#7d7466` | metadata, labels |
| `--accent` | `#8f4f2c` | org names, links, hover states |

`--rule` / `--rule2` / `--hover` derive from ink at .22 / .28 / .06 alpha. Density
(`--rowpad`, `--title`, `--colgap`, …) and the background-grid variables are grouped
below the palette — the handoff bundle documents alternate palettes (Bone, Ink) and
density scales (Airy, Compact) if you want to reshape the page.

**Type**: Instrument Serif 400 (+ italic) for display, Archivo 400/500/600 for body,
JetBrains Mono 400/500 for all metadata, chips and buttons — always uppercase with
wide letter-spacing. Loaded from Google Fonts.

**Layout**: horizontal padding is `clamp(24px, 5vw, 72px)` throughout. Below 900px
every multi-column grid collapses to one column, keeping the rules; the hero puts the
photo plate first.

Note: `.page` must not get `overflow: hidden` — it breaks the sticky nav.

## Editing content

All content is inline in `index.html`. Experience, project and research entries follow
one repeating row pattern each (`.row-exp`, `.row-prj`, `.row-res`) — copy a row and
edit the text.

## Contact form

There is no backend. `script.js` validates the fields, then opens the visitor's mail
client with the message pre-composed to `laukikxpatade@gmail.com`. To use a real
endpoint (Formspree, Netlify Forms, a serverless function), replace the `mailto:`
handoff in the submit handler with a `fetch` POST.

## Local preview

```
python3 -m http.server 8000
```

Then open http://localhost:8000.
