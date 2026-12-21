---
title: "Write a scrollytelling post in Hugo"
date: 2026-12-21
draft: false
tags: ["hugo", "writing"]
viewMode: media
---

This page shows the four steps I use to write a scrollytelling post. Each step has one short clip or image.

{{< beats id="scrolly-post" >}}

{{< beat id="source" media="/media/write-a-scrolly-post/01-source.mp4" poster="/media/write-a-scrolly-post/01-source-poster.jpg" matte="#242424" title="Writing the first draft" >}}

I write the story in plain Markdown first. One paragraph becomes one beat.

I give each beat a name. I never type a number, because order comes from the file.

{{< /beat >}}

{{< beat id="shortcodes" media="/media/write-a-scrolly-post/02-shortcodes.png" title="Beat shortcodes in the source file" >}}

Then I wrap the prose in shortcodes. I add the media path to each beat.

A video needs a poster. A dark matte keeps a non-16:9 clip centered in the frame.

{{< /beat >}}

{{< beat id="preview" media="/media/write-a-scrolly-post/03-preview.webp" title="Preview in the browser" >}}

I run `npm run dev` and scroll through the page. I check that each image changes at the right paragraph.

I press Presentation Mode to make sure the text disappears but the scroll still works.

{{< /beat >}}

{{< beat id="build" media="/media/write-a-scrolly-post/04-build.png" title="Passing checks" >}}

I run `npm test` and `npm run build`. The checker names the beat when an id repeats or a file is missing.

After that I set `draft: false` and commit the page with the media files.

{{< /beat >}}

{{< /beats >}}
