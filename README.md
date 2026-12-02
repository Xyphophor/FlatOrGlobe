# Flat plane or Globe?

A static website that puts the flat-earth and globe models side by side against measurable evidence, and lets
the data decide. About forty tabs cover the horizon and the sky, distances on the ground, earthquakes, gravity,
magnetism, satellites, the Earth's rotation and orbit, and the usual objections. Every result is computed from
public data by the code in this repository, and every section of the site has a **code · data** button that leads
here.

**Using an AI assistant to explore this repository?** Point it at [`AGENTS.md`](AGENTS.md) first, then
[`INDEX.md`](INDEX.md). The site's text, with its computed numbers and sources, is also published as plain
Markdown: [`public/llms.txt`](public/llms.txt) and one file per tab in [`public/ai/`](public/ai/).

## How the comparison is run

The method is the same on every tab ([the rules tab](public/ai/rules.md) gives it in full):

- **Measurements, not pictures.** A tab computes what each model predicts for a real observation, and compares
  with what was measured. Sign flips and parameter-free quantities are preferred to magnitude differences.
- **The flat model gets its best case.** Wherever it has a free parameter (a map's centre, the height of the
  stars, a magnetic calibration), it is fitted in its favour, and the page shows what is left. Globe models are
  published ones and are never tuned here.
- **The verdict rule is symmetric.** Every experiment says in advance which result would vindicate the flat
  model ([what would refute each model](public/ai/falsify.md)).
- **Measure, check or model.** Each section carries an evidence class. A *measure* gets the curvature or the
  radius from data that the Earth's radius never entered (clock times, local angles, lengths and heights measured
  on the ground). A *check* compares real data with the globe, or uses data that a globe model touched once (any
  distance in km from coordinates, maps, terrain models, satellite orbits); it says where the radius enters. A
  *model* is a prediction. The [results](public/ai/results.md) keep the two kinds apart and never mix them.
- **Nothing exaggerated silently.** Vertical exaggeration is drawn by shrinking the planet at uniform scale and
  the factor is printed; refraction is an effective radius R/(1−k) with k = 0.13, always beside the unrefracted
  value and never used to flip a sign.
- **Limitations are stated in the page**, next to the result they limit.

## What the site covers

