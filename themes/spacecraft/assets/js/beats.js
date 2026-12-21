(function () {
  'use strict';
  var U = window.__sbUtils;
  if (!U) return;

  var DESKTOP = window.matchMedia('(min-width: 1201px)');
  var MID_RATIO = 0.5;
  var MODE_KEY = 'spacecraft:beats:presentation';
  var sections = [];
  var listeners = [];
  var modeButton = null;
  var destroyed = false;

  function on(target, type, fn) {
    target.addEventListener(type, fn);
    listeners.push({ target: target, type: type, fn: fn });
  }

  function syncHeaderHeight() {
    var header = document.getElementById('site-header');
    var height = header ? header.getBoundingClientRect().height : 0;
    sections.forEach(function (state) {
      state.section.style.setProperty('--beats-header-h', height + 'px');
    });
  }

  function isVideo(src) {
    return /\.(mp4|webm|mov)(\?.*)?$/i.test(src || '');
  }

  function isGif(src) {
    return /\.gif(\?.*)?$/i.test(src || '');
  }

  function syncGif(node, active) {
    var gifSrc = node.getAttribute('data-gif-src');
    if (!gifSrc) return;
    var target = active ? gifSrc : node.getAttribute('data-gif-still');
    if (target && node.getAttribute('src') !== target) node.src = target;
  }

  function makeMedia(beat, inline) {
    var src = beat.getAttribute('data-media') || '';
    var label = beat.getAttribute('data-title') || '';
    var matte = beat.getAttribute('data-matte');
    var node = isVideo(src) ? document.createElement('video') : document.createElement('img');

    node.className = 'beat-media' + (inline ? ' beat-media-inline' : '');
    node.setAttribute('alt', label);
    if (matte) {
      node.setAttribute('data-matte', '');
      node.style.backgroundColor = matte;
    }

    if (node.tagName === 'VIDEO') {
      node.muted = true;
      node.loop = true;
      node.playsInline = true;
      node.setAttribute('playsinline', '');
      node.preload = 'none';
      var poster = beat.getAttribute('data-poster');
      if (poster) node.poster = poster;
    } else {
      node.loading = 'lazy';
      node.decoding = 'async';
      if (isGif(src)) {
        var still = beat.getAttribute('data-poster');
        if (still) {
          node.setAttribute('data-gif-src', src);
          node.setAttribute('data-gif-still', still);
          src = still;
        }
      }
    }
    node.src = src;
    return node;
  }

  function build(section) {
    var beats = [].slice.call(section.querySelectorAll('[data-beat]'));
    var frames = section.querySelector('[data-beats-frames]');
    if (!beats.length || !frames) return null;

    var items = beats.map(function (beat, index) {
      var frame = document.createElement('div');
      frame.className = 'beat-frame';
      frame.setAttribute('data-index', String(index));
      var matte = beat.getAttribute('data-matte');
      if (matte) {
        frame.setAttribute('data-matte', matte);
        frame.style.backgroundColor = matte;
      }
      frame.appendChild(makeMedia(beat, false));
      frames.appendChild(frame);

      var figure = document.createElement('figure');
      figure.className = 'beat-inline';
      figure.appendChild(makeMedia(beat, true));
      beat.insertBefore(figure, beat.firstChild);

      return { beat: beat, frame: frame };
    });

    var state = { section: section, items: items, active: -1 };
    sections.push(state);
    return state;
  }

  function setMode(on) {
    sections.forEach(function (state) {
      if (!state.section.hasAttribute('data-presentation-available')) return;
      if (on) state.section.setAttribute('data-presentation', '');
      else state.section.removeAttribute('data-presentation');
    });
    if (modeButton) modeButton.setAttribute('aria-pressed', on ? 'true' : 'false');
    try { sessionStorage.setItem(MODE_KEY, on ? '1' : '0'); } catch (ignored) {}
    U.refreshMetrics();
    update();
  }

  function update() {
    if (destroyed) return;
    sections.forEach(function (state) {
      var next = 0;
      state.items.forEach(function (item, index) {
        if (item.beat.getBoundingClientRect().top <= window.innerHeight * MID_RATIO) next = index;
      });
      if (next === state.active) return;

      state.items.forEach(function (item, index) {
        var active = index === next;
        item.beat.classList.toggle('is-active', active);
        item.frame.classList.toggle('is-active', active);
        [].forEach.call(item.frame.querySelectorAll('video'), function (video) {
          if (active && DESKTOP.matches && video.paused) video.play().catch(function () {});
          else if (!video.paused) video.pause();
        });
        [].forEach.call(item.beat.querySelectorAll('video'), function (video) {
          if (active && !DESKTOP.matches && video.paused) video.play().catch(function () {});
          else if (!video.paused) video.pause();
        });
        [].forEach.call(item.frame.querySelectorAll('img[data-gif-src]'), function (img) {
          syncGif(img, active);
        });
        [].forEach.call(item.beat.querySelectorAll('img[data-gif-src]'), function (img) {
          syncGif(img, active);
        });
      });
      state.active = next;
    });
  }

  function destroy() {
    destroyed = true;
    listeners.forEach(function (entry) {
      entry.target.removeEventListener(entry.type, entry.fn);
    });
    listeners = [];
    sections.forEach(function (state) {
      state.items.forEach(function (item) {
        [].forEach.call(item.frame.querySelectorAll('video'), function (video) { video.pause(); });
        [].forEach.call(item.beat.querySelectorAll('video'), function (video) { video.pause(); });
      });
    });
    sections = [];
    if (modeButton) {
      modeButton.setAttribute('hidden', '');
      modeButton.setAttribute('aria-pressed', 'false');
    }
    delete window.__sbBeats;
  }

  [].forEach.call(document.querySelectorAll('[data-beats]'), build);
  if (!sections.length) return;

  modeButton = document.querySelector('[data-beats-mode]');
  var available = sections.some(function (state) {
    return state.section.hasAttribute('data-presentation-available');
  });
  if (modeButton && available) {
    modeButton.removeAttribute('hidden');
    on(modeButton, 'click', function () {
      var isOn = sections.some(function (state) {
        return state.section.hasAttribute('data-presentation');
      });
      setMode(!isOn);
    });
  }

  window.__sbBeats = { destroy: destroy };

  syncHeaderHeight();

  var remembered = false;
  try { remembered = sessionStorage.getItem(MODE_KEY) === '1'; } catch (ignored) {}
  if (remembered && available) setMode(true);

  U.onScroll(function () { update(); });
  U.onResize(function () { syncHeaderHeight(); update(); });
  update();
})();
