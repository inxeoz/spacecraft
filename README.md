# Spacecraft

One Hugo site for two kinds of writing: the personal diary and the durable technical
reference. The diary holds stories, dates, and media lists. The docs hold steps,
commands, and reference data. Both use the same theme and build.

## Where the writing goes

| You want to write | Put it in |
|---|---|
| Steps, commands, or a fix that must be repeated | A topic folder in `content/` |
| What I did, felt, or learned on a day | A page in `content/` with a date |
| Media lists, comics, and personal pages | A page in `content/` |

One text has one home. Keep the steps, the story, and the distilled line in the
same page when they belong together. Link between pages instead of copying a text.

## What goes here

- One task per page. Install, configure, fix, verify, compare.
- Exact commands, paths, file names, package names, and versions.
- Errors and their fixes.
- Reference tables and checklists.
- A check step with the expected output.

## What does not go here

- Personal stories, dates, feelings, trip reports, project updates. That is the diary.
- Undated beliefs, quotes, or opinions. That is fuckeverybody.life.
- Media lists, anime lists, comics, photo posts. That is the diary.
- A page with no steps and no reference data. If it has no procedure and no facts,
  it is not a docs page.
- A copy of a diary post. Link to the post instead.

Topic folders: `ai`, `android`, `cloudflare`, `daily-standup-comic`, `database`, `docker`,
`frappe`, `git`, `hugo`, `linux`, `list-of-words-the-boy-who-loved`, `math`,
`my-anime-list`, `networking`, `programming`, `python`, `react-native`,
`redis_in_arch`, `remote`, `rhel`, `rongo-jongo`, `testing`, `verification`,
`virtualization`, `web`.

## Page model

One task per page. Put the page in the folder for its topic. Do not use the date in
the folder or file name.

````markdown
---
title: "Install X on Debian 12"
---

## What this does

One sentence.

## Before you start

- OS and version
- Packages or access that must exist first

## Steps

1. Run:

   ```bash
   command --with --flags
   ```

2. Run:

   ```bash
   next-command
   ```

## Check

```bash
verify-command
```

Expected: the line or state that shows success.

## If it fails

| Symptom | Cause | Fix |
|---|---|---|
| error text | reason | command or setting |
````

- Add `Tested with: <version>` when the steps depend on a version.
- Add a `date` only when the page is version specific. A normal reference page has no date.
- Put the condition before the command. "If the service is running, stop it:" then the command.
- Mark a destructive command with a warning line before it. Never hide `rm`, `dd`, `DROP`,
  `mkfs`, or a database restore in the middle of a step list.

## Writing rules

- Title is a task, not a topic. Write "Install Frappe on Debian 12", not "Frappe notes".
- One action per numbered step. Use the imperative form.
- Commands must run as written. Put placeholders in `<angle-brackets>`.
- Show the expected result after the command. The reader must know what success looks like.
- One page, one task. If the page passes 4000 words, split it and link the parts.
- Link related pages at the end. Do not use tags as the only link between pages.
- If the page describes one event, it is a diary post.
- For a story in steps with media, see [Beat scrollytelling](docs/beats.md).

## Repo map

- `content/`: site content (formerly the `inxeoz/source` submodule). Edit and
  commit it directly in this repo.
- `themes/spacecraft/`: theme. Theme changes go directly in this repo.
- `data/katex-cache.json` and `static/mermaid-cache/`: generated caches. They are
  committed. Rebuild them after you add math or a diagram.
- `public/`: built output. Do not edit.

## Preview and build

```bash
hugo server

npm run build:diagrams   # after adding Mermaid or KaTeX
npm run build            # production build, includes the caches
```

The build uses the `spacecraft` theme. Mermaid and KaTeX render at build time, so the
site has no runtime math or diagram script.

## Related sites

- fuckeverybody.life: `../2026-10-01-fuckeverybody.life` (undated beliefs)
