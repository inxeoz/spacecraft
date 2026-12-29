# AGENTS.md — Spacecraft

## Project Overview

One Hugo site for both the personal diary and the durable technical docs.
Content lives in `content/`; all theming lives in `themes/spacecraft/`. The site root is a clean Hugo project.

## Essential Commands

```bash
# First time / after cloning
git clone <repo>
npm ci --prefix themes/spacecraft

# Development (installs deps, renders diagrams + math + colors, starts dev server)
npm run dev

# Pre-render only (mermaid SVGs, KaTeX HTML, color-schemes CSS) — run after adding diagrams, math, or palettes
npm run build:diagrams

# Checks (installs theme deps, template test IDs, section config, cache integrity, node:test tests)
npm test

# Production build
npm run build

# Hugo only (requires caches already built)
hugo server
hugo --minify
```

## Project Structure

```
/
├── content/                      # Markdown posts and pages in topic folders
│   ├── programming/
│   ├── linux/
│   └── ...
├── data/
│   ├── katex-cache.json          # Pre-rendered KaTeX HTML (COMMITTED)
│   └── mermaid-manifest.json     # Mermaid SVG index (COMMITTED)
├── static/
│   └── mermaid-cache/*.svg       # Pre-rendered Mermaid SVGs (COMMITTED)
├── themes/
│   └── spacecraft/                 # Theme — all theming here
│       ├── data/color-schemes.yaml   # Single source of truth for palettes
│       ├── mermaid/              # Puppeteer config + sentinel colors
│       ├── scripts/              # render-mermaid-cache.mjs, render-katex-cache.mjs, render-color-schemes.mjs
│       ├── package.json          # npm deps (@mermaid-js/mermaid-cli, katex, yaml)
│       └── node_modules/         # gitignored
├── hugo.toml                     # Site config (includes goldmark passthrough)
└── package.json                  # Scripts only — no deps (deps live in theme)
```

## Conventions

### Hugo Data API
Read the KaTeX cache with `readFile` and `unmarshal`, not `site.Data` or `hugo.Data`.

`site.Data` was removed in newer Hugo (0.172 fails the build). `hugo.Data` does not
exist in the older Hugo used by Cloudflare Pages (0.147.7). `readFile` and
`unmarshal` work on both.

```go
{{/* Works on Hugo 0.147+ */}}
{{- $katexData := dict "katex-cache" (unmarshal (readFile "data/katex-cache.json")) }}
```

### Trust Boundary
All content and site params are trusted input from this repository. Never ingest
untrusted content. Any future external-content feature must sanitize its
rendered output and must not apply `safeHTML` to values derived from that
content.

### Content Sections
Do not set `type` in front matter. Use `draft` to control visibility. A nested
page gets its type from the first folder name. A top-level
`content/<name>/index.md` gets the type `page` in Hugo 0.172. Keep `page` and
the folder names in `mainSections` so both page layouts show on the home page
and in the search index. Do not add folder names with no content folder.

### Callouts
The `note`, `tip`, `warning`, `info`, and `danger` shortcodes all call
`themes/spacecraft/layouts/partials/callout.html` with a dict of `type`,
`title`, `role`, and `inner`. The ARIA role follows the type: `danger` and
`warning` use `alert`, `tip` and `info` use `status`, and `note` uses `note`.

### Typography
- **Body**: Atkinson Hyperlegible (Google Fonts, loaded via `<link>` in `<head>`)
- **Code**: JetBrains Mono (self-hosted woff2 in `themes/spacecraft/assets/fonts/`)
- Per-page override via `font:` front-matter param (`serif`, `sans`, `mono`, or custom stack)
- ViewModes (`docs`, `goofy`, `poem`, `minimal`) all use Atkinson by default

### Color Schemes
All palette changes go in `themes/spacecraft/data/color-schemes.yaml` only.
Each palette has 6 fields: `light`, `dark`, `syntax-light`, `syntax-dark`,
`mermaid-light`, `mermaid-dark`.

