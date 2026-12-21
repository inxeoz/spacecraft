---
title: "Right-side presentation example"
date: 2026-12-21
draft: false
tags: ["hugo", "example", "presentation"]
viewMode: media
centerHeader: true
---

This post shows the reverse layout. The prose sits on the left, and the presentation media sits on the right.

{{< beats id="right-story" side="right" >}}

{{< beat id="right-set" media="/media/right-side-presentation/01-set-side.webp" title="Set the side" >}}

Set `side="right"` on the beats wrapper. The site puts the prose on the left and the media on the right.

Leave the parameter out to get the default layout. Then the media sits on the left and the prose on the right.

{{< /beat >}}

{{< beat id="right-beats" media="/media/right-side-presentation/02-write-beats.webp" title="Write the beats" >}}

Write one shortcode block for each step. Put the prose inside the block.

The order of the blocks sets the order of the story. Do not type a number in the source.

{{< /beat >}}

{{< beat id="right-open" media="/media/right-side-presentation/03-open-page.webp" title="Open the page" >}}

Open the page and scroll. The active image changes with the active paragraph.

Press the presentation icon in the header. The prose disappears, and the media fills the area below the header. Scrolling still selects the active image.

{{< /beat >}}

{{< beat id="right-loop" media="/media/right-side-presentation/04-loop.gif" poster="/media/right-side-presentation/04-loop-poster.jpg" title="Animated GIF frame" >}}

A GIF works in the same shortcode. The site shows the still frame while this beat is inactive.

When the beat becomes active, the GIF plays. Use a poster to keep inactive frames still.

{{< /beat >}}

{{< /beats >}}
