(function() {
  var FALLBACK_HEADER_OFFSET_PX = 90;
  var headerOffset = FALLBACK_HEADER_OFFSET_PX;

  // One scroll listener and one resize listener serve every feature.
  // Callbacks run inside a single animation frame, so layout reads stay batched.
  var scrollSubscribers = [];
  var resizeSubscribers = [];
  var scrollQueued = false;
  var resizeQueued = false;
  var docHeight = 0;
  var docHeightValid = false;

  function currentScrollY() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function measureDocHeight() {
    docHeight = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    docHeightValid = true;
    return docHeight;
  }

  function flushScroll() {
    scrollQueued = false;
    var y = currentScrollY();
    scrollSubscribers.forEach(function(fn) { fn(y); });
  }

  function setRootVar(root, name, value) {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
  }

  function measureViewportMetrics() {
    var root = document.documentElement;
    var header = document.getElementById('site-header');
    var height = header ? Math.round(header.getBoundingClientRect().height) : 0;
    headerOffset = height || parseFloat(getComputedStyle(root).getPropertyValue('--header-offset-default')) || FALLBACK_HEADER_OFFSET_PX;
    setRootVar(root, '--header-offset', headerOffset + 'px');
    setRootVar(root, '--scrollbar-width', Math.max(0, window.innerWidth - root.clientWidth) + 'px');
  }

  function flushResize() {
    resizeQueued = false;
    docHeightValid = false;
    measureDocHeight();
    measureViewportMetrics();
    resizeSubscribers.forEach(function(fn) { fn(); });
  }

  window.addEventListener('scroll', function() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(flushScroll);
  }, { passive: true });

  window.addEventListener('resize', function() {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(flushResize);
  }, { passive: true });

  measureDocHeight();
  measureViewportMetrics();

  function closest(el, selector) {
    return el && el.nodeType === 1 ? el.closest(selector) : null;
  }

  function announce(msg) {
    var ann = document.getElementById('copy-announcement');
    if (!ann) return;
    ann.textContent = msg;
    setTimeout(function() { ann.textContent = ''; }, 2000);
  }

  var CHECK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success-color)" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  function copyText(text, onSuccess) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { if (document.execCommand('copy') && onSuccess) onSuccess(); } catch (_err) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess || function() {}, fallback);
    } else {
      fallback();
    }
  }

  function flashCheckmark(btn, msg) {
    var origHTML = btn.innerHTML;
    btn.innerHTML = CHECK_SVG;
    announce(msg);
    setTimeout(function() { btn.innerHTML = origHTML; }, 2000);
  }

  function scrollToHeading(target, done) {
    var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
    function flashHeading() {
      target.classList.remove('heading-highlight');
      void target.offsetWidth;
      target.classList.add('heading-highlight');
      setTimeout(function() { target.classList.remove('heading-highlight'); }, 1600);
    }
    if (prefersReducedMotion) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      flashHeading();
      if (done) done();
      return;
    }
    var offset = parseFloat(getComputedStyle(target).scrollMarginTop) || headerOffset;
    var targetY = target.getBoundingClientRect().top + window.pageYOffset - offset;
    var startY = window.pageYOffset;
    var distance = targetY - startY;
    if (Math.abs(distance) < 5) { flashHeading(); if (done) done(); return; }
    var duration = Math.min(800, Math.max(250, Math.abs(distance) * 0.4));
    var startTime = null;
    function step(now) {
      if (!startTime) startTime = now;
      var p = Math.min((now - startTime) / duration, 1);
      window.scrollTo(0, startY + distance * easeOutCubic(p));
      if (p < 1) { window.requestAnimationFrame(step); } else { flashHeading(); if (done) done(); }
    }
    window.requestAnimationFrame(step);
  }

  function loadScriptWithFallback(localSrc, cdnSrc, done, integrity) {
    if (!localSrc && !cdnSrc) {
      if (done) done();
      return;
    }

    function inject(src, onError) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      if (integrity && src === cdnSrc) {
        script.integrity = integrity;
        script.crossOrigin = 'anonymous';
      }
      script.onload = function() { if (done) done(); };
      script.onerror = onError || function() { if (done) done(); };
      document.head.appendChild(script);
    }

    if (localSrc && cdnSrc && localSrc !== cdnSrc) {
      inject(localSrc, function() { inject(cdnSrc); });
    } else {
      inject(localSrc || cdnSrc);
    }
  }

  window.__sbUtils = {
    get headerOffset() { return headerOffset; },
    closest: closest,
    announce: announce,
    copyText: copyText,
    flashCheckmark: flashCheckmark,
    scrollToHeading: scrollToHeading,
    loadScriptWithFallback: loadScriptWithFallback,
    onScroll: function(fn) {
      scrollSubscribers.push(fn);
      fn(currentScrollY());
    },
    onResize: function(fn) { resizeSubscribers.push(fn); },
    refreshMetrics: function() { measureDocHeight(); measureViewportMetrics(); },
    getDocHeight: function() {
      if (!docHeightValid) measureDocHeight();
      return docHeight;
    }
  };
  window.__sbScrollToHeading = scrollToHeading;
})();
