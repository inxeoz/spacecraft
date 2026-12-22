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
      <span class="setting-desc" data-testid="setting-desc-theme">Light, dark, or follow the system.</span>
    </div>
    <div class="setting-btns" role="group" aria-label="Theme">
      <button type="button" class="sbtn" id="sbtn-light"  data-action="theme" data-value="light"  aria-pressed="false" data-testid="theme-light-btn">Light</button>
      <button type="button" class="sbtn" id="sbtn-dark"   data-action="theme" data-value="dark"   aria-pressed="false" data-testid="theme-dark-btn">Dark</button>
      <button type="button" class="sbtn" id="sbtn-system" data-action="theme" data-value="system" aria-pressed="false" data-testid="theme-system-btn">System</button>
    </div>
  </div>

  <div class="setting-row" data-testid="setting-row-layout">
    <div class="setting-label-wrap" data-testid="setting-label-wrap-layout">
      <span class="setting-label" data-testid="setting-label-layout">Home Layout</span>
      <span class="setting-desc" data-testid="setting-desc-layout">Card grid, clean grid, or row list</span>
    </div>
    <div class="setting-btns" role="group" aria-label="Home layout">
      <button type="button" class="sbtn" id="sbtn-clean" data-action="layout" data-value="clean" aria-pressed="false" data-testid="layout-clean-btn">Clean Grid</button>
      <button type="button" class="sbtn" id="sbtn-grid" data-action="layout" data-value="grid" aria-pressed="false" data-testid="layout-grid-btn">Grid</button>
      <button type="button" class="sbtn" id="sbtn-list" data-action="layout" data-value="list" aria-pressed="false" data-testid="layout-list-btn">List</button>
    </div>
  </div>

</div>

<script>
(function () {
  var root = document.documentElement;
  var panel = document.getElementById('site-settings-panel');
  if (!panel) return;

  function safeGet(k)    { try { return sessionStorage.getItem(k); } catch (_) { return null; } }
  function safeSet(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} }
  function safeRemove(k) { try { sessionStorage.removeItem(k); } catch (_) {} }

  function applyTheme(t) {
    if (t === 'system') {
      safeRemove('theme');
      t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } else {
      safeSet('theme', t);
    }
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = t;
    if (window.updateThemeIcons) window.updateThemeIcons();
  }

  function refreshButtons() {
    var state = safeGet('theme') || 'system';
    var layout = root.getAttribute('data-catalog-layout') || 'grid';
    panel.querySelectorAll('.sbtn').forEach(function (b) {
      var on = (b.dataset.action === 'theme' && b.dataset.value === state) ||
               (b.dataset.action === 'layout' && b.dataset.value === layout);
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('active', on);
    });
  }
  window.__refreshThemeButtons = refreshButtons;

  window.__setSiteTheme = function (t) { applyTheme(t); refreshButtons(); };
  window.__setSiteLayout = function (l) {
    if (window.setCatalogLayout) window.setCatalogLayout(l);
    refreshButtons();
  };

  panel.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-action]') : null;
    if (!b || !panel.contains(b)) return;
    if (b.dataset.action === 'theme') window.__setSiteTheme(b.dataset.value);
    else if (b.dataset.action === 'layout') window.__setSiteLayout(b.dataset.value);
  });

  refreshButtons();
})();
</script>
