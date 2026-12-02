# AGENTS.md — a guide for AI assistants exploring this repository

*Flat plane or Globe?* is a static website that compares the flat-earth and globe models against measured
evidence, tab by tab (horizon dip, seismic waves, survey triangles, eclipses of Io, tides, flights, pressure
waves…). Every number is computed from public data by the code here. This file tells you where to look so that
you do not have to read 40 tabs of JavaScript to answer a question.

## Answering a question about the site's content

Read the Markdown, not the JavaScript. The pages are drawn by JavaScript, so every tab is also published as
Markdown generated from the rendered page (same text, same computed numbers, same numbered sources):

| file | what it is |
|---|---|
| [`public/llms.txt`](public/llms.txt) | the entry point: method rules, evidence classes, one line per tab |
| `public/ai/<tab>.md` | one tab, as rendered: prose, computed results, evidence class of each section, its sources `[n]` at the end |
| [`public/ai/results.md`](public/ai/results.md) | every result together: Earth radius, rotation, astronomical unit (pure measurements and checks kept apart) |
| [`public/ai/falsify.md`](public/ai/falsify.md) | what result would refute each model, stated in advance, and the do-it-yourself experiments |
| [`public/ai/rules.md`](public/ai/rules.md) | the rules of the comparison |
| [`public/llms-full.txt`](public/llms-full.txt) | everything above in one file (1.3 MB) |

When you cite, give the tab file, the section heading and the source number `[n]`; report the limitations the
text admits together with the result.

## Finding the code or the data behind something

1. [`INDEX.md`](INDEX.md) (generated): every tab in the order of the site, with its text, code, prose, sources,
   and the datasets it shows — each with its evidence class, directory, `fog` target, Go package, generated files
   and the page sections that show it. Grep it for a tab name, a dataset id or a section id.
2. [`STRUCTURE.md`](STRUCTURE.md): the tree, and how to follow a number from the page back to its files.
3. A dataset is `data/<…>/dataset.json` ([format](data/README.md)): sources, licence, evidence class, where the
   Earth's radius enters (for a *check*), what result would vindicate the flat model, every input with how it was
   obtained, its checks and caveats, the code and the sections. Beside every data file, `<file>.explain` gives its
   exact origin and SHA-256.
4. The method of a computation, with its formulas and references: `go doc -all ./internal/build/<package>`
   from `tools/` (the package is named in `INDEX.md`), or read the package's doc comments directly.
5. The page code of a tab: `src/tabs/<tab>/`. A section `<tab>/<sec>` is the `h2` with `data-sec="<sec>"`;
   grep that id in `src/tabs/<tab>/`, `src/data/prose/<tab>.js` or `src/i18n/en/<tab>.json`.

Grep tips: generated data files (`src/data/presets/*.js`, `src/data/provenance.js`, `public/llms-full.txt`) are
large; exclude them (`--glob '!src/data/presets/**'`) unless you are looking for a number.

## Things to know before reading the code

- **Language.** The site's text is in English (source of truth) and French; Spanish, Portuguese and Dutch are
  partial. **Comments in the code are in French**, and so are the commit-era notes in some headers.
- **Plain JavaScript (ES modules), no framework, no TypeScript**, built by Vite. `src/main.js` builds the tab bar
  and mounts each tab lazily. Tab contract (template `src/tabs/_example/index.js`): default export
  `{ key, label, mount(container), render(), teardown() }`.
- **Where a tab's text is.** Most tabs render their text from a block stream in `src/data/prose/<tab>.js` (the
  oldest ones were ported verbatim from the original one-file page, `legacy/flat-or-globe-2.20.0.html`, kept
  unchanged as the reference); some sections, and the tabs `home`, `results`, `falsify`, `sun`, `twi`, take their
  text from `src/i18n/<lang>/<tab>.json`. Translations of prose blocks are keyed by each block's `k`.
- **Pure computations** live in `logic.js` / `*-logic.js` files with `*.test.js` beside them (`node:test`).
- **Figures** are Canvas 2D or SVG drawn by the tab's code; `src/core/symbols.js` holds shared figure generators.
  Three.js (`src/render3d/`) is optional and lazy; every 3D scene has a 2D fallback.
- **Data compiler.** `tools/` is `fog`, a Go program: `data/` → `src/data/presets/*.js`. Building never uses the
  network; only `fog fetch` downloads. Each generated file's header lists the SHA-256 of every input.
- **Generated files — do not edit by hand**: the `src/data/presets/*.js` whose first line says `GENERATED`, `src/data/provenance.js`,
  `src/data/datasets.js`, `*.explain`, `INDEX.md` (`fog build …`); `public/llms*.txt`, `public/ai/*.md`
  (`scripts/build_ai.mjs`); `src/data/search/*.js` (`scripts/build_search.mjs`); `src/tabs/rx/snippets.js`.
- **What is not in this repository**: raw files whose terms do not allow republishing (their `.explain` gives
  the hash, the source and the reason; `fog fetch <dataset>` gets them), very large raw files (same), the
  maintainer's working notes, and reader contributions not yet published.

## The rules every tab follows

These are the site's method; a change that breaks one is a bug.

1. **No silent exaggeration.** Vertical exaggeration only by shrinking the planet at uniform scale, never by
   stretching an axis, and the factor is printed. Angles come from true geometry, never off the drawing.
2. **Steel-man the flat model.** Wherever it has a free parameter, it is tuned in its favour and shown to fail
   anyway. Globe models are published ones, never tuned by the site.
3. **Refraction** is an effective radius R/(1−k), k = 0.13, globe only, always shown beside the unrefracted
   value, never used to flip a sign.
4. Prefer **sign flips and parameter-free quantities** over magnitude differences.
5. **Symmetric verdicts.** Every experiment states in advance what would vindicate the flat model
   (collected in the `falsify` tab).
6. **Limitations are admitted in the page text.**
7. Evidence tabs show documented cases, not free knobs.
8. **Sources** are numbered per tab; every specific claim carries a `[n]`.
9. Hidden height, horizon distance and the drop d²/2R are three different quantities.
10. **Evidence classes.** *measure*: the radius (or rotation, or astronomical unit) never entered the data
    (times, local angles, ground lengths, heights, latitudes as angles, lab constants, star catalogues).
    *check*: real data compared with the globe, or data a globe model touched once (any km from coordinates,
    maps or terrain models, satellite ephemerides, WGS84/GRS80, IGRF); it says where the radius enters.
    *model*: a prediction. The two kinds of results are never mixed in the cumuls.
11. **Transparency.** Every number traces back to its files and its code; an origin is never hidden.

## Running things

Node 20 and Go 1.24; Python 3 only for the exploratory scripts in `research/`.

    npm install
    npm run dev                                   # the site on http://localhost:5173
    npm test                                      # JavaScript unit tests (node:test)
    node --import ./scripts/smoke-register.mjs scripts/mount-smoke.mjs [tab…]   # mount tabs without a browser
    make fog && tools/bin/fog list                # the data targets
    tools/bin/fog build <target>|all              # regenerate src/data from data/ (no network)
    tools/bin/fog validate                        # every dataset.json, its files and its lock
    tools/bin/fog verify <dataset>                # download the inputs again and compare their hashes
    make ci                                       # the local checks (Go, data, tests, smoke, AI pages)
    make doc                                      # the Go documentation: each method, formulas, references

Many targets need raw files that are not in git: run `fog fetch <dataset>` first. `make help` lists everything.
