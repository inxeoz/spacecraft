/* Spacecraft EPUB reader — all parsing/rendering happens in the browser. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var app = $('epub-app');
  if (!app || typeof ePub === 'undefined') return;

  var fileInput = $('epub-file');
  var dropZone = $('epub-drop');
  var statusEl = $('epub-status');
  var library = $('epub-library');
  var reader = $('epub-reader');
  var titleEl = $('epub-book-title');
  var pageEl = $('epub-page-info');
  var prevBtn = $('epub-prev');
  var nextBtn = $('epub-next');
  var tocBtn = $('epub-toc-btn');
  var tocPanel = $('epub-toc');
  var closeBtn = $('epub-close');
  var zoomOutBtn = $('epub-zoom-out');
  var zoomInBtn = $('epub-zoom-in');
  var viewport = $('epub-viewport');

  var book = null, rendition = null, lastLoc = null, positionKey = null, zoom = 100;

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function setStatus(msg) { statusEl.textContent = msg || ''; }

  // Match the site's current palette (light/dark/palette changes included).
  function applyBookTheme() {
    if (!rendition) return;
    try {
      var fontStack = (cssVar('--font-body') || 'Georgia') + ', Georgia, serif';
      var rules = {
        body: {
          color: cssVar('--text-color') || '#000',
          background: cssVar('--card-bg') || '#fff',
          'font-family': fontStack
        },
        a: { color: cssVar('--link-color') || '#08c' }
      };
      for (var i = 1; i <= 6; i++) rules['h' + i] = { 'font-family': fontStack };
      rendition.themes.default(rules);
      rendition.themes.fontSize(zoom + '%');
    } catch (e) { /* theme hook failure is non-fatal */ }
  }
  if (window.MutationObserver) {
    new MutationObserver(applyBookTheme)
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function onLocated(loc, thisBook) {
    if (book !== thisBook) return;
    if (!loc || !loc.start) return;
    lastLoc = loc;
    var shown = loc.start.displayed || {};
    if (shown.total) {
      pageEl.textContent = 'Page ' + shown.page + ' of ' + shown.total;
    } else if (typeof loc.start.percentage === 'number') {
      pageEl.textContent = Math.round(loc.start.percentage * 100) + '%';
    }
    if (positionKey) {
      try { localStorage.setItem(positionKey, loc.start.cfi); } catch (e) {}
    }
  }

  function buildToc(nav, thisBook, thisRendition) {
    tocPanel.innerHTML = '';
    var root = document.createElement('ul');
    (function append(items, ul) {
      items.forEach(function (item) {
        var li = document.createElement('li');
        if (item.href) {
          var a = document.createElement('a');
          a.href = '#';
          a.textContent = (item.label || '').trim() || '(untitled)';
          a.addEventListener('click', function (e) {
            e.preventDefault();
            if (book !== thisBook) return;
            thisRendition.display(item.href);
            tocPanel.hidden = true;
          });
          li.appendChild(a);
        } else {
          li.textContent = (item.label || '').trim();
          li.className = 'epub-toc-label';
        }
        if (item.subitems && item.subitems.length) {
          var sub = document.createElement('ul');
          append(item.subitems, sub);
          li.appendChild(sub);
        }
        ul.appendChild(li);
      });
    })(nav.toc || [], root);
    tocPanel.appendChild(root);
  }

  function openBook(data, filename) {
    if (book) { try { book.destroy(); } catch (e) {} book = null; rendition = null; lastLoc = null; }
    viewport.innerHTML = '';
    var thisBook = null;
    var openError = function () { setStatus('Could not open that file — is it a valid, DRM-free EPUB?'); };
    var err = function () { if (book !== thisBook) return; openError(); };
    try { thisBook = ePub(data); } catch (e) { openError(); return; }
    book = thisBook;

    positionKey = null;
    thisBook.loaded.metadata.then(function (meta) {
      if (book !== thisBook) return;
      titleEl.textContent = meta.title || filename || 'Untitled';
      positionKey = 'epubbook:' + (meta.title || filename);
      library.hidden = true;
      reader.hidden = false;
      setStatus('');
    }, err);

    var thisRendition = thisBook.renderTo(viewport, { width: '100%', height: '100%', spread: 'none' });
    rendition = thisRendition;
    thisRendition.on('relocated', function (loc) { onLocated(loc, thisBook); });
    applyBookTheme();

    thisBook.ready.then(function () {
      if (book !== thisBook) return;
      var saved = null;
      if (positionKey) { try { saved = localStorage.getItem(positionKey); } catch (e) {} }
      return thisRendition.display(saved || undefined);
    }, err);
    thisBook.loaded.navigation.then(function (nav) {
      if (book !== thisBook) return;
      buildToc(nav, thisBook, thisRendition);
    }, err);
  }

  function loadFile(file) {
    if (!file || !/\.epub$/i.test(file.name)) { setStatus('Please choose an .epub file.'); return; }
    setStatus('Opening "' + file.name + '"…');
    file.arrayBuffer().then(function (buf) { openBook(buf, file.name); },
      function () { setStatus('Could not read that file.'); });
  }

  function next() { if (rendition) rendition.next(); }
  function prev() { if (rendition) rendition.prev(); }

  fileInput.addEventListener('change', function () { if (fileInput.files[0]) loadFile(fileInput.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropZone.addEventListener(ev, function (e) { e.preventDefault(); dropZone.classList.remove('dragover'); });
  });
  dropZone.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  tocBtn.addEventListener('click', function () { tocPanel.hidden = !tocPanel.hidden; });
  closeBtn.addEventListener('click', function () {
    try { if (book) book.destroy(); } catch (e) {}
    book = null; rendition = null; lastLoc = null;
    viewport.innerHTML = '';
    pageEl.textContent = '';
    reader.hidden = true;
    library.hidden = false;
    setStatus('');
  });
  zoomOutBtn.addEventListener('click', function () { zoom = Math.max(70, zoom - 10); if (rendition) rendition.themes.fontSize(zoom + '%'); });
  zoomInBtn.addEventListener('click', function () { zoom = Math.min(180, zoom + 10); if (rendition) rendition.themes.fontSize(zoom + '%'); });

  document.addEventListener('keydown', function (e) {
    if (!rendition || reader.hidden) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
  });

  var touchX = null;
  viewport.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  viewport.addEventListener('touchend', function (e) {
    if (touchX === null || !rendition) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (dx < -40) next(); else if (dx > 40) prev();
    touchX = null;
  }, { passive: true });
})();
