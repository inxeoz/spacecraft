---
title: "About"
date: 2026-03-07T12:00:00Z
draft: false
showShare: false
showRelatedPosts: false
showPostNav: false
showComments: false
---

<img class="about-avatar" src="https://cdn.jsdelivr.net/gh/inxeoz/i4z/icons/0466c8.svg" alt="inxeoz" data-testid="about-avatar">

Hi, I am Purushottam Singram — `inxeoz`, the author of this site.

- Website: [inxeoz.com](https://inxeoz.com)
- Email: [hello@inxeoz.com](mailto:hello@inxeoz.com)
- LinkedIn: [Purushottam Singram](https://www.linkedin.com/in/purushottam-singram)
- Dribbble: [@inxeoz](https://dribbble.com/inxeoz)

This site is built with [Hugo](https://gohugo.io) using the [Spacecraft](https://github.com/inxeoz/spacecraft) theme.

---

## Site Settings

<div class="site-settings" id="site-settings-panel" data-testid="site-settings">

  <div class="setting-row" data-testid="setting-row-theme">
    <div class="setting-label-wrap" data-testid="setting-label-wrap-theme">
      <span class="setting-label" data-testid="setting-label-theme">Theme</span>
      <span class="setting-desc" data-testid="setting-desc-theme">Light, dark, follow system, or pick a color palette</span>
    </div>
    <div class="setting-btns">
      <button class="sbtn" id="sbtn-light"  data-testid="theme-light-btn"  onclick="__setSiteTheme('light')">Light</button>
      <button class="sbtn" id="sbtn-dark"   data-testid="theme-dark-btn"   onclick="__setSiteTheme('dark')">Dark</button>
      <button class="sbtn" id="sbtn-system" data-testid="theme-system-btn" onclick="__setSiteTheme('system')">System</button>
      <button class="sbtn" id="sbtn-palette" data-testid="palette-more-btn" onclick="__togglePaletteDropdown()">More</button>
    </div>
  </div>

  <div class="setting-row" data-testid="setting-row-layout">
    <div class="setting-label-wrap" data-testid="setting-label-wrap-layout">
      <span class="setting-label" data-testid="setting-label-layout">Home Layout</span>
      <span class="setting-desc" data-testid="setting-desc-layout">Row list or card grid</span>
    </div>
    <div class="setting-btns">
      <button class="sbtn" id="sbtn-list" data-testid="layout-list-btn" onclick="__setSiteLayout('list')">List</button>
      <button class="sbtn" id="sbtn-grid" data-testid="layout-grid-btn" onclick="__setSiteLayout('grid')">Grid</button>
    </div>
  </div>

</div>

<script>
document.addEventListener('DOMContentLoaded', function () {
  var root = document.documentElement;
  var themeKey  = 'theme';
  var layoutKey = 'layout';

  function safeSet(k, v)    { try { sessionStorage.setItem(k, v); }    catch (_) {} }
  function safeRemove(k)    { try { sessionStorage.removeItem(k); }     catch (_) {} }
  function safeGet(k)       { try { return sessionStorage.getItem(k); } catch (_) { return null; } }

  /* ── active button state ── */
  function refreshButtons() {
    var theme  = root.getAttribute('data-theme');
    var isList = root.classList.contains('list-layout');
    var saved  = safeGet(themeKey);

    document.querySelectorAll('.sbtn').forEach(function (b) { b.classList.remove('active'); });

    if (saved === null) {
      var el = document.getElementById('sbtn-system');
      if (el) el.classList.add('active');
    } else if (theme === 'dark') {
      var el = document.getElementById('sbtn-dark');
      if (el) el.classList.add('active');
    } else {
      var el = document.getElementById('sbtn-light');
      if (el) el.classList.add('active');
    }

    var layoutEl = document.getElementById(isList ? 'sbtn-list' : 'sbtn-grid');
    if (layoutEl) layoutEl.classList.add('active');
  }
  window.__refreshThemeButtons = refreshButtons;

  /* ── theme setter ── */
  window.__setSiteTheme = function (t) {
    if (window.clearPalette) clearPalette();
    if (t === 'system') {
      safeRemove(themeKey);
      var pref = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.setAttribute('data-theme', pref);
      if (window.updateThemeIcons) updateThemeIcons();
    } else {
      var current = root.getAttribute('data-theme');
      if (current !== t) {
        if (window.toggleTheme) toggleTheme();
      } else {
        safeSet(themeKey, t);
        if (window.updateThemeIcons) updateThemeIcons();
      }
    }
    refreshButtons();
  };

  /* ── layout setter ── */
  window.__setSiteLayout = function (l) {
    var isList = root.classList.contains('list-layout');
    if ((l === 'list') !== isList && window.toggleLayout) toggleLayout();
    refreshButtons();
  };

  refreshButtons();
});
</script>