| group | tabs |
|---|---|
| Start | home, the rules, the mathematics and physics the other tabs use, curvature |
| Sky & horizon | elevation angles, hidden height, celestial navigation, dip of the horizon, horizon curvature, twilight, azimuth of the Sun, eclipses, the Moon (laser ranging, parallax, the Earth's shadow) |
| Ground & distances | distances and flat maps, gravity, seismology, magnetism, GPS |
| Motions | rotation, orbit (aberration, light time, Doppler; the astronomical unit from transits of Venus, radar echoes and pulsars), satellites, scale |
| Both | the Sun (its distance from Rømer's eclipses of Io, the length of the day), star trails, Foucault's pendulum, aviation |
| Objections | perspective, refraction, surveying, an observation guide, the celestial theodolite, the atmosphere, rockets, the history of maps, the aether, case studies, readers' photographs |
| Together | your own GPS: a position from the satellites' raw signals, then the radius with people far away |
| Verdict | the results (one radius, one rotation, one orbit) and what would refute each model |

The datasets behind them include, among others: ISC bulletins and GSN seismograms of great earthquakes, IGS GNSS
observation files, about 1,600 survey triangles and 639 reciprocal zenith-angle lines transcribed from 19th-century
publications, J. H. Lieske's 16,802 timed eclipses of Jupiter's moons, lunar laser ranging normal points, 22,539
crater timings of lunar eclipses, tide gauges, the pressure waves of Krakatoa (1883) and Hunga Tonga (2022),
radiosondes, BSRN pyranometers, Hipparcos, and flight tracks. [`INDEX.md`](INDEX.md) lists every dataset with its
tab, class and code.

## The rule of transparency

Every number traces back to its files and its code.

- `data/<dataset>/dataset.json` describes a dataset: what it is, its sources, licence, evidence class,
  what result would vindicate the flat model, the code that uses it and the page sections that show it.
- Beside **every data file**, a `<file>.explain` says where it comes from exactly (the archive and the
  request, or the publication and its pages), how it was obtained (downloaded, or typed by hand from a
  scan, and by whom), the checks it went through, what could still be wrong in it, and its SHA-256.
- When a file's terms do not allow republishing it (for example FlightAware pages, VizieR copies,
  BSRN records), **only its hash and its source are here**, with the reason, in its `.explain`.
  Fetch it from the source (`fog fetch <dataset>`) and compare the hash (`fog verify <dataset>`).
- Large files are kept out of git for their size; their `.explain` and hash are here.
- Generated files (`src/data/presets/*.js`) carry the hashes of their inputs and their own `.explain`.

To follow one number back: the **code · data** button of its section names the dataset; its `dataset.json` names
the `fog` target and the Go package; `go doc -all ./internal/build/<package>` (from `tools/`) gives the method with
its formulas and references; the generated file in `src/data/presets/` is what the page reads.
[`STRUCTURE.md`](STRUCTURE.md) walks through it.

## Layout

| path | what it holds |
|---|---|
| [`AGENTS.md`](AGENTS.md), [`INDEX.md`](INDEX.md) | a guide for AI assistants; every tab with its text, code and datasets (generated) |
| [`STRUCTURE.md`](STRUCTURE.md), [`ARCHITECTURE.md`](ARCHITECTURE.md) | the tree in full; the design decisions (in French) |
| `src/` | the site, plain JavaScript and Vite: one directory per tab in `src/tabs/`, shared code in `src/core/`, data and texts in `src/data/` and `src/i18n/` |
| `data/` | the raw material and the datasets ([`data/README.md`](data/README.md)) |
| `tools/` | `fog`, the Go data compiler: `fog fetch` (the only command that downloads), `fog build` (no network), `fog validate`, `fog verify`, `fog audit` |
| `scripts/` | Node scripts: checks of the site without a browser (`mount-smoke.mjs`), the AI-mode pages, the search index, the pre-rendered videos |
| `public/` | files served as they are: photographs, maps, portraits, the AI-mode pages |
| `research/` | exploratory Python scripts, not needed to build anything |
| `raster/` | a Rust/wasm Canvas 2D rasteriser, used to pre-render the figure cards as videos |
| `legacy/` | the original one-file page, kept unchanged as the reference of the port |
| `deploy/` | the container image (nginx) and its Kubernetes manifests |

Code comments are in French; the site is in English (the source) and French, with Spanish, Portuguese and Dutch
in progress.

## Build and run

Requirements: Node 20 and Go 1.24 (Python 3 only for `research/`).

    npm install
    npm run dev                           # the site, on http://localhost:5173
    npm run build                         # a static site in dist/

Data (from `data/` to `src/data/`, no network):

    make fog                              # build tools/bin/fog
    tools/bin/fog list                    # the targets
    tools/bin/fog fetch <dataset>         # download the raw files that are not in git
    tools/bin/fog build <target>|all      # regenerate the generated files

Checks:

    npm test                              # unit tests (node:test)
    node --import ./scripts/smoke-register.mjs scripts/mount-smoke.mjs [tab…]   # mount tabs without a browser
    make ci                               # the local CI: Go tests, dataset validation, generated files up to date,
                                          # unit tests, mount smoke test, AI pages up to date

After a change of text: `node --import ./scripts/smoke-register.mjs scripts/build_ai.mjs` (the AI pages) and
`make search` (the index of the home search). `make help` lists everything.

## Licence

Code under MIT, content and computed data under CC BY 4.0, © Xyphophor ([x.com/Xyphophor](https://x.com/Xyphophor));
see [`LICENSE`](LICENSE). Third-party data keep the licence of their source, given in each dataset's
`dataset.json` and in each file's `.explain`.
