---
title: "The Daily Standup"
date: 2026-05-29
draft: false
tags: ["comic", "humor", "programming", "work"]
categories: ["Life"]
show-title: false
viewMode: media
---

<style>
.comic { max-width: 900px; margin: 0 auto; padding: 0 1rem; font-family: "Comic Sans MS","Chalkboard SE","Comic Neue",cursive; }
.comic-title { border: 3px solid var(--text-color); background: var(--text-color); color: var(--bg-color); text-align: center; padding: 1.25rem; margin-bottom: 12px; font-size: 1.5rem; font-weight: 900; letter-spacing: 0.05em; }
.comic-title small { display: block; font-size: 0.8rem; font-weight: normal; opacity: 0.75; letter-spacing: 0.02em; margin-top: 0.25rem; font-family: var(--font-body); }
.row { display: grid; gap: 10px; margin-bottom: 10px; }
.row-2 { grid-template-columns: 1fr 1fr; }
.row-3 { grid-template-columns: 1fr 1fr 1fr; }
.row-wide { grid-template-columns: 2fr 1fr; }
.panel { border: 3px solid var(--text-color); background: var(--card-bg); padding: 1rem 1.1rem 1.1rem; display: flex; flex-direction: column; justify-content: space-between; min-height: 130px; }
.cap { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--secondary-text); margin-bottom: 0.75rem; font-family: var(--font-body); }
.art { flex: 1; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; padding: 0.25rem 0; }
.bubble { border: 2px solid var(--text-color); border-radius: 16px; padding: 0.45rem 0.8rem; font-size: 0.85rem; line-height: 1.45; background: var(--bg-color); position: relative; }
.bubble::after { content:''; position:absolute; bottom:-9px; left:18px; border:7px solid transparent; border-top-color: var(--text-color); }
.bubble.r::after { left:auto; right:18px; }
.think { border-style: dotted; border-radius: 50%; padding: 0.5rem 0.9rem; }
.think::after { display: none; }
.shout { border-radius: 3px; font-weight: bold; transform: rotate(-0.5deg); }
.sfx { font-size: 1.8rem; font-weight: 900; color: var(--link-color); text-align: center; letter-spacing: -0.02em; }
.mono { font-family: var(--font-mono); font-size: 0.72rem; line-height: 1.4; background: var(--code-bg); padding: 0.6rem 0.75rem; }
@media(max-width:600px){ .row-2,.row-3,.row-wide { grid-template-columns:1fr; } }
</style>

<div class="comic">

<div class="comic-title">The Daily Standup<small>Episode 7 — "Yesterday, Today, and Blockers"</small></div>

<div class="row row-3">
  <div class="panel">
    <div class="cap">9:00 AM — the invite</div>
    <div class="art">🧑‍💻</div>
    <div class="bubble">Daily standup starting now. Please join.</div>
  </div>
  <div class="panel">
    <div class="cap">9:01 AM</div>
    <div class="art">🧑‍💻</div>
    <div class="bubble think">I was in the middle of something.</div>
  </div>
  <div class="panel">
    <div class="cap">9:02 AM — the team</div>
    <div class="art" style="font-size:1.4rem; flex-direction:column; gap:0.2rem;"><div>🧑‍💻 👩‍💻 🧑‍💻</div><div>👩‍💻 🧑‍💻 👩‍💻</div></div>
    <div class="bubble" style="text-align:center;">Six people. One camera. Seven muted mics.</div>
  </div>
</div>

<div class="row row-wide">
  <div class="panel">
    <div class="cap">9:03 AM — "What did you do yesterday?"</div>
    <div class="art" style="flex-direction:column;gap:0.5rem;">
      <div class="bubble">Merged the PR we discussed on Thursday—</div>
      <div class="bubble r">Which Thursday?</div>
      <div class="bubble">...Last Thursday.</div>
      <div class="bubble r">We had two PRs on Thursday.</div>
      <div class="bubble">The auth one.</div>
      <div class="bubble r" style="font-size:0.75rem;">Oh. I thought that was still in review.</div>
    </div>
  </div>
  <div class="panel">
    <div class="cap">9:04 AM</div>
    <div class="art">🧑‍💻</div>
    <div class="bubble think">It merged six days ago. I told you in Slack.</div>
  </div>
</div>

<div class="row row-3">
  <div class="panel">
    <div class="cap">9:06 AM — "What are you doing today?"</div>
    <div class="art">👩‍💻</div>
    <div class="bubble">Working on the ticket. Should be done EOD.</div>
  </div>
  <div class="panel">
    <div class="cap">9:06 AM — the PM</div>
    <div class="art">📋</div>
    <div class="bubble">Can we get that by 2?</div>
  </div>
  <div class="panel">
    <div class="cap">9:06 AM</div>
    <div class="art">👩‍💻</div>
    <div class="bubble think">EOD means end of day.<br>I said EOD.</div>
  </div>
</div>

<div class="row row-2">
  <div class="panel" style="min-height:160px;">
    <div class="cap">9:08 AM — "Any blockers?"</div>
    <div class="art" style="flex-direction:column;gap:0.4rem;">
      <div class="bubble">Yeah actually — I need credentials for the staging DB.</div>
      <div class="bubble r">Oh that's — yeah, DevOps handles that, ping @</div>
      <div class="bubble">I pinged them Thursday.</div>
      <div class="bubble r">Which Thursday?</div>
    </div>
  </div>
  <div class="panel" style="min-height:160px;">
    <div class="cap">9:08 AM — meanwhile</div>
    <div class="art">🧑‍💻</div>
    <div class="bubble think" style="font-size:0.8rem;">I had this blocker for eight days. I mentioned it at five standups. It will be added to the backlog and scheduled for "next sprint." We are already in the next sprint.</div>
  </div>
</div>

<div class="row row-3">
  <div class="panel">
    <div class="cap">9:11 AM — the sync</div>
    <div class="art">📋</div>
    <div class="bubble">Can we take this offline?</div>
  </div>
  <div class="panel">
    <div class="cap">9:11 AM</div>
    <div class="art">👩‍💻</div>
    <div class="bubble think">We ARE offline. This IS the standup.<br>The standup is the offline.</div>
  </div>
  <div class="panel">
    <div class="cap">9:12 AM</div>
    <div class="art"><div class="sfx">📅</div></div>
    <div class="bubble shout" style="text-align:center;">Calendar invite sent:<br>"Quick sync re: standup"<br>30 min · recurring</div>
  </div>
</div>

<div class="row">
  <div class="panel" style="min-height:80px; flex-direction:row; align-items:center; justify-content:space-between; gap:1rem;">
    <div class="art" style="flex:0;">🧑‍💻</div>
    <div style="flex:1;">
      <div class="bubble" style="font-style:italic;">"Okay, same time tomorrow. Good standup everyone."</div>
    </div>
    <div class="art" style="flex:0; font-size:1.5rem;">👩‍💻🧑‍💻👩‍💻<br style="line-height:0.5"><span style="font-size:0.7rem; font-family:var(--font-body); color:var(--secondary-text);">all left at 9:12:44</span></div>
  </div>
</div>

<div style="text-align:center;font-size:0.68rem;color:var(--secondary-text);margin-top:1rem;font-family:var(--font-body);text-transform:uppercase;letter-spacing:0.08em;">— end of episode 7 —<br>the blocker was resolved 11 days later</div>

</div>