Never edit `data/color-schemes.yaml` at the site root — it doesn't exist.
The theme's data directory is merged by Hugo automatically.
`themes/spacecraft/scripts/render-color-schemes.mjs` generates
`themes/spacecraft/assets/css/color-schemes.css` from the YAML. Run
`npm run build:diagrams` after a palette change and commit both files.

### Mermaid Diagrams
- Source: fenced ` ```mermaid ` blocks or `{{< mermaid >}}` shortcode
- Pre-rendered to SVGs by `scripts/render-mermaid-cache.mjs`
- SVGs live in `static/mermaid-cache/` and **are committed to git**
- Manifest lives in `data/mermaid-manifest.json` and **is committed to git**
- After adding a new diagram: `npm run build:diagrams` → commit the new SVG + manifest

### KaTeX Math
- Source: `$...$` (inline) and `$$...$$` (block) in markdown
- Goldmark passthrough extension routes them to `render-passthrough.html` hook
- Pre-rendered to HTML strings by `scripts/render-katex-cache.mjs`
- Cache lives in `data/katex-cache.json` and **is committed to git**
- After adding new math: `npm run build:diagrams` → commit the updated cache
- KaTeX CSS is still loaded (needed for rendered classes); no KaTeX JS at runtime
- Detection heuristic: inline `$...$` must contain a LaTeX command (`\frac`, `\sum`)
  or `^`/`_` — bare `$x$` expressions and `$('selector')` JS patterns are ignored

### Raw Markdown Output
- Every regular page is also served as raw markdown at `<page-url>.md`
  (e.g. `/programming/bitwise-green-red-flags/.md`) alongside the rendered HTML
- Powered by Hugo's built-in `markdown` output format with `baseName = ""`
- Enable site-wide via `[outputFormats.markdown]` + `[outputs] page = ["HTML", "markdown"]`
  in `hugo.toml` (output formats can't be defined in theme config)
- Template: `themes/spacecraft/layouts/_default/single.markdown.md` → `{{ .RawContent }}`
- Output is the raw source body (front matter stripped; shortcodes/KaTeX/Mermaid
  stay in source form). No re-render step — plain `hugo` builds include it.
- Cloudflare Pages serves `.md` files as `application/octet-stream` (downloads
  instead of rendering). Fix: `static/_headers` sends `Content-Type: text/markdown`
  for `/*.md`. GitHub Pages maps `.md` itself, so `_headers` is inert there.

### Theme Changes
The theme is part of this repo. Commit theme changes and any site config changes
in the same commit; there is no submodule pointer to bump.

### npm Setup
All npm dependencies (`@mermaid-js/mermaid-cli`, `katex`, `yaml`) live in
`themes/spacecraft/`. The root `package.json` has scripts only — no
`dependencies`.

```bash
# Install / update deps (run from site root or theme dir)
npm ci --prefix themes/spacecraft

# Or equivalently
cd themes/spacecraft && npm ci
```

`node_modules/` is gitignored in the theme via `themes/spacecraft/.gitignore`.
`npm test` runs `npm run deps` (`npm ci --prefix themes/spacecraft`) so theme deps match the lockfile.

## Deployment

Cloudflare Pages is the active deployment target. `.github/` is gitignored;
there is no GitHub Actions workflow or automated push gate.

Build command: `npm run build` (set in Cloudflare dashboard).
Build output: `public`.
Node version: 20+.
Hugo version: local builds use **0.172.4**. Cloudflare Pages provides its own
Hugo version. The theme requires Hugo 0.132+ and works on 0.147.7+.

Since `static/mermaid-cache/` and `data/katex-cache.json` are committed,
a plain `hugo` build also works without the pre-render scripts.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `can't evaluate field Data in type interface {}` | `site.Data` or `hugo.Data` used | Use `readFile` and `unmarshal` instead |
| Mermaid blocks show raw code | SVGs not in `static/mermaid-cache/` | Run `npm run build:diagrams` and commit |
| KaTeX shows `<code>` fallback | Expression not in `data/katex-cache.json` | Run `npm run build:diagrams` and commit |
| `mmdc not found` | Theme deps not installed | `npm ci --prefix themes/spacecraft` |
| Theme not loading | `theme` in hugo.toml does not match the folder in `themes/` | Set `theme = "spacecraft"` |
