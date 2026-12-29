(function() {
  var tocIndexCache = new Map();

  function initTableOfContents() {
    var U = window.__sbUtils;
    function currentHeaderOffset() {
      return U ? U.headerOffset : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-offset-default')) || 0);
    }
    var mainTocNav = document.getElementById('toc-nav');
    var subTocNav = document.getElementById('toc-sub-nav');

    var article = document.getElementById('article');
    if (!article) return;

    // ── Collect headings ──
    var headings = [];
    article.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(function(el) {
      if (el.id) {
        headings.push({
          id: el.id,
          el: el,
          level: parseInt(el.tagName[1]),
          text: el.textContent.trim()
        });
      }
    });
    if (!headings.length) return;

    var headingsSig = headings.map(function(h) { return h.id; }).join('|');
    var tocLinkByIndex = tocIndexCache.get(headingsSig);
    if (!tocLinkByIndex) {
      var linkById = new Map();
      if (mainTocNav) {
        mainTocNav.querySelectorAll('a[href^="#"]').forEach(function(a) {
          var href = a.getAttribute('href');
          if (href && href.length > 1) linkById.set(href.slice(1), a);
        });
      }
      tocLinkByIndex = new Map();
      var nearest = null;
      headings.forEach(function(h, i) {
        var direct = linkById.get(h.id);
        if (direct) nearest = direct;
        tocLinkByIndex.set(i, nearest);
      });
      tocIndexCache.set(headingsSig, tocLinkByIndex);
    }

    // ── Determine content depth ──
    var hasH3 = headings.some(function(h) { return h.level >= 3; });
    var hasH2 = headings.some(function(h) { return h.level === 2; });

    // ── Active index ──
    function getActiveIndex() {
      var offset = currentHeaderOffset();
      for (var i = headings.length - 1; i >= 0; i--) {
        if (headings[i].el.getBoundingClientRect().top <= offset) return i;
      }
      return 0;
    }

    // ── Nearest linked heading, precomputed once for this heading set ──
    function findTocLink(startIdx) {
      return tocLinkByIndex.get(startIdx) || null;
    }

    function setActive(link) {
      if (!link) return;
      link.classList.add('active');
      link.setAttribute('aria-current', 'location');
    }

    function clearActive(container) {
      if (!container) return;
      container.querySelectorAll('a.active').forEach(function(a) {
        a.classList.remove('active');
        a.removeAttribute('aria-current');
      });
    }

    // ── Update main (left) TOC ──
    function updateMain(activeIdx) {
      if (!mainTocNav) return;
      clearActive(mainTocNav);
      var link = findTocLink(activeIdx);
      if (link) {
        setActive(link);
        scrollTocToActive(mainTocNav, link);
      }
    }

    function scrollTocToActive(container, link) {
      var cRect = container.getBoundingClientRect();
      var lRect = link.getBoundingClientRect();
      if (lRect.top < cRect.top + 8) {
        container.scrollTop -= (cRect.top - lRect.top) + 8;
      } else if (lRect.bottom > cRect.bottom - 8) {
        container.scrollTop += (lRect.bottom - cRect.bottom) + 8;
      }
    }

    // ── Build sub items from headings ──
    var lastSubParentIndex = null;
    var subItemElements = [];

    function buildSubItems(activeIdx) {
      var subs = [];
      var currentH2 = null;
      var currentH2Index = null;

      if (hasH3) {
        for (var i = activeIdx; i >= 0; i--) {
          if (headings[i].level === 2) { currentH2 = headings[i]; currentH2Index = i; break; }
        }
        // Fallback to first h2 when scrolled above all h2s
        if (!currentH2 && hasH2) {
          for (var i = 0; i < headings.length; i++) {
            if (headings[i].level === 2) { currentH2 = headings[i]; currentH2Index = i; break; }
          }
        }
      }

      if (currentH2Index !== lastSubParentIndex) {
        lastSubParentIndex = currentH2Index;

        var header = document.getElementById('sub-toc-header');
        if (!header) {
          var h = subTocNav.closest('.toc-card').querySelector('.toc-header');
          header = document.createElement('span');
          header.id = 'sub-toc-header';
          h.textContent = '';
          h.appendChild(header);
        }

        if (hasH3) {
          header.textContent = currentH2 ? currentH2.text : 'In this section';

          if (currentH2) {
            var start = headings.indexOf(currentH2);
            for (var i = start + 1; i < headings.length; i++) {
              if (headings[i].level === 2) break;
              if (headings[i].level >= 3) subs.push(headings[i]);
            }
          }
        } else {
          header.textContent = 'Sections';
          if (hasH2) {
            headings.forEach(function(h) {
              if (h.level === 2) subs.push(h);
            });
          }
        }

        if (subs.length === 0) {
          var empty = document.createElement('p');
          empty.className = 'sub-toc-empty';
          empty.textContent = 'No sub headings';
          subTocNav.textContent = '';
          subTocNav.appendChild(empty);
          subItemElements = [];
          return;
        }

        var list = document.createElement('ul');
        subs.forEach(function(h) {
          var li = document.createElement('li');
          var link = document.createElement('a');
          link.setAttribute('href', '#' + h.id);
          link.setAttribute('data-testid', 'toc-sub-link');
          link.setAttribute('data-level', String(h.level > 5 ? 5 : h.level));
          link.textContent = h.text;
          li.appendChild(link);
          list.appendChild(li);
        });
        subTocNav.textContent = '';
        subTocNav.appendChild(list);
        subItemElements = Array.from(subTocNav.querySelectorAll('a'));
      }
    }

    // ── Update sub (right) TOC ──
    function updateSub(activeIdx) {
      if (!subTocNav) return;

      buildSubItems(activeIdx);
      var items = subItemElements;
      if (!items.length) return;

      // Single active: only the heading currently in view
      clearActive(subTocNav);
      items.forEach(function(link) {
        if (link.getAttribute('href') === '#' + headings[activeIdx].id) setActive(link);
      });

      // Scroll active into view
      var activeLink = subTocNav.querySelector('a.active');
      if (activeLink) scrollTocToActive(subTocNav, activeLink);
    }

    function updateBoth() {
      var idx = getActiveIndex();
      updateMain(idx);
      updateSub(idx);
    }

    // ── Force active state for a specific index ──
    function activateIndex(idx) {
      updateMain(idx);
      updateSub(idx);
    }

    // ── Smooth scroll on click ──
    function setupSmoothScroll(container) {
      if (!container) return;
      container.addEventListener('click', function(e) {
        var link = e.target.closest('a[href^="#"]');
        if (!link) return;
        e.preventDefault();
        var rawId = link.getAttribute('href').slice(1);
        var target = document.getElementById(rawId);
        if (!target) return;

        var idx = headings.findIndex(function(h) { return h.id === rawId; });
        var activate = function() { if (idx >= 0) activateIndex(idx); };

        if (window.__sbScrollToHeading) {
          window.__sbScrollToHeading(target, activate);
        } else {
          target.scrollIntoView({ block: 'center' });
          activate();
        }

        if (window.history && window.history.pushState) {
          history.pushState(null, '', '#' + rawId);
        }
      });
    }
    setupSmoothScroll(mainTocNav);
    setupSmoothScroll(subTocNav);

    if (window.IntersectionObserver) {
      var tocObs = null;
      var lastObservedOffset = null;
      function setupObserver() {
        var offset = currentHeaderOffset();
        if (tocObs && offset === lastObservedOffset) return;
        lastObservedOffset = offset;
        if (tocObs) tocObs.disconnect();
        tocObs = new IntersectionObserver(function() { updateBoth(); }, { rootMargin: '-' + offset + 'px 0px -75% 0px' });
        headings.forEach(function(h) { tocObs.observe(h.el); });
      }
      setupObserver();
      if (U) U.onResize(setupObserver);
    } else {
      if (U) U.onScroll(updateBoth);
    }

    // ── Mobile toggle ──
    var toggleBtn = document.getElementById('toc-mobile-toggle');
    var mobileContent = document.getElementById('toc-mobile-content');
    if (toggleBtn && mobileContent) {
      toggleBtn.addEventListener('click', function() {
        var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
        toggleBtn.setAttribute('aria-expanded', String(!expanded));
        mobileContent.hidden = expanded;
      });
      mobileContent.addEventListener('click', function(e) {
        if (e.target.closest('a')) {
          mobileContent.hidden = true;
          toggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
      var mobileNav = mobileContent.querySelector('.toc-nav');
      if (mobileNav) setupSmoothScroll(mobileNav);
    }

    // ── Init ──
    updateBoth();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTableOfContents);
  } else {
    initTableOfContents();
  }
})();
