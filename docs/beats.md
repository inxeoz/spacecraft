# Beat scrollytelling

Use Beat pages to tell a story in steps. Each step, called a beat, holds prose
and one image or video. The page shows a sticky media panel. Scrolling selects
the active beat. A reader can press "Presentation Mode" to hide the prose and
give the media the full screen. Scrolling still selects the beat.

## Where the page goes

Put a diary story or a media story in a diary folder, for example
`content/daily-standup-comic/`. Put a repeatable procedure in a topic folder.
Do not set `type` in front matter. A new top-level folder must be in
`mainSections` in `hugo.toml`.

## Shortcodes

`{{< beats >}}` opens the section. Its parameters are:

| Parameter | Required | Meaning |
|---|---|---|
| `id` | No | Section id. The page renders `id="beats-<value>"`. |
| `presentation` | No | Set to `false` to opt this section out. The Presentation Mode button is in the site header and appears when the page has beats. |
| `side` | No | `left` keeps media on the left and prose on the right. `right` puts prose on the left and media on the right. Default: `left`. |

`{{< beat >}}` opens one step. Its parameters are:

| Parameter | Required | Meaning |
|---|---|---|
| `id` | Yes | Unique name. Use letters, digits, and hyphens. The page renders `id="beat-<value>"`. |
| `media` | Yes | Image path, video path, or remote URL. |
| `poster` | For video | Poster image for the video. |
| `matte` | No | CSS color behind letterboxed media. Quote values such as `#242424`. |
| `title` | No | `alt` text for an image or `aria-label` for a video. |

## Source rules

- Put every `beat` inside a `beats` wrapper.
- Let order set the story. Do not number beats.
- Use a unique `id` on every beat in the site.
- Start a local media path with `/`. The file must exist under `static/`. For a remote file, use `http://` or `https://`.
- Use an image, an animated GIF, or a video (`mp4`, `webm`, `mov`). Give every video a poster. A GIF can use `poster` for a still frame.
- Put prose on its own lines between the open and close tags. A blank line before the prose makes the Markdown easy to read.
- Keep inline HTML simple and trusted. The site uses `unsafe = true`.

Put media files under `static/media/<slug>/`.

## Example

```markdown
---
title: "A short title"
date: 2026-12-21
draft: true
tags: ["example"]
viewMode: media
---

{{< beats id="example" >}}

{{< beat id="first" media="/media/example/01-first.webp" title="First image" >}}

The first paragraph.

{{< /beat >}}

{{< beat id="second" media="/media/example/02-second.webp" >}}

The second paragraph.

{{< /beat >}}

{{< /beats >}}
```

A complete post with `side="right"` is at `content/right-side-presentation.md`.

## Examine the page

```bash
npm run dev
```

Scroll through the page. Press Presentation Mode. The prose disappears, but
scrolling still changes the media.

## Run checks

```bash
npm test
```
