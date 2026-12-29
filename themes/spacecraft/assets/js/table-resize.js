(function() {
  var S = window.__SPACEBOY__;
  if (!S) return;
  var U = window.__sbUtils;
  if (!U) return;
  var onResize = U.onResize;

  var MIN_COLUMN_WIDTH_PX = 48;
  var COL_STEP_PX = 10;
  var COL_FAST_STEP_PX = 30;
  var MAX_ROW_PAD_PX = 60;
  var ROW_STEP_PX = 4;
  var ROW_FAST_STEP_PX = 12;

// Resizable table columns and row height. The table's borders are the
// handles; column separators drag from the header row and the bottom edge
// drags the vertical row padding. Keyboard arrows resize the handles.
function initTableResize() {
  if (S.enableTableResize === false) return;
  var content = document.querySelector('.post-content');
  if (!content) return;
  var positioners = [];

  content.querySelectorAll('.table-scroll').forEach(function(wrapper) {
    if (wrapper.classList.contains('has-col-resize')) return;
    var table = wrapper.querySelector('table');
    if (!table || !table.rows.length) return;
    var headerRow = (table.tHead && table.tHead.rows[0]) || table.rows[0];
    var colCount = headerRow ? headerRow.cells.length : 0;
    if (colCount < 2) return;
    wrapper.classList.add('has-col-resize');

    var colgroup = null;
    var colHandles = [];

    function measureColWidths() {
      var widths = [];
      for (var i = 0; i < colCount; i++) {
        widths.push(headerRow.cells[i].getBoundingClientRect().width);
      }
      return widths;
    }

    function ensureColgroup() {
      if (colgroup) return colgroup;
      colgroup = document.createElement('colgroup');
      for (var i = 0; i < colCount; i++) colgroup.appendChild(document.createElement('col'));
      table.insertBefore(colgroup, table.firstChild);
      return colgroup;
    }

    function applyColWidths(widths) {
      var group = ensureColgroup();
      for (var i = 0; i < widths.length; i++) {
        group.children[i].style.width = Math.round(widths[i]) + 'px';
      }
    }

    // Clamp a column pair to the minimum while preserving their sum,
    // so the table's total width never drifts.
    function clampPair(a, b) {
      var min = MIN_COLUMN_WIDTH_PX;
      if (a < min) { b += min - a; a = min; }
      if (b < min) { a += min - b; b = min; }
      return [a, b];
    }

    // Freeze the current render into px so drags reproduce it exactly.
    // Widths must be measured BEFORE switching to fixed layout — fixed
    // with no colgroup yet distributes columns equally, which would
    // corrupt the baseline.
    function lockLayout() {
      if (table.style.tableLayout === 'fixed') return;
      var widths = measureColWidths();
      var measured = table.getBoundingClientRect().width;
      table.style.tableLayout = 'fixed';
      table.style.width = Math.round(measured) + 'px';
      table.style.minWidth = '0';
      applyColWidths(widths);
      wrapper.classList.add('is-resized');
    }

    // Column handles live inside header cells, straddling the table's
    // native column border — the header separator itself is the grip.
    for (var i = 0; i < colCount - 1; i++) {
      (function(idx) {
        var cell = headerRow.cells[idx];
        var handle = document.createElement('div');
        handle.className = 'table-col-resizer';
        handle.setAttribute('role', 'separator');
        handle.setAttribute('aria-orientation', 'vertical');
        handle.setAttribute('aria-label', 'Resize column. Use left and right arrow keys.');
        handle.setAttribute('aria-valuemin', '0');
        handle.setAttribute('aria-valuenow', '0');
        handle.setAttribute('aria-valuemax', '0');
        handle.setAttribute('data-testid', 'table-col-resizer');
        handle.tabIndex = 0;
        cell.appendChild(handle);

        var startX, startWidths, lastX, rafId, dragging, keyStartWidths = null;

        function syncColAria(now, max) {
          handle.setAttribute('aria-valuenow', String(Math.round(now)));
          handle.setAttribute('aria-valuemax', String(Math.round(max)));
        }

        function applyResize(x) {
          var pair = clampPair(startWidths[idx] + (x - startX), startWidths[idx + 1] - (x - startX));
          var widths = startWidths.slice();
          widths[idx] = pair[0];
          widths[idx + 1] = pair[1];
          applyColWidths(widths);
          syncColAria(pair[0], pair[0] + pair[1]);
        }

        function onMove(e) {
          lastX = e.clientX;
          if (rafId) return;
          rafId = requestAnimationFrame(function() {
            rafId = null;
            applyResize(lastX);
          });
        }

        function onUp(cancelled) {
          if (lastX !== undefined && !cancelled) applyResize(lastX);
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          dragging = false;
          document.body.classList.remove('table-col-resize-active');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('keydown', onKeyDown);
        }
function onPointerUp(e) {
  onUp(e.type === 'pointercancel');
}


        function onKeyDown(e) {
          if (e.key === 'Escape') {
            if (dragging) {
              applyColWidths(startWidths);
              syncColAria(startWidths[idx], startWidths[idx] + startWidths[idx + 1]);
              onUp(true);
              return;
            }
            if (keyStartWidths) {
              applyColWidths(keyStartWidths);
              syncColAria(keyStartWidths[idx], keyStartWidths[idx] + keyStartWidths[idx + 1]);
              keyStartWidths = null;
            }
            return;
          }
          var step = e.shiftKey ? COL_FAST_STEP_PX : COL_STEP_PX;
          var dir = e.key === 'ArrowRight' ? step : (e.key === 'ArrowLeft' ? -step : 0);
          if (!dir) return;
          e.preventDefault();
          lockLayout();
          var widths = measureColWidths();
          if (!dragging && !keyStartWidths) keyStartWidths = widths.slice();
          var pair = clampPair(widths[idx] + dir, widths[idx + 1] - dir);
          widths[idx] = pair[0];
          widths[idx + 1] = pair[1];
          applyColWidths(widths);
          syncColAria(pair[0], pair[0] + pair[1]);
        }

        function onDown(e) {
          if (e.button !== 0) return;
          keyStartWidths = null;
          lockLayout();
          startX = e.clientX;
          startWidths = measureColWidths();
          lastX = undefined;
          dragging = true;
          document.body.classList.add('table-col-resize-active');
          if (handle.setPointerCapture) {
            try { handle.setPointerCapture(e.pointerId); } catch (_err) {}
          }
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onPointerUp);
          window.addEventListener('pointercancel', onPointerUp);
          window.addEventListener('keydown', onKeyDown);
          e.preventDefault();
        }

        handle.addEventListener('pointerdown', onDown);
        handle.addEventListener('keydown', onKeyDown);
        handle.addEventListener('blur', function() { keyStartWidths = null; });
        colHandles.push(handle);
      })(i);
    }

    function syncAllColAria() {
      var widths = measureColWidths();
      for (var j = 0; j < colHandles.length; j++) {
        colHandles[j].setAttribute('aria-valuenow', String(Math.round(widths[j])));
        colHandles[j].setAttribute('aria-valuemax', String(Math.round(widths[j] + widths[j + 1])));
      }
    }
    syncAllColAria();
    positioners.push(syncAllColAria);

    // Row-height handle: an invisible strip on the table's own bottom
    // edge, spanning the full table width so wide (scrolled) tables
    // stay grabbable. Dragging it grows/shrinks vertical row padding.
    var rowHandle = document.createElement('div');
    rowHandle.className = 'table-row-resizer';
    rowHandle.setAttribute('role', 'separator');
    rowHandle.setAttribute('aria-orientation', 'horizontal');
    rowHandle.setAttribute('aria-label', 'Adjust row height. Use up and down arrow keys.');
    rowHandle.setAttribute('aria-valuemin', '0');
    rowHandle.setAttribute('aria-valuemax', String(MAX_ROW_PAD_PX));
    rowHandle.setAttribute('aria-valuenow', '0');
    rowHandle.setAttribute('data-testid', 'table-row-resizer');
    rowHandle.tabIndex = 0;
    wrapper.appendChild(rowHandle);

    function syncRowAria(pad) {
      rowHandle.setAttribute('aria-valuenow', String(Math.round(pad)));
    }
    syncRowAria(0);

    function positionRowHandle() {
      rowHandle.style.width = Math.round(table.getBoundingClientRect().width) + 'px';
      rowHandle.style.bottom = (wrapper.offsetHeight - wrapper.clientHeight) + 'px';
    }
    positionRowHandle();
    positioners.push(positionRowHandle);

    var rowStartY, rowStartPad, rowLastY, rowRafId, rowDragging, rowKeyStartPad = null;
    var rowPad = 0;

    function applyRowPad(y) {
      rowPad = Math.max(0, Math.min(MAX_ROW_PAD_PX, Math.round(rowStartPad + (y - rowStartY))));
      wrapper.style.setProperty('--table-row-extra', rowPad + 'px');
      syncRowAria(rowPad);
    }

    function rowOnMove(e) {
      rowLastY = e.clientY;
      if (rowRafId) return;
      rowRafId = requestAnimationFrame(function() {
        rowRafId = null;
        applyRowPad(rowLastY);
      });
    }

    function rowOnUp(cancelled) {
      if (rowLastY !== undefined && !cancelled) applyRowPad(rowLastY);
      if (rowRafId) { cancelAnimationFrame(rowRafId); rowRafId = null; }
      rowDragging = false;
      document.body.classList.remove('table-row-resize-active');
      window.removeEventListener('pointermove', rowOnMove);
      window.removeEventListener('pointerup', rowOnPointerUp);
      window.removeEventListener('pointercancel', rowOnPointerUp);
      window.removeEventListener('keydown', rowOnKeyDown);
    }
function rowOnPointerUp(e) {
  rowOnUp(e.type === 'pointercancel');
}


    function rowOnKeyDown(e) {
      if (e.key === 'Escape') {
        if (rowDragging) {
          rowPad = rowStartPad;
          wrapper.style.setProperty('--table-row-extra', rowPad + 'px');
          syncRowAria(rowPad);
          rowOnUp(true);
          return;
        }
        if (rowKeyStartPad !== null) {
          rowPad = rowKeyStartPad;
          wrapper.style.setProperty('--table-row-extra', rowPad + 'px');
          syncRowAria(rowPad);
          rowKeyStartPad = null;
        }
        return;
      }
      var step = e.shiftKey ? ROW_FAST_STEP_PX : ROW_STEP_PX;
      var dir = e.key === 'ArrowDown' ? step : (e.key === 'ArrowUp' ? -step : 0);
      if (!dir) return;
      e.preventDefault();
      if (!rowDragging && rowKeyStartPad === null) rowKeyStartPad = rowPad;
      rowPad = Math.max(0, Math.min(MAX_ROW_PAD_PX, Math.round(rowPad + dir)));
      wrapper.style.setProperty('--table-row-extra', rowPad + 'px');
      syncRowAria(rowPad);
    }

    function rowOnDown(e) {
      if (e.button !== 0) return;
      rowKeyStartPad = null;
      rowStartY = e.clientY;
      rowStartPad = parseFloat(getComputedStyle(wrapper).getPropertyValue('--table-row-extra')) || 0;
      rowPad = rowStartPad;
      rowLastY = undefined;
      rowDragging = true;
      document.body.classList.add('table-row-resize-active');
      if (rowHandle.setPointerCapture) {
        try { rowHandle.setPointerCapture(e.pointerId); } catch (_err) {}
      }
      window.addEventListener('pointermove', rowOnMove);
      window.addEventListener('pointerup', rowOnPointerUp);
      window.addEventListener('pointercancel', rowOnPointerUp);
      window.addEventListener('keydown', rowOnKeyDown);
      e.preventDefault();
    }

    rowHandle.addEventListener('pointerdown', rowOnDown);
    rowHandle.addEventListener('keydown', rowOnKeyDown);
    rowHandle.addEventListener('blur', function() { rowKeyStartPad = null; });
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function() {
      positioners.forEach(function(fn) { fn(); });
    });
  }

  onResize(function() {
    positioners.forEach(function(fn) { fn(); });
  });
}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTableResize);
  } else {
    initTableResize();
  }
})();
