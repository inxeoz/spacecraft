(function() {
  var S = window.__SPACEBOY__;
  if (!S) return;
  var U = window.__sbUtils;
  if (!U) return;

  var BACK_TO_TOP_THRESHOLD_PX = 300;
  var CODE_COLLAPSE_DEBOUNCE_MS = 200;

  var closest = U.closest;
  var announce = U.announce;
  var copyText = U.copyText;
  var flashCheckmark = U.flashCheckmark;
  var onScroll = U.onScroll;
  var onResize = U.onResize;
  var scrollToHeading = U.scrollToHeading;
  var closeLightbox = function() {};

function initCopyCode() {
  document.addEventListener('click', function(e) {
    var btn = closest(e.target, '.copy-code-btn');
    if (!btn) return;
    var block = closest(btn, '.code-block-wrapper');
    var code = block && block.querySelector('code, pre');
    var text = code ? code.textContent || '' : '';
    if (!text) return;
    copyText(text, function() { flashCheckmark(btn, 'Copied!'); });
  });
}

function initNativeLazyImages() {
  if (!S.lazyImage) return;
  document.querySelectorAll('.post-content img, .post-card img').forEach(function(img) {
    if (!img.hasAttribute('loading')) img.setAttribute('loading', 'lazy');
  });
}

function initProgressBar() {
  var progressBar = document.getElementById('progress-bar');
  if (!progressBar) return;
  onScroll(function() {
    var docHeight = U.getDocHeight();
    if (docHeight <= 0) return;
    var pct = (window.pageYOffset / docHeight) * 100;
    progressBar.style.width = Math.min(100, Math.max(0, pct)) + '%';
  });
}


function initBackToTop() {
  var backToTop = document.getElementById('back-to-top');
  if (!backToTop) return;
  var bttVisible = false;
  onScroll(function(y) {
    var shouldShow = y > BACK_TO_TOP_THRESHOLD_PX;
    if (shouldShow === bttVisible) return;
    bttVisible = shouldShow;
    if (shouldShow) backToTop.removeAttribute('hidden');
    else backToTop.setAttribute('hidden', '');
  });
  backToTop.addEventListener('click', function() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}

function initHeadingAnchors(content) {
  var headings = content.querySelectorAll('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]');
  for (var i = 0; i < headings.length; i++) {
    (function(h) {
      var anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.href = '#' + h.id;
      anchor.setAttribute('data-testid', 'heading-anchor');
      anchor.setAttribute('aria-hidden', 'true');
      anchor.setAttribute('tabindex', '-1');
      anchor.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>';
      anchor.addEventListener('click', function(e) {
        e.preventDefault();
        var url = window.location.pathname + window.location.search + '#' + h.id;
        copyText(window.location.origin + url);
        history.pushState(null, '', url);
        scrollToHeading(h);
        announce('Link copied!');
      });
      h.appendChild(anchor);
    })(headings[i]);
  }
}

function initTableWrapping(content) {
  content.querySelectorAll('table').forEach(function(table) {
    if (table.parentNode.classList.contains('table-scroll')) return;
    var wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    table.parentNode.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  });
}

function initShare() {
  document.addEventListener('click', function(e) {
    var btn = closest(e.target, '.post-share-copy');
    if (!btn) return;
    copyText(window.location.href, function() { flashCheckmark(btn, 'Link copied!'); });
  });
}

function initLightbox() {
  var lightbox = null;
  var closeBtn = null;
  var lastLightboxFocus = null;
  var addedTabIndex = false;

  closeLightbox = function() {
    if (!lightbox || !lightbox.open) return;
    lightbox.close();
  };

  function onLightboxClose() {
    if (lastLightboxFocus && document.contains(lastLightboxFocus)) {
      if (addedTabIndex) lastLightboxFocus.removeAttribute('tabindex');
      if (lastLightboxFocus.focus) lastLightboxFocus.focus();
    }
    lastLightboxFocus = null;
    addedTabIndex = false;
  }

  function makeFocusable(el) {
    addedTabIndex = false;
    if (!el || el === document.body) return;
    if (el.hasAttribute('tabindex') || /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
    el.tabIndex = -1;
    addedTabIndex = true;
  }

  function openLightbox(node, trigger) {
    if (!lightbox) {
      lightbox = document.createElement('dialog');
      lightbox.className = 'lightbox-overlay';
      lightbox.setAttribute('aria-label', 'Image viewer');
      lightbox.setAttribute('data-testid', 'lightbox');
      lightbox.addEventListener('click', closeLightbox);
      lightbox.addEventListener('close', onLightboxClose);
      closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'lightbox-close';
      closeBtn.setAttribute('aria-label', 'Close image viewer');
      closeBtn.setAttribute('data-testid', 'lightbox-close');
      closeBtn.textContent = '\u00d7';
      document.body.appendChild(lightbox);
    }
    lastLightboxFocus = trigger || document.activeElement;
    makeFocusable(lastLightboxFocus);
    lightbox.replaceChildren(node, closeBtn);
    if (!lightbox.open) lightbox.showModal();
    closeBtn.focus();
  }

  document.addEventListener('click', function(e) {
    if (closest(e.target, '.lightbox-overlay')) return;
    var img = closest(e.target, '.post-content img');
    if (img && !closest(img, 'a') && !img.classList.contains('post-cover-image') && !img.classList.contains('post-hero-image') && !img.classList.contains('beat-media')) {
      openLightbox(img.cloneNode(true), img);
      return;
    }
    var diagram = closest(e.target, '.mermaid-diagram');
    if (diagram) {
      var svg = diagram.querySelector('svg');
      if (svg) openLightbox(svg.cloneNode(true), diagram);
    }
  });
}

function initCodeCollapse() {

  // ── Collapsible long code blocks ──────────────────────────────────
  // --code-max-height defines roughly how many lines (X) stay visible.
  // Up to X+5 lines: show the whole block, no controls — a "Show more"
  // that reveals a couple of lines is just noise. From X+6 lines on:
  // cut exactly after line X and add Show more / Show less.
  // Caps are responsive, so everything is re-measured on resize.
  var GRACE_LINES = 5;

  function refreshCodeCollapse() {
    var rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    document.querySelectorAll('.code-block-wrapper').forEach(function(wrapper) {
      // Show the wrap toggle only when lines actually overflow the block,
      // so desktop (wide content) doesn't get a useless button. Run before
      // the is-expanded early return so expanded blocks stay correct too.
      var pre = wrapper.querySelector('pre');
      if (pre) {
        var overflows = pre.scrollWidth > pre.clientWidth + 1;
        // While wrapped there is no horizontal overflow to measure — keep
        // the button so the user can still unwrap.
        if (wrapper.classList.contains('is-wrapped')) overflows = true;
        wrapper.classList.toggle('has-h-overflow', overflows);
      }
      if (wrapper.classList.contains('is-expanded')) return;
      if (!pre) return;
      var cs = getComputedStyle(pre);

      var capRaw = cs.getPropertyValue('--code-max-height').trim();
      var capPx;
      if (capRaw.slice(-3) === 'rem') capPx = parseFloat(capRaw) * rootFont;
      else if (capRaw.slice(-2) === 'vh') capPx = parseFloat(capRaw) / 100 * window.innerHeight;
      else capPx = parseFloat(capRaw);
      if (!isFinite(capPx)) capPx = parseFloat(cs.maxHeight);
      if (!isFinite(capPx)) return;

      var lineH = parseFloat(cs.lineHeight);
      if (!isFinite(lineH)) lineH = 1.6 * parseFloat(cs.fontSize);
      var padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      var totalLines = Math.round((pre.scrollHeight - padV) / lineH);
      var visibleLines = Math.max(3, Math.floor((capPx - padV) / lineH));

      var btn = wrapper.querySelector('.code-expand-btn');
      if (totalLines <= visibleLines + GRACE_LINES) {
        // Within the grace zone — show everything, no clipping, no button
        wrapper.classList.remove('is-collapsed');
        wrapper.classList.toggle('is-uncapped', totalLines > visibleLines);
        pre.style.maxHeight = '';
        if (btn) btn.remove();
        return;
      }

      // Long block — collapse to exactly `visibleLines` whole lines
      var cutPx = Math.round(visibleLines * lineH + padV);
      wrapper.dataset.codeCut = cutPx + 'px';
      wrapper.classList.remove('is-uncapped');
      wrapper.classList.add('is-collapsed');
      pre.style.maxHeight = cutPx + 'px';
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'code-expand-btn';
        btn.textContent = 'Show more';
        btn.setAttribute('data-testid', 'code-expand-btn');
        btn.setAttribute('aria-expanded', 'false');
        btn.addEventListener('click', function() {
          btn.blur();
          var scroller = document.scrollingElement || document.documentElement;
          var prevY = scroller.scrollTop;
          var expanded = wrapper.classList.toggle('is-expanded');
          wrapper.classList.toggle('is-collapsed', !expanded);
          pre.style.maxHeight = expanded ? 'none' : (wrapper.dataset.codeCut || '');
          btn.textContent = expanded ? 'Show less' : 'Show more';
          btn.setAttribute('aria-expanded', String(expanded));
          if (!expanded) {
            wrapper.scrollIntoView({ block: 'nearest' });
          } else {
            scroller.scrollTop = prevY;
            requestAnimationFrame(function() { scroller.scrollTop = prevY; });
          }
        });
        wrapper.appendChild(btn);
      }
    });
  }
  refreshCodeCollapse();
  // Re-measure once webfonts land — fallback-font metrics differ enough
  // to flip blocks across the collapse threshold.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshCodeCollapse);
  }
  var codeCollapseTimer;
  onResize(function() {
    clearTimeout(codeCollapseTimer);
    codeCollapseTimer = setTimeout(refreshCodeCollapse, CODE_COLLAPSE_DEBOUNCE_MS);
  });

  // ── Code line-wrap toggle ─────────────────────────────────────────
  document.addEventListener('click', function(e) {
    var btn = closest(e.target, '.wrap-code-btn');
    if (!btn) return;
    var wrapper = closest(btn, '.code-block-wrapper');
    if (!wrapper) return;
    wrapper.classList.toggle('is-wrapped');
    refreshCodeCollapse(); // wrapping changes the line count
  });
  }


function initKeyboardShortcuts() {
  // ── Keyboard shortcuts (j/k/t/?) ──────────────────────────────────
  var kbdOverlay = null;

  function toggleKbdOverlay() {
    if (!kbdOverlay) {
      kbdOverlay = document.createElement('dialog');
      kbdOverlay.className = 'kbd-overlay';
      kbdOverlay.setAttribute('aria-label', 'Keyboard shortcuts');
      kbdOverlay.setAttribute('data-testid', 'kbd-overlay');
      kbdOverlay.innerHTML =
        '<div class="kbd-panel">' +
          '<h2>Keyboard shortcuts</h2>' +
          '<div class="kbd-row"><span>Search</span><span><kbd>Ctrl</kbd> <kbd>K</kbd></span></div>' +
          '<div class="kbd-row"><span>Toggle theme</span><kbd>t</kbd></div>' +
          '<div class="kbd-row"><span>Older post</span><kbd>j</kbd></div>' +
          '<div class="kbd-row"><span>Newer post</span><kbd>k</kbd></div>' +
          '<div class="kbd-row"><span>This help</span><kbd>?</kbd></div>' +
          '<div class="kbd-row"><span>Close</span><kbd>Esc</kbd></div>' +
        '</div>';
      kbdOverlay.addEventListener('click', function(e) {
        if (!closest(e.target, '.kbd-panel')) kbdOverlay.close();
      });
      document.body.appendChild(kbdOverlay);
      kbdOverlay.showModal();
      return;
    }
    if (kbdOverlay.open) kbdOverlay.close(); else kbdOverlay.showModal();
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      closeLightbox();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (document.querySelector('dialog[open]')) return;

    if (e.key === '?') {
      e.preventDefault();
      toggleKbdOverlay();
    } else if (e.key === 'j' || e.key === 'k') {
      var link = document.querySelector(e.key === 'j' ? '.post-nav-older' : '.post-nav-newer');
      if (link) window.location.href = link.href;
    } else if (e.key === 't') {
      if (window.toggleTheme) window.toggleTheme();
    }
  });
  }

function initFeatures() {
  if (S.enableCopyCode && !S.legacyMode) initCopyCode();
  if (S.legacyMode) return;

  initNativeLazyImages();
  initProgressBar();
  initBackToTop();

  var content = document.querySelector('.post-content');
  if (content) {
    initHeadingAnchors(content);
    initTableWrapping(content);
  }

  initShare();
  initLightbox();
  initCodeCollapse();
  initKeyboardShortcuts();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFeatures);
} else {
  initFeatures();
}
})();
