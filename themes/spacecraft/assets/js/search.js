(function() {
  var S = window.__SPACEBOY__;
  if (!S) return;
  var U = window.__sbUtils;
  if (!U) return;

  var SUMMARY_MAX_CHARS = 120;
  var MAX_RESULTS = 12;
  var SEARCH_DEBOUNCE_MS = 150;

  var closest = U.closest;
  var loadScriptWithFallback = U.loadScriptWithFallback;

  function initSearch() {
    var searchModal = document.getElementById('search-modal');
    var searchInput = document.getElementById('search-input');
    var searchResults = document.getElementById('search-results');
    if (!searchModal || !searchInput || !searchResults) return;

    var searchToggle = document.getElementById('search-toggle');
    var searchClose = document.getElementById('search-close');
    var searchBackdrop = document.getElementById('search-backdrop');
    var recentItems = [];
    var fuseInstance = null;
    var searchLoading = false;
    var searchFailed = false;
    var searchDebounce = null;
    var searchCallbacks = [];
    var activeIdx = -1;
    var resultSeq = 0;
    var indexUrl = (S.staticPrefix || '') + '/index.json';

    var recentDataEl = document.getElementById('search-recent-data');
    if (recentDataEl) {
      try {
        var parsed = JSON.parse(recentDataEl.textContent || '[]');
        if (Array.isArray(parsed)) recentItems = parsed;
      } catch (_err) {}
    }

    function asText(value) {
      return value === undefined || value === null ? '' : String(value);
    }

    // One builder for idle and live results. All text goes through textContent.
    function buildResultItem(item) {
      var link = document.createElement('a');
      link.className = 'search-result-item';
      link.setAttribute('href', asText(item.url) || '#');
      link.id = 'search-result-' + (++resultSeq);
      link.setAttribute('role', 'option');
      link.setAttribute('aria-selected', 'false');
      link.setAttribute('data-testid', 'search-result');

      var title = document.createElement('div');
      title.className = 'search-result-title';
      title.textContent = asText(item.title);
      link.appendChild(title);

      var meta = document.createElement('div');
      meta.className = 'search-result-meta';
      var date = document.createElement('span');
      date.className = 'search-result-date';
      date.textContent = asText(item.date);
      meta.appendChild(date);

      var tags = Array.isArray(item.tags) ? item.tags.slice(0, 4) : [];
      if (tags.length) {
        var tagWrap = document.createElement('span');
        tagWrap.className = 'search-result-tags';
        tags.forEach(function(tag) {
          var tagEl = document.createElement('span');
          tagEl.className = 'search-tag';
          tagEl.textContent = asText(tag);
          tagWrap.appendChild(tagEl);
        });
        meta.appendChild(tagWrap);
      }
      link.appendChild(meta);

      if (item.summary) {
        var summary = document.createElement('div');
        summary.className = 'search-result-summary';
        summary.textContent = asText(item.summary).slice(0, SUMMARY_MAX_CHARS) + '\u2026';
        link.appendChild(summary);
      }
      return link;
    }

    function clearActive() {
      activeIdx = -1;
      searchInput.removeAttribute('aria-activedescendant');
      searchInput.setAttribute('aria-expanded', 'false');
    }

    function renderResultList(items, target, clear) {
      var container = target || searchResults;
      if (clear !== false) container.textContent = '';
      items.forEach(function(item) { container.appendChild(buildResultItem(item)); });
      clearActive();
      if (items.length) searchInput.setAttribute('aria-expanded', 'true');
    }

    function setMessage(className, message) {
      searchResults.textContent = '';
      var p = document.createElement('p');
      p.className = className;
      p.textContent = message;
      searchResults.appendChild(p);
      clearActive();
    }

    function showIdle() {
      searchResults.textContent = '';
      if (recentItems.length) {
        var recent = document.createElement('div');
        recent.className = 'search-recent';
        recent.setAttribute('role', 'group');
        recent.setAttribute('aria-label', 'Recent posts');
        recent.setAttribute('data-testid', 'search-recent');
        var title = document.createElement('p');
        title.className = 'search-recent-title';
        title.setAttribute('data-testid', 'search-recent-title');
        title.textContent = 'Recent posts';
        recent.appendChild(title);
        renderResultList(recentItems, recent, false);
        searchResults.appendChild(recent);
        searchInput.setAttribute('aria-expanded', 'true');
      } else {
        clearActive();
      }
    }

    function showError() {
      setMessage('search-no-results search-error', 'Search is unavailable. Please try again.');
    }

    function showNoResults(query) {
      searchResults.textContent = '';
      var p = document.createElement('p');
      p.className = 'search-no-results';
      p.appendChild(document.createTextNode('No results for '));
      var strong = document.createElement('strong');
      strong.textContent = query;
      p.appendChild(strong);
      searchResults.appendChild(p);
      clearActive();
    }

    function setActive(idx) {
      var items = searchResults.querySelectorAll('.search-result-item');
      if (!items.length) return;
      if (activeIdx >= 0 && items[activeIdx]) {
        items[activeIdx].classList.remove('is-active');
        items[activeIdx].setAttribute('aria-selected', 'false');
      }
      activeIdx = Math.max(0, Math.min(idx, items.length - 1));
      var el = items[activeIdx];
      if (el) {
        el.classList.add('is-active');
        el.setAttribute('aria-selected', 'true');
        searchInput.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      }
    }

    function drainCallbacks() {
      var queued = searchCallbacks;
      searchCallbacks = [];
      queued.forEach(function(cb) { cb(); });
    }

    function failLoad() {
      searchLoading = false;
      searchFailed = true;
      showError();
      drainCallbacks();
    }

    function loadFuse(cb) {
      if (fuseInstance) {
        if (cb) cb();
        return;
      }
      // A hover prefetch has no query callback, so it never takes a queue slot.
      if (cb) searchCallbacks.push(cb);
      if (searchLoading) return;

      searchLoading = true;
      searchFailed = false;

      function fuseLoaded() {
        if (typeof Fuse === 'undefined') { failLoad(); return; }
        fetch(indexUrl)
          .then(function(r) {
            if (!r.ok) throw new Error('index request failed');
            return r.json();
          })
          .then(function(data) {
            fuseInstance = new Fuse(data, {
              keys: [
                { name: 'title',      weight: 0.5  },
                { name: 'tags',       weight: 0.25 },
                { name: 'categories', weight: 0.15 },
                { name: 'summary',    weight: 0.05 },
                { name: 'date',       weight: 0.025 },
                { name: 'imageAlts',  weight: 0.025 }
              ],
              threshold: 0.35,
              ignoreLocation: true,
              includeMatches: true,
              minMatchCharLength: 2
            });
            searchLoading = false;
            drainCallbacks();
          })
          .catch(failLoad);
      }
      loadScriptWithFallback(S.fuseJSLocal, S.fuseJSCDN, fuseLoaded, S.fuseJSCDNIntegrity || undefined);
    }

    function runSearch(q) {
      q = asText(q).trim();
      if (!q) { showIdle(); return; }
      if (searchFailed) { showError(); return; }
      if (!fuseInstance) {
        setMessage('search-hint', 'Loading\u2026');
        loadFuse(function() { runSearch(searchInput.value); });
        return;
      }
      var results = fuseInstance.search(q).slice(0, MAX_RESULTS);
      if (!results.length) { showNoResults(q); return; }
      renderResultList(results.map(function(r) { return r.item; }));
    }

    function openSearch() {
      if (!searchModal.open) searchModal.showModal();
      searchInput.focus();
    }

    function closeSearch() {
      if (searchModal.open) searchModal.close();
    }

    // The browser also closes the dialog on Esc and on light dismiss.
    searchModal.addEventListener('close', function() {
      searchInput.value = '';
      showIdle();
      if (searchToggle) searchToggle.focus();
    });

    if (searchToggle) searchToggle.addEventListener('click', openSearch);
    if (searchClose) searchClose.addEventListener('click', closeSearch);
    if (searchBackdrop) searchBackdrop.addEventListener('click', closeSearch);

    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (searchModal.open) closeSearch(); else openSearch();
      }
      if (searchModal.open && document.activeElement === searchInput) {
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIdx - 1); }
        if (e.key === 'Enter') {
          var items = searchResults.querySelectorAll('.search-result-item');
          var pick = activeIdx >= 0 ? items[activeIdx] : items[0];
          if (pick) window.location.href = pick.getAttribute('href');
        }
      }
    });

    searchInput.addEventListener('input', function() {
      searchFailed = false;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(function() { runSearch(searchInput.value); }, SEARCH_DEBOUNCE_MS);
    });

    searchResults.addEventListener('click', function(e) {
      if (closest(e.target, '.search-result-item')) closeSearch();
    });

    if (searchToggle) {
      searchToggle.addEventListener('mouseenter', function() { loadFuse(null); }, { once: true });
    }

    showIdle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch);
  } else {
    initSearch();
  }
})();
