---
title: "Spacecraft Theme: Configuration Reference"
date: 2026-12-22
draft: false
tags: ["hugo", "theme", "configuration", "docs"]
categories: ["Tech"]
showToc: True
viewMode: docs
---
![Spacecraft](spacecraft.svg)

This page describes the spacecraft theme as this repository implements it now. The theme lives in `themes/spacecraft/`. The site config lives in `hugo.toml` at the site root. One Hugo site holds both the diary and the technical docs.

Every setting can be set in two places. **`hugo.toml [params]`** sets the site-wide default. **Front matter** on a single page overrides it. Front matter always wins. A few settings exist only in front matter; those are marked below.

{{< note >}}
This is a reference for the current code. Older spaceboy posts may mention features that no longer exist here: named palettes, Fancybox, an "Open as image" code button, and a `lightbox` toggle. None of those are in the current theme.
{{< /note >}}

## Typography

### Font Family

The `font` parameter replaces `--font-body` for the whole page: headings, nav, and body text.

With no `font` parameter, `--font-body` uses **Atkinson Hyperlegible** from Google Fonts. It is a highly legible sans serif made for low-vision readers. Code uses **JetBrains Mono**, self-hosted as woff2 in `themes/spacecraft/assets/fonts/` and preloaded in `<head>`.

| Value | Renders as | Best for |
|---|---|---|
| *(none)* | Atkinson Hyperlegible *(default)* | General reading, accessibility |
| `mono` | JetBrains Mono | Tech posts, code-heavy writing |
| `serif` | Georgia → Charter → Palatino | Stories, novels, essays, research |
| `sans` | system-ui → Segoe UI → Roboto | Short-form, recipes, reviews |
| any CSS string | Custom font stack | Total control |

```yaml
font: serif
```

Atkinson loads with `display=swap` and preconnect hints. No font JavaScript runs at runtime.

{{< note >}}
`font: serif` also sets `--letter-spacing-normal: 0.01em` and `--line-height-body: 1.9`. `font: sans` sets `--letter-spacing-normal: -0.01em`. `font: mono` restores JetBrains Mono as the body face. These are page-level CSS overrides in `layouts/partials/head.html`.
{{< /note >}}

### Drop Cap

Enlarges the first letter of the first paragraph with CSS `::first-letter`. No markup changes needed. The article gets a `data-drop-cap` attribute.

```yaml
dropCap: true
```

Best paired with `font: serif`.

### Justified Text

Applies justified text and automatic hyphenation to paragraphs. Headings and blockquotes stay left-aligned. The article gets `data-justify`.

```yaml
justify: true
```

Use for essays, formal writing, or long prose.

### Numbered Headings

Prepends `1.`, `1.1`, `1.1.1` counters to h2, h3, and h4 with CSS. No content changes needed. The article gets `data-numbered-headings`.

```yaml
numberedHeadings: true
```

### Opening Epigraph

A centered italic quote rendered before the post body. Set a plain string in front matter:

```yaml
epigraph: "Not one of these dreams has fulfilled me, nor have I expected them to."
```

