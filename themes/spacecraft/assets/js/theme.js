(function() {
  var S = window.__SPACEBOY__;
  if (!S) return;

  var root = document.documentElement;
  var U = window.__sbUtils;

  function safeGet(key) {
    try {
      return window.sessionStorage && window.sessionStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(key, value);
    } catch (_err) {}
  }

  // Show `onSel` icon when `isOn`, otherwise `offSel`
  function swapIcons(btnId, offSel, onSel, isOn) {
    var btn = document.getElementById(btnId);
    if (!btn) return;
    var off = btn.querySelector(offSel);
    var on = btn.querySelector(onSel);
    if (off && on) {
      off.style.display = isOn ? 'none' : 'inline';
      on.style.display = isOn ? 'inline' : 'none';
    }
  }

  // Exactly two states, light or dark — no palette, no third theme.
  // head.html picks the initial value before first paint: the OS preference,
  // unless the user pinned one. While unpinned we keep following the OS live;
  // the header toggle pins the choice for the session.
  function setTheme(next) {
    root.setAttribute('data-theme', next);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = next;
    updateThemeIcons();
  }

  var systemDark = null;
  function followSystem(e) {
    setTheme(e.matches ? 'dark' : 'light');
  }
  if (!safeGet('theme')) {
    systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    systemDark.addEventListener('change', followSystem);
  }

  function updateThemeIcons() {
    var isDark = root.getAttribute('data-theme') === 'dark';
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      var label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    swapIcons('theme-toggle', '.moon-icon', '.sun-icon', isDark);
  }

  var LAYOUT_DETAILS = {
    clean: { label: 'Clean grid', icon: '.clean-grid-icon' },
    grid: { label: 'Grid', icon: '.grid-icon' },
    list: { label: 'Row list', icon: '.list-icon' }
  };
  var LAYOUT_MODES = (S.catalogLayouts || [])
    .map(function(id) { return Object.assign({ id: id }, LAYOUT_DETAILS[id]); })
    .filter(function(mode) { return mode.label; });

  function getCatalogLayout() {
    var mode = root.getAttribute('data-catalog-layout');
    for (var i = 0; i < LAYOUT_MODES.length; i++) {
      if (LAYOUT_MODES[i].id === mode) return LAYOUT_MODES[i];
    }
    return LAYOUT_MODES[0];
  }

  function updateLayoutIcons() {
    var btn = document.getElementById('layout-toggle');
    if (!btn) return;
    var current = getCatalogLayout();
    var next = LAYOUT_MODES[(LAYOUT_MODES.indexOf(current) + 1) % LAYOUT_MODES.length];
    var label = 'Catalog layout: ' + current.label + '. Switch to ' + next.label;
    btn.title = label;
    btn.setAttribute('aria-label', label);
    LAYOUT_MODES.forEach(function(mode) {
      var icon = btn.querySelector(mode.icon);
      if (icon) icon.style.display = mode.id === current.id ? 'inline' : 'none';
    });
  }

  function updateTocIcons() {
    var btn = document.getElementById('toc-toggle');
    if (!btn) return;
    var hidden = root.classList.contains('toc-hidden');
    var label = hidden ? 'Open table of contents' : 'Hide table of contents';
    btn.setAttribute('aria-pressed', String(!hidden));
    btn.setAttribute('aria-label', label);
    btn.title = label;
    swapIcons('toc-toggle', '.toc-show-icon', '.toc-hide-icon', !hidden);
  }

  window.updateThemeIcons = updateThemeIcons;
  window.updateTocIcons = updateTocIcons;

  window.toggleTheme = function() {
    if (systemDark) {
      systemDark.removeEventListener('change', followSystem);
      systemDark = null;
    }
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    safeSet('theme', root.getAttribute('data-theme'));
    updateThemeIcons();
  };

  window.getCatalogLayout = function() {
    return getCatalogLayout().id;
  };

  window.setCatalogLayout = function(mode) {
    for (var i = 0; i < LAYOUT_MODES.length; i++) {
      if (LAYOUT_MODES[i].id !== mode) continue;
      root.setAttribute('data-catalog-layout', mode);
      safeSet('layout', mode);
      updateLayoutIcons();
      if (window.__refreshThemeButtons) window.__refreshThemeButtons();
      return;
    }
  };

  window.toggleLayout = function() {
    var current = getCatalogLayout();
    var next = LAYOUT_MODES[(LAYOUT_MODES.indexOf(current) + 1) % LAYOUT_MODES.length];
    window.setCatalogLayout(next.id);
  };

  window.toggleToc = function() {
    var isHidden = root.classList.toggle('toc-hidden');
    safeSet('toc', isHidden ? 'hide' : 'show');
    updateTocIcons();
  };

  // Theme/layout/toc/palette are applied to the DOM by the inline script in
  // head.html before first paint (anti-FOUC). Here we only sync the header
  // icons to whatever state is already active.
  updateThemeIcons();
  updateLayoutIcons();
  updateTocIcons();

  function initHeaderScroll() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var lastScrollY = window.pageYOffset || document.documentElement.scrollTop;

    U.onScroll(function(currentScrollY) {
      header.classList.toggle('scrolled', currentScrollY > 10);

      if (currentScrollY <= 0) {
        header.classList.remove('nav-hidden');
        lastScrollY = currentScrollY;
        return;
      }

      if (currentScrollY > lastScrollY && currentScrollY > 50) {
        header.classList.add('nav-hidden');
      } else if (currentScrollY < lastScrollY) {
        header.classList.remove('nav-hidden');
      }
      lastScrollY = currentScrollY;
    });
  }

  function initBackLink() {
    var backBtn = document.querySelector('.back-btn');
    if (!backBtn) return;
    backBtn.addEventListener('click', function(e) {
      var ref;
      try { ref = new URL(document.referrer); } catch (_err) { return; }
      if (history.length > 1 && ref.origin === window.location.origin) {
        e.preventDefault();
        history.back();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function() {
    initHeaderScroll();
    initBackLink();
  });
})();
