# Spacecraft Hugo Theme

Minimal Hugo blog theme with binary light/dark mode (follows the OS by default),
syntax highlighting, pre-rendered Mermaid diagrams, and pre-rendered KaTeX math.

## Quick Start

```toml
theme = "spacecraft"

[params]
  mainSections = ["page", "posts", "notes"]

  [[params.nav]]
    name = "Home"
    link = "/"
  [[params.nav]]
    name = "About"
    link = "/about"
```

List every content folder with published pages in `mainSections`, plus `page`
for top-level `content/<name>/index.md` pages.

## Configuration

```toml
[params]
  mainSections = ["page", "posts", "notes"]
  enableCopyCode = true
  lazyImage = true   # native loading="lazy" on content images
  favicon = "/favicon.ico"
  enableSearch = true
  enableCDNFallback = true
  staticPrefix = ""
  headTitle = "Site Name"
  ogImage = "/images/og-default.png"
  description = "Site description for meta tags"
  showReadingTime = true

  # Author
  [params.author]
    name = "Your Name"

  # Navigation
  [[params.nav]]
    name = "Home"
    link = "/"
  [[params.nav]]
    name = "About"
    link = "/about"

  # Social links (displayed in header)
  [[params.socials]]
    name = "github"
    link = "https://github.com/you"
  [[params.socials]]
    name = "twitter"
    link = "https://twitter.com/you"

  # Post template injection (raw HTML — use with caution)
  # postHeaderContent = "<div>Ad banner</div>"
  # postFooterContent = "<div>Newsletter signup</div>"
  # postAds = "<div>Ad unit</div>"
  # extraHead = "<meta name='theme-color' content='#000'>"
  # extraBody = "<script>/* analytics */</script>"

  # Custom assets (site-level)
  # customHead = "<link rel='webmention' href='https://webmention.io/...' />"
  # customCSS = ".my-class { color: red; }"
  # customJS = "console.log('hello')"

  # Fuse.js search (CDN with optional SRI)
  # fuseJSCDN = "https://cdn.jsdelivr.net/npm/fuse.js@7.0.0/dist/fuse.min.js"
  # fuseJSCDNIntegrity = "sha384-..."
  # fuseJSLocal = "/vendor/fuse.min.js"

  # KaTeX (CDN or local)
  # katexCSS = "/vendor/katex/katex.min.css"
  # katexCSSLocal = "/vendor/katex/katex.min.css"
  # katexCSSCDN = "https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/katex.min.css"
```

## Content

### Post Frontmatter

```yaml
---
title: "Post Title"
date: 2024-01-01
draft: false
tags: ["tag1"]
categories: ["Tech"]
description: "Custom meta description"
coverImage: "/images/cover.jpg"
heroImage: "/images/hero.jpg"
epigraph: "A quote at the top of the post"
abstract: "A short summary shown before content"
series: "my-series"
author:
  homepage: "https://example.com"
---
```

### Frontmatter Options

All options are optional and default to `false` unless noted.

| Option | Type | Description |
|--------|------|-------------|
| `showToc` | bool | Show table of contents sidebars (desktop) and mobile toggle |
| `showTitle` | bool | Show the post title (default: `true`) |
| `showDate` | bool | Show publish date in meta |
| `showAuthor` | bool | Show author name in meta |
| `showWordCount` | bool | Show word count in meta |
| `showReadingTime` | bool | Show estimated reading time |
| `showLastModified` | bool | Show "Updated" date if different from publish date |
| `showTags` | bool | Show tags at bottom of post |
| `showShare` | bool | Show share buttons |
| `showRelatedPosts` | bool | Show related posts section |
| `showPostNav` | bool | Show older/newer post navigation |
| `showComments` | bool | Show Disqus comments (if configured) |
| `dropCap` | bool | Show a large drop cap on the first paragraph |
| `numberedHeadings` | bool | Auto-number headings (e.g. 1.1, 1.2) |
| `justify` | bool | Justify body text |
| `imageFullBleed` | bool | Images break out of content width |
| `progressBar` | bool | Show a reading progress bar at the top |
| `noMeta` | bool | Hide all post meta (date, author, reading time) |
| `hideFooter` | bool | Hide tags, share, related, comments, and post nav |
| `noindex` | bool | Add `<meta name="robots" content="noindex">` |
| `noSearch` | bool | Exclude from search index |
| `font` | string | Override body font: `serif`, `sans`, `mono`, or custom font stack |
| `contentWidth` | string | Override content width: `normal`, `wide`, `full`, or CSS value |
| `codeMaxHeight` | string | Override code block max height (e.g. `48rem`) |
| `hrStyle` | string | Horizontal rule style: `full`, `small`, or CSS width |
| `viewMode` | string | Layout mode: `goofy`, `docs`, `poem`, or `minimal` |
| `leftSidebarContent` | string | Raw HTML injected into left sidebar (TOC area) |
| `rightSidebarContent` | string | Raw HTML injected into right sidebar |
| `tocTitle` | string | Custom title for the mobile TOC toggle (default: "Contents") |