For author attribution use the `{{</* epigraph */>}}` shortcode instead — see [Shortcodes](#shortcodes).

### ViewMode (presets)

Bundles font-independent layout and meta defaults into one param. Explicit params still win.

| Mode | What it sets | Best for |
|---|---|---|
| `docs` | Numbered headings, reading time, progress bar, code cap 48rem | Tutorials, reference, papers |
| `poem` | No meta, no footer, centered narrow text, large line height | Poetry |
| `goofy` | Drop cap, justified text, no meta, no footer, no reading time, big type, no chrome | Distraction-free reading |
| `minimal` | No meta, no footer, wide column, automatic `noindex` | Scratch pads, unlisted pages |

```yaml
viewMode: docs
```

{{< note >}}
`viewMode` sets CSS and template defaults. Explicit `font`, `contentWidth`, `showToc`, and every meta toggle beat the mode. No mode enables `showToc`; set it yourself. Only the four names above are read by the templates. An older value such as `viewMode: media` now has no effect.
{{< /note >}}

## Layout

### Content Width

```yaml
contentWidth: normal   # clamp(320px, 95vw, 1200px) — default
contentWidth: wide     # clamp(320px, 95vw, calc((1200px + 100vw)/2))
contentWidth: full     # 100% — comics, photography, full-bleed layouts
contentWidth: 90ch     # any CSS width value
```

Single post pages also cap the article and footer at `--readable-width: clamp(320px, 39vw + 440px, 1170px)`. The header keeps its own width, so a narrow post does not shrink the nav.

{{< tip title="Prose tip" >}}
`normal` is a comfortable reading width. Use `wide` or `full` only when the content needs the space.
{{< /tip >}}

### Cover Image and Hero Image

Two separate images render above the title, inside the article:

```yaml
coverImage: "/images/my-header-image.jpg"   # img.post-cover-image
heroImage:  "/images/my-hero.jpg"           # img.post-hero-image
```

`coverImage` is the first choice for `og:image` and for the JSON-LD image. If it is absent, the theme tries `album`, then the site-wide `ogImage`.

### Image Lightbox

There is a built-in viewer. Click an image in `.post-content` to open it in a modal dialog. Click the backdrop or press Esc to close; focus returns to the image. Mermaid diagram SVGs open the same way.

The viewer is on by default and needs no config. It skips images inside links, the cover and hero images, and beat media. There is no `lightbox` param and no Fancybox dependency; `legacyMode: true` turns off the JavaScript, including this viewer.

### Full-Bleed Images

Stretches images inside `post-content` to viewport width and breaks them out of the content column. The article gets `data-full-bleed`.

```yaml
imageFullBleed: true
```

{{< warning >}}
Use with `showToc: false`. The three-column TOC grid clips the bleed.
{{< /warning >}}

### Code Blocks

Fenced code blocks get a toolbar with the language label, a line-wrap toggle, and a copy button. Add a title with the Hugo code-fence attribute:

````markdown
```go {title="main.go"}
func main() {}
```
````

Long blocks collapse to a whole number of lines and show a **Show more** button; **Show less** restores the cap. The wrap toggle appears when a line is wider than the block.

```yaml
codeMaxHeight: "50rem"   # taller blocks
codeMaxHeight: "none"    # no cap, full code always visible
```

The default cap is `32rem`, with responsive caps on smaller screens. `viewMode: docs` raises it to `48rem` (`26rem` below 768px, `18rem` below 480px). The base highlight style is `tokyonight-moon` in `hugo.toml`; live token colors come from `--syn-*` variables in the palette files. With JavaScript off, the copy button disappears and the height cap is removed.

## Post Meta and Footer

### Reading Progress Bar

A 3px bar at the top of the viewport that fills as the page scrolls. It has no layout impact.

```yaml
progressBar: true
```

### Reading Time and Word Count

Hugo estimates about 200 words per minute. Reading time follows the site default in `hugo.toml` unless the page overrides it. Word count is off by default.

```yaml
showReadingTime: true
showWordCount: true
```

### Last Modified Date

Shows `Updated <date>` only when `lastmod` differs from `date`. Useful for docs and tutorials.

```yaml
showLastModified: true
---
date: 2026-01-15
lastmod: 2026-12-22
```

### Hide Meta Block

Removes the whole date/author/reading-time line.

```yaml
noMeta: true
```

### Hide Post Title

Suppresses the `<h1>` rendered from `title:`. Use a decorative in-body title such as the `{{</* chapter */>}}` shortcode instead.

```yaml
show-title: false
```

{{< warning >}}
The key contains a hyphen: `show-title`. The template reads `show-title`; a camelCase `showTitle` key is ignored.
{{< /warning >}}

### Hide Footer Block

Removes tags, share buttons, related posts, ads, comments, and prev/next navigation.

```yaml
hideFooter: true
```

`viewMode: goofy`, `poem`, and `minimal` set this for you. Share, related, comments, and post nav render only on pages whose type is listed in `mainSections`.

### Granular Section Toggles

Each toggle defaults to the opposite of its parent flag (`noMeta` or `hideFooter`). An explicit value beats the parent.

**Meta toggles** (beat `noMeta`):

| Param | Default | What it controls |
|---|---|---|
| `showDate` | `not $noMeta` | Publish date in meta |
| `showAuthor` | `not $noMeta` | Author name in meta |
| `showWordCount` | `not $noMeta` | Word count in meta |

```yaml
showDate: false      # hide date, keep author and word count
showAuthor: true
showWordCount: true
```

**Footer toggles** (beat `hideFooter`):

| Param | Default | What it controls |
|---|---|---|
| `showTags` | `not $hideFooter` | Tags section |
| `showShare` | `not $hideFooter` | Social share buttons |
| `showRelatedPosts` | `not $hideFooter` | Related posts |
| `showPostNav` | `not $hideFooter` | Prev/next navigation |
| `showComments` | `not $hideFooter` | Disqus comments, if configured |

```yaml
showShare: false          # hide only share buttons
showRelatedPosts: false
showTags: true
showPostNav: true
```

### Author Link

The front-matter `author.homepage` param wraps the author name in a link in the meta line. Without it, the name is plain text. The name itself comes from `[params.author].name` in `hugo.toml`.

```yaml
author:
  homepage: "https://example.com"
```

### Series Navigation

Give related posts the same `series` value. Any group with more than one post gets a "Part N of M" box above the content, ordered by date, with links to the other parts.

```yaml
series: "my-series"
```

## Table of Contents

```yaml
showToc: true
```

This activates a three-column grid: left sidebar with the full chapter list, main content, and right sidebar with subheadings under the active section. Both sidebars have drag handles; widths run from 140px to 450px and reset on reload. On small screens the sidebars hide and a toggle appears above the content.

The header also gets a TOC show/hide button on pages that have `showToc` and real headings. Its state lives in `sessionStorage`. TOC links scroll the heading below the sticky header, and the active highlight follows the scroll in both directions.

Set the sidebar labels in `hugo.toml`:

```toml
[params]
  tocTitle    = "Contents"        # left sidebar header, mobile toggle
  tocSubTitle = "In this section" # right sidebar header
```

Both labels are also readable as page-level params:

```yaml
tocTitle: "Chapters"
tocSubTitle: "Here"
```

## HR Separators

Controls how `---` renders. The default for this site is `full`, set in `hugo.toml`.

```yaml
hrStyle: small   # 4em centered line — scene breaks in fiction
hrStyle: full    # 100% width — section dividers in docs
hrStyle: 40%     # any CSS length value
```

## Shortcodes

### Callouts

Five variants: `note`, `tip`, `warning`, `danger`, and `info`. All accept an optional `title`. The ARIA role follows the type: `danger` and `warning` use `alert`, `tip` and `info` use `status`, and `note` uses `note`.

```
{{</* note */>}} Information worth highlighting. {{</* /note */>}}
{{</* tip title="Hint" */>}} A helpful suggestion. {{</* /tip */>}}
{{</* warning */>}} Caution before proceeding. {{</* /warning */>}}
{{</* danger */>}} Potential data loss or breakage. {{</* /danger */>}}
{{</* info */>}} Neutral supplemental context. {{</* /info */>}}
```

Default titles are `Note`, `Tip`, `Warning`, `Danger`, and `Info`.

{{< danger title="Irreversible" >}}
`git reset --hard` discards all uncommitted changes permanently.
{{< /danger >}}

### Epigraph

A centered italic quote. Accepts `author` and `source`.

```
{{</* epigraph author="Le Guin" source="The Dispossessed" */>}} There was a wall. {{</* /epigraph */>}}
```

For multi-line quotes, put the shortcode tags on their own lines.

### Chapter Title

A decorative chapter heading. Use with `show-title: false` to suppress the front-matter title.

```
{{</* chapter number="Chapter Three" */>}} The Long Way Home {{</* /chapter */>}}
```

### Details / Accordion

A collapsible block for supplemental content. The `title` param is named; it defaults to `Details`.

```
{{</* details title="Ingredients (serves 2)" */>}} - 1½ cups rice / - 6 garlic cloves {{</* /details */>}}
```

### Spoiler

A collapsible block with a custom summary. Default summary is `Spoiler — click to reveal`.

```
{{</* spoiler title="What happens at the end" */>}} The lighthouse was a metaphor all along. {{</* /spoiler */>}}
```

### Poem

Centers the content. Add a `title` param if needed. Use two trailing spaces at the end of each line for line breaks, and a blank line between stanzas.

```
{{</* poem title="i." */>}} last train — / window cracked — / smell of rain {{</* /poem */>}}
```

Use the multi-line form in real posts.

### Star Rating

The first positional argument is the score. The second, optional argument is the maximum; default is 5.

```
{{</* rating 8 10 */>}}    →   8/10
{{</* rating 4 5 */>}}           →         4/5
```

### Keyboard Keys, Center, Raw HTML

```
Press {{</* kbd */>}}Ctrl{{</* /kbd */>}} + {{</* kbd */>}}S{{</* /kbd */>}} to save.
{{</* center */>}} This text will be centered. {{</* /center */>}}
{{</* rawhtml */>}}<span class="custom">Trusted HTML</span>{{</* /rawhtml */>}}
```

`rawhtml` passes its content through `safeHTML`. Use it only with content you control.

### Mermaid and KaTeX Shortcodes

Both math delimiters and diagrams also have shortcodes:

```
{{</* mermaid */>}} graph TD; A --> B; {{</* /mermaid */>}}
{{</* katex */>}}\frac{1}{2}{{</* /katex */>}}
{{</* katex block="true" */>}}\sum_{i=1}^n i{{</* /katex */>}}
```

See [Diagrams](#diagrams-mermaid) and [Math](#math-katex) for the build step.

### Beats (Scrollytelling)

`beats` wraps a sequence of `beat` blocks. On screens at least 1201px wide, a media frame stays in place while the text scrolls; each beat swaps the frame to its own image, GIF, or muted looping video. On smaller screens the media renders inline with each beat.

```
{{</* beats id="comic-panel" side="left" */>}}
{{</* beat id="blank" media="/media/01-blank.webp" title="An empty panel box" */>}}
One paragraph of prose for this beat.
{{</* /beat */>}}
{{</* beat id="ink" media="/media/03-ink.webp" title="Inked panel" */>}}
Another paragraph.
{{</* /beat */>}}
{{</* /beats */>}}
```

| Shortcode | Params |
|---|---|
| `beats` | `id` (wrapper id), `side` (`left` by default, or `right`), `presentation` (`false` disables the button) |
| `beat` | `id` (required), `media` (image, GIF, or video path), `poster` (video poster or GIF still), `matte` (background color while media loads), `title` (alt text and frame label) |

A Presentation Mode button appears in the header when a page uses beats, unless `presentation="false"`. It hides the text and keeps the scroll. The mode is stored in `sessionStorage`. The extra `beats.js` file loads only on pages that use these shortcodes. `npm test` runs `check-beats.mjs`, which flags repeated ids and missing media files.

## Math (KaTeX)

Write math with standard LaTeX delimiters in Markdown. No shortcode is needed.

| Delimiter | Type |
|---|---|
| `$...$` | Inline |
| `$$...$$` | Block (display) |
| `\(...\)` | Inline (alternative) |
| `\[...\]` | Block (alternative) |

Math is **pre-rendered to HTML at build time** by `scripts/render-katex-cache.mjs`. The HTML is cached in `data/katex-cache.json`. No KaTeX JavaScript loads at runtime; CSS loads only on pages that need math.

**Build workflow:**

1. Add an expression to a post.
2. Run `npm run build:diagrams`.
3. Commit the updated `data/katex-cache.json`.

The script strips front matter, fenced code, and inline code before it scans. For inline `$...$`, the content must contain a LaTeX command such as `\frac` or a `^`/`_` character; this avoids matching JavaScript `$('selector')` or currency amounts. The `\(...\)` and `\[...\]` forms need no such marker. The goldmark passthrough delimiters in `hugo.toml` are the single source of truth for what counts as math.

Templates read the cache with `readFile` and `unmarshal`. Do not use `site.Data` or `hugo.Data` here; see [Hugo version compatibility](#hugo-version-compatibility).

### KaTeX CSS

```toml
[params]
  katexCSSCDN = "https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css"
  katexCSSLocal = "/vendor/katex/katex.min.css"
  enableCDNFallback = true
```

When `enableCDNFallback` is not `false`, a page that needs math loads the local file first (`katexCSSLocal`, or the older `katexCSS`) and adds a jsDelivr preconnect. Setting it to `false` skips the preconnect and loads `katexCSSCDN`, even when a local path is set. The name is historical: `true` means "use local first", not "fall back to CDN".

## Diagrams (Mermaid)

Render diagrams from text with a fenced block:

````
```mermaid
graph TD
  A[Start] --> B{Choice}
  B -->|Yes| C[End]
  B -->|No| A
```
````

The `{{</* mermaid */>}}` shortcode works too. Diagrams are **pre-rendered to SVGs at build time** by `scripts/render-mermaid-cache.mjs`. No Mermaid JavaScript loads at runtime. The SVGs use CSS variables, so they follow the active light or dark palette.

**Build workflow:**

1. Add a `mermaid` fence to a post.
2. Run `npm run build:diagrams` — writes SVGs into `static/mermaid-cache/` and updates `data/mermaid-manifest.json`.
3. Commit the new SVGs and the manifest.

## Per-Page Injections

Inject code into a single page without touching theme files. All three pass through `safeHTML` or `safeCSS`, so use them only with trusted content.

```yaml
customCSS: |
  .my-special-box {
    background: linear-gradient(135deg, #667eea, #764ba2);
    padding: 2rem;
    border-radius: 12px;
    color: white;
  }
```

```yaml
customJS: |
  document.querySelectorAll('.my-special-box').forEach(function(el) {
    el.addEventListener('click', function() {
      alert('Clicked!');
    });
  });
```

```yaml
customHead: |
  <meta name="theme-color" content="#667eea">
  <link rel="preload" href="/fonts/special.woff2" as="font" crossorigin>
```

`customCSS` and `customHead` go in `<head>`. `customJS` goes just before `</body>`. Site-level equivalents are `extraHead`, `extraBody`, `extraCSSFiles`, `postHeaderContent`, `postFooterContent`, and `postAds`.

## SEO Controls

### noindex

Adds `<meta name="robots" content="noindex">`.

```yaml
noindex: true
```

`viewMode: minimal` sets this for you unless you set `noindex` explicitly.

### noSearch

Excludes the page from `/index.json`, the site's search index. The page will not appear in the search modal.

```yaml
noSearch: true
```

{{< warning >}}
This key is `noSearch`. The older `searchExclude` key is not read by the current index template.
{{< /warning >}}

### Metadata

`description` on a page sets the meta description. `coverImage`, `album`, or the site-wide `ogImage` sets `og:image`. `seo.html` also emits a JSON-LD block: `WebSite` on the home page, `BlogPosting` on posts, `CollectionPage` on list pages, and `WebPage` otherwise.

---

## Site-wide Configuration (`hugo.toml [params]`)

These settings apply across the site.

### Output Formats and Markup

This site publishes raw Markdown alongside every HTML page. Hugo does not let a theme define output formats, so these live in `hugo.toml`:

```toml
[outputs]
  home = ["HTML", "RSS", "JSON"]
  page = ["HTML", "markdown"]

[outputFormats.markdown]
  baseName = ""   # publish as <page-url>.md

[markup.goldmark.extensions.passthrough]
  enable = true
  [markup.goldmark.extensions.passthrough.delimiters]
    block  = [["$$", "$$"], ["\\[", "\\]"]]
    inline = [["$", "$"], ["\\(", "\\)"]]

[markup.highlight]
  style = "tokyonight-moon"
  noClasses = false
```

The delimiter list above is the only place to change math delimiters. The template `layouts/_default/single.markdown.md` emits `.RawContent`, so front matter is stripped and shortcodes, math, and diagrams stay in source form. Cloudflare Pages serves `.md` as `application/octet-stream`; `static/_headers` sets `Content-Type: text/markdown` for `/*.md`.

### Main Sections

```toml
mainSections = ["page", "hugo", "posts", "android", "web"]
```

Only these types appear on the home page, in the search index, and in post navigation. A top-level `content/<name>/index.md` gets the type `page` in Hugo 0.172; list `page` so `draft` alone controls visibility. Do not set `type` in front matter.

### Author, Title, and Navigation

```toml
[params.author]
  name = "Your Name"

headTitle = "My Blog"   # header link: headTitle, then author name, then site title
description = "Site description for meta tags"
ogImage = "/images/og-default.png"
favicon = "https://cdn.jsdelivr.net/gh/inxeoz/i4z/icons/0466c8.png"

[[params.nav]]
  name = "Home"
  link = "/"
[[params.nav]]
  name = "About"
  link = "/about"

[[params.socials]]
  name = "github"
  link = "https://github.com/you"
[[params.socials]]
  name = "rss"
  link = "/index.xml"

[[params.footerLinks]]
  name = "Privacy"
  link = "/privacy"
```

Social icons are chosen by name in `social-icon.html`. Common names are `github`, `twitter`, `linkedin`, `rss`, and `email`.

### Features

```toml
enableCopyCode = true       # copy button on code blocks (default: true)
lazyImage = true            # lazy-load images on non-home pages (default: true)
enableSearch = true         # search button and modal (default: true)
enableTableResize = true    # drag table columns and row height (default: true)
enableCDNFallback = true    # prefer local KaTeX CSS when set (default: true)
legacyMode = false          # disable all JS enhancements
showReadingTime = false     # site-wide default for "X min read"
showCategories = true       # category links on home cards
```

Table resizing is session-only and rides on the table's own borders. Drag a header separator to change column widths; neighboring columns absorb the change so total width holds. Drag the bottom edge to change vertical space in every row. Keyboard: Tab to a separator, then use `←`/`→` for columns or `↑`/`↓` for rows. Hold Shift for larger steps; Esc cancels a drag. Reload restores the natural layout.

### Catalog and Thumbnails

```toml
catalogMode = "dynamic"          # "dynamic" packs cards by height, "fixed" uses equal cards
defaultCatalogLayout = "clean"   # "clean" | "grid" | "list"
enableLayoutToggle = true        # show the layout button in the header
showThumbnailInList = true
showThumbnailInCatalog = true
```

The layout button cycles clean grid → grid → row list. The choice lives in `sessionStorage` and resets on reload. A page can override the thumbnail flags, or set a specific image:

```yaml
thumbnail: "/images/my-custom-thumb.webp"
showThumbnailInList: true
showThumbnailInCatalog: true
```

Without `thumbnail`, the theme extracts the first Markdown image from the post body.

### Search

Search is client-side and uses Fuse.js. Press `Ctrl+K` or the header search button.

```toml
fuseJSLocal = ""               # self-hosted Fuse.js path under static/
fuseJSCDN = "https://cdn.jsdelivr.net/npm/fuse.js@7.0.0/dist/fuse.min.js"
fuseJSCDNIntegrity = ""        # SRI override for the CDN script
staticPrefix = ""              # CDN prefix for RSS and local vendor files
```

- Fuse.js and `/index.json` load on the first keystroke, not on page load.
- With an empty query the modal shows the five most recent posts, rendered by Hugo. `↑↓` navigates, `↵` opens. Typing replaces them with live results; clearing restores them.
- The index includes only `mainSections` pages. Use `noSearch: true` on a page to exclude it.
- `legacyMode: true` removes search entirely. A pinned default CDN URL gets a built-in SRI hash; override both CDN and integrity params together when you change it.

### Content Injection and Comments

Raw HTML injected at fixed points. Trusted content only.

```toml
postHeaderContent = ""   # before the page body, inside .post-content
postFooterContent = ""   # after the body, before related posts
postAds = ""             # after related posts, before comments
extraHead = ""           # before </head>
extraBody = ""           # before </body>
extraCSSFiles = ["css/custom.css"]

disqus = "your-shortname"   # a string, not a boolean
```

Disqus appears only when `disqus` is set and the page allows `showComments`.

### Static Assets

```toml
staticPrefix = ""
extraCSSFiles = ["css/custom.css"]
```

`extraCSSFiles` are Hugo resource paths under `assets/`, not public URLs. They concatenate with `css/index.css` and `css/color-schemes.css`, then minify and fingerprint into one stylesheet.

---

## Colors and Theme Toggle

There are two states, **light** and **dark**. There is no palette picker and no third theme. The only variable is `data-theme` on `<html>`.

- On load, `prefers-color-scheme` decides. While unpinned, the page follows the OS live, so changing the OS setting re-themes the open page without a reload.
- The header toggle, or the `t` key, flips the state and pins it for the session. Reload restores the OS default.

Palette values live in `themes/spacecraft/data/color-schemes.yaml` in six blocks: `light`, `dark`, `syntax-light`, `syntax-dark`, `mermaid-light`, and `mermaid-dark`. An example entry:

```yaml
palettes:
  spacecraft:
    light:
      "--bg-color": "#faf9f7"
      "--text-color": "#262626"
      "--link-color": "#ff5e1f"
    dark:
      "--bg-color": "#2e3440"
      "--text-color": "#e6e6e6"
      "--link-color": "#88c0d0"
```

`scripts/render-color-schemes.mjs` generates `assets/css/color-schemes.css` from the YAML. After a palette change, run `npm run build:diagrams` from the site root and commit both files. `assets/css/index.css` reads those variables; it is not the palette source. Syntax token colors use the same mechanism through `--syn-*`.

### Keyboard Shortcuts

| Key | Action |
|---|---|
| `Ctrl+K` | Open search |
| `t` | Toggle light/dark |
| `j` / `k` | Older / newer post |
| `?` | Show the shortcut help |
| `Esc` | Close search, lightbox, or help |

Shortcuts ignore keystrokes inside inputs and text areas. `legacyMode: true` disables them.

---

## Configurations by Content Type

Complete front-matter presets. Copy the block that matches the post type.

### Technical Documentation

```yaml
---
title: "Post Title"
viewMode: docs
showLastModified: true
showToc: true
---
```

Use `note`, `tip`, `warning`, and `details` throughout. Use `kbd` for shortcuts.

### Tutorial

```yaml
---
title: "Post Title"
viewMode: docs
showToc: true
---
```

Structure h2 headings as steps: `## 1. Install`, `## 2. Configure`, `## 3. Run`.

### Story or Short Story

```yaml
---
title: "Post Title"
viewMode: goofy
---
```

### Novel Chapter

```yaml
---
title: "Post Title"
viewMode: goofy
progressBar: true
show-title: false
---
```

Open the body with `chapter` and `epigraph` to replace the hidden title.

### Poem

```yaml
---
title: "Post Title"
viewMode: poem
show-title: false
---
```

Use `chapter` for the title and `poem` for each stanza group.

### Research Paper

```yaml
---
title: "Post Title"
viewMode: docs
showLastModified: true
abstract: "One paragraph summary of the paper."
---
```

### Scrollytelling Post

```yaml
---
title: "Post Title"
showToc: false
---
```

Wrap the body in `beats` and `beat`. Check the result with `npm test` before you publish.

### Recipe or Review

```yaml
---
title: "Post Title"
font: sans
---
```

Use `details` for ingredients and `rating` plus `spoiler` for reviews.

### Photo Essay

```yaml
---
title: "Post Title"
coverImage: "/images/hero.webp"
font: serif
imageFullBleed: true
showToc: false
---
```

---

## Full Parameter Reference

```yaml
---
title: "Post Title"
date: 2026-01-01
lastmod: 2026-12-22
description: ""
tags: []
categories: []
draft: false

# ── Typography ───────────────────────────────────
font: ""                  # mono | serif | sans | CSS font-family string (default: Atkinson)
dropCap: false            # large first letter on the first paragraph
justify: false            # justify paragraph text
numberedHeadings: false   # auto-number h2/h3/h4
epigraph: ""              # opening quote before the body
abstract: ""              # abstract block before the body

# ── ViewMode & Layout ───────────────────────────
viewMode: ""              # docs | poem | goofy | minimal
contentWidth: normal      # normal | wide | full | CSS width
coverImage: ""            # hero image; also first choice for og:image
heroImage: ""             # second image above the title
imageFullBleed: false     # stretch post images to viewport width
codeMaxHeight: "32rem"    # code block cap; "none" removes it
hrStyle: full             # small | full | CSS length

# ── Meta display ────────────────────────────────
progressBar: false
showReadingTime: false
showLastModified: false
showWordCount: false
noMeta: false             # hide the entire meta line
show-title: true          # hide the h1 from front matter
showDate: true            # granular: respects noMeta
showAuthor: true          # granular: respects noMeta

# ── Footer display ──────────────────────────────
hideFooter: false         # hide tags, share, related, nav, comments
showTags: true            # granular: respects hideFooter
showShare: true
showRelatedPosts: true
showPostNav: true
showComments: true
author:
  homepage: ""            # link the author name when set

# ── Structure ───────────────────────────────────
showToc: false
tocTitle: ""
tocSubTitle: ""
series: ""                # "Part N of M" box

# ── Thumbnails ──────────────────────────────────
thumbnail: ""
showThumbnailInList: true    # inherited from hugo.toml; set false to hide
showThumbnailInCatalog: true # inherited from hugo.toml; set false to hide

# ── Per-post injections ────────────────────────
customCSS: ""             # inline CSS in <head>
customJS: ""              # inline JS before </body>
customHead: ""            # raw HTML in <head>

# ── SEO ─────────────────────────────────────────
noindex: false
noSearch: false           # exclude from /index.json
---
```

## Hugo Version Compatibility

The theme declares `min_version = "0.132.0"`, mainly for goldmark passthrough and `render-passthrough.html`. CI builds with Hugo **0.162.0**. Cloudflare Pages ships **0.147.7**.

Templates must read the KaTeX cache with `readFile` and `unmarshal`:

```go
{{- $katexData := dict "katex-cache" (unmarshal (readFile "data/katex-cache.json")) }}
```

`site.Data` was removed in newer Hugo, and `hugo.Data` does not exist in older Hugo. `readFile` plus `unmarshal` works on both.

## Build and Deployment

```bash
# First time / after cloning
git clone <repo>
cd themes/spacecraft && npm install

# Development: install deps, render diagrams + math + colors, start the server
npm run dev

# Pre-render only — run after new diagrams, math, or palette changes
npm run build:diagrams

# Checks: template test IDs, section config, beats, and node:test suites
npm test

# Production build
npm run build

# Hugo only (caches already built)
hugo server
hugo --minify
```

`npm run dev`, `build:diagrams`, and `build` all call `npm ci` in the theme first. All npm dependencies live in `themes/spacecraft/`; the root `package.json` holds scripts only. `node_modules/` is gitignored. SVGs, `data/mermaid-manifest.json`, `data/katex-cache.json`, and `assets/css/color-schemes.css` are committed, so a plain `hugo` build works without the pre-render scripts. GitHub Pages runs the full chain in `.github/workflows/hugo.yml`; Cloudflare Pages uses `npm run build` with output `public`.

## Security Note

These params pass raw HTML or CSS through Hugo's escape functions: `postHeaderContent`, `postFooterContent`, `postAds`, `extraHead`, `extraBody`, `customHead`, `customCSS`, `customJS`, `leftSidebarContent`, `rightSidebarContent`, and the `rawhtml` shortcode. `leftSidebarContent` and `rightSidebarContent` are listed in the theme README but are **not read by the current templates**.

All site content and params come from this repository. That makes this safe for a single-author site. For multi-author or untrusted content, remove `safeHTML` from the relevant templates or restrict which params are allowed.