### View Modes

Set `viewMode` in frontmatter to change the post layout:

- **`goofy`** — Large readable text, no meta/footer, drop cap enabled
- **`docs`** — Numbered headings, reading time, progress bar, taller code blocks
- **`poem`** — Centered narrow text, large line height, no meta/footer
- **`minimal`** — Wide content, no footer, auto-noindex

## Shortcodes

| Shortcode | Usage | Description |
|-----------|-------|-------------|
| `warning` | `{{</* warning */>}}...{{</* /warning */>}}` | Warning callout box |
| `danger` | `{{</* danger */>}}...{{</* /danger */>}}` | Danger callout box (uses `role="alert"`) |
| `tip` | `{{</* tip */>}}...{{</* /tip */>}}` | Tip callout box |
| `note` | `{{</* note */>}}...{{</* /note */>}}` | Note callout box |
| `info` | `{{</* info */>}}...{{</* /info */>}}` | Info callout box |
| `details` | `{{</* details "Title" */>}}...{{</* /details */>}}` | Collapsible `<details>` section (`data-testid="post-details"`) |
| `spoiler` | `{{</* spoiler */>}}...{{</* /spoiler */>}}` | Spoiler (`data-testid="spoiler-details"`) |
| `epigraph` | `{{</* epigraph author="Name" source="Book" */>}}...{{</* /epigraph */>}}` | Blockquote with attribution |
| `poem` | `{{</* poem title="Title" */>}}...{{</* /poem */>}}` | Styled poem block |
| `chapter` | `{{</* chapter number="1" */>}}Chapter Title{{</* /chapter */>}}` | Chapter heading with number |
| `rating` | `{{</* rating 4 5 */>}}` | Star rating (filled/empty stars) |
| `kbd` | `{{</* kbd */>}}Ctrl+K{{</* /kbd */>}}` | Keyboard shortcut styling |
| `center` | `{{</* center */>}}...{{</* /center */>}}` | Centered content |
| `mermaid` | `{{</* mermaid */>}}...{{</* /mermaid */>}}` | Mermaid diagram (pre-rendered) |
| `katex` | `{{</* katex */>}}\frac{1}{2}{{</* /katex */>}}` | KaTeX math. Add `block="true"` for display mode |
| `rawhtml` | `{{</* rawhtml */>}}<b>HTML</b>{{</* /rawhtml */>}}` | Raw HTML passthrough |

All callout shortcodes accept an optional `title` parameter:
`{{</* warning title="Caution" */>}}...{{</* /warning */>}}`

## Diagrams (Mermaid)

Diagrams are **pre-rendered to SVGs at build time** — no browser-side JS required.
SVGs use CSS variables so they adapt to the active theme automatically.

### Fenced code block

~~~markdown
```mermaid
graph TD;
    A --> B;
```
~~~

### Shortcode

```markdown
{{< mermaid >}}
graph TD;
    A --> B;
{{< /mermaid >}}
```

### Build setup

```bash
npm ci --prefix themes/spacecraft   # installs @mermaid-js/mermaid-cli
node scripts/render-mermaid-cache.mjs  # renders SVGs into site/static/mermaid-cache/
```

Or from the site root: `npm run build:diagrams`

Rendered SVGs and `data/mermaid-manifest.json` should be committed to git so
any host running plain `hugo` can serve diagrams without the build scripts.

## Math (KaTeX)

Math is **pre-rendered to HTML at build time** — no KaTeX JS required at runtime.
KaTeX CSS is still needed for the rendered output.

Enable goldmark passthrough in `hugo.toml`:

```toml
[markup.goldmark.extensions.passthrough]
  enable = true
  [markup.goldmark.extensions.passthrough.delimiters]
    block = [["$$", "$$"]]
    inline = [["$", "$"]]
```

### Inline math

```markdown
The sigmoid function $f(x) = \frac{1}{1 + e^{-x}}$ maps any value to (0, 1).
```

### Display math

```markdown
$$
f(x) = \frac{1}{1 + e^{-x}}
$$
```

### Build setup

```bash
node scripts/render-katex-cache.mjs  # renders expressions into site/data/katex-cache.json
```

Or from the site root: `npm run build:diagrams`

`data/katex-cache.json` should be committed to git.

**Detection heuristic:** inline `$...$` is only treated as math if the content
contains a LaTeX command (`\frac`, `\sum`, `\times`, etc.) or `^`/`_`. This
avoids false positives from JavaScript `$('selector')` patterns.

## Raw Markdown Output

Every regular page is also published as its **raw markdown source**, served at
the page URL followed by `.md` — e.g.

```
https://example.com/posts/my-post/      → rendered HTML
https://example.com/posts/my-post/.md   → raw markdown source
```

The markdown is emitted unprocessed via `.RawContent` (front matter stripped;
shortcodes, KaTeX and Mermaid blocks stay in their source form), so it can be
fetched directly, piped into tools, or imported into note apps.

This is powered by Hugo's built-in `markdown` output format. It is **opt-in** —
enable it in the site config (Hugo does not allow themes to define output
formats, only templates):

```toml
# hugo.toml
[outputFormats.markdown]
  baseName = ""          # publish as <page-url>.md instead of <page-url>/index.md

[outputs]
  page = ["HTML", "markdown"]
```

The template lives in the theme at `layouts/_default/single.markdown.md`.

> **Cloudflare Pages:** it serves `.md` files as `application/octet-stream`,
> so browsers download them instead of rendering. Add a `_headers` file to the
> build output to force the correct content type:
>
> ```txt
> /*.md
>   Content-Type: text/markdown; charset=utf-8
> ```

## Color Scheme

Two states, no more: **light** or **dark**. There is no palette picker and no
third theme — the only variable is `data-theme` on `<html>`.

- On load the OS preference (`prefers-color-scheme`) decides. While unpinned, the
  page follows the system live, so changing it at the OS level re-themes the open
  page without a reload.
- The header toggle button (or the `t` key) flips the state and pins that choice
  for the session, overriding the system until the session ends.

Palette values live in `data/color-schemes.yaml` in six blocks: `light`,
`dark`, `syntax-light`, `syntax-dark`, `mermaid-light`, and `mermaid-dark`.

```yaml
palettes:
  spacecraft:
    light:
      "--bg-color": "#faf9f7"
      "--text-color": "#262626"
      "--link-color": "#ff5e1f"   # ...
      "--link-text-color": "#b43c10"
    dark:
      "--bg-color": "#2e3440"
      "--text-color": "#e6e6e6"
      "--link-color": "#88c0d0"   # ...
```

`scripts/render-color-schemes.mjs` generates `assets/css/color-schemes.css`
from that YAML. Run `npm run build:diagrams` from the site root after a palette
change, then commit both the YAML and the generated CSS. `assets/css/index.css`
uses those variables; it is not the palette source.

## Syntax Highlighting

Token colors use CSS variables (`--syn-*`), defined per theme in
`data/color-schemes.yaml` and emitted into `assets/css/color-schemes.css`.

```toml
[markup.highlight]
  style = "tokyonight-moon"   # base style (overridden by --syn-* vars at runtime)
  noClasses = false
```

## Custom CSS

Create `assets/css/override.css` in your site:

```css
:root {
  --link-color: #ff6b6b;
}
```

## Hugo Version Compatibility

The theme requires Hugo **0.132+** (for goldmark passthrough extension and `render-passthrough.html`).

**Important for templates:** read `data/katex-cache.json` with `readFile` and
`unmarshal`. `site.Data` was removed in newer Hugo, and `hugo.Data` is absent from
older Hugo (e.g. Cloudflare Pages ships 0.147).

## Security Note

Several params accept raw HTML via `safeHTML`: `postHeaderContent`,
`postFooterContent`, `postAds`, `extraHead`, `extraBody`, `customHead`,
`customCSS`, `customJS`, `leftSidebarContent`, `rightSidebarContent`, and
`rawhtml` shortcode. These bypass Hugo's auto-escaping.

**This is safe for single-author sites** where you control all content. For
multi-author or untrusted content, consider removing `safeHTML` from the
relevant templates or restricting which params are allowed.

## Screenshots

![Home](./demo/home.png)

---

![Home, dark](./demo/home-dark.png)

---

![Home List](./demo/home-list.png)

---

![Post](./demo/post.png)
