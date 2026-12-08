/* eslint-disable */
/* global WebImporter */

/**
 * Parser for table-rates (ICICI Bank).
 * Base: table. Target block: blocks/table-rates, see blocks/table-rates/README.md.
 * Selectors:
 *   .interest-rates-table                       FD interest rates widget (amount-slab tab buttons)
 *   .text-rte .rte-content div.table > table    static rich-text tables (penalties, notices, charges)
 *
 * Rows map one to one to source <tr> (all <tbody> groups, via table.rows). Cells: <th> text is
 * bold (empty header cells stay empty), <td> keeps links, bold, italics and <br>. Explicit
 * colspan / rowspan are written out as empty cells, which the block merges back (README: an empty
 * header cell joins the cell above when that one spans one column, else the non-empty cell to its
 * left). Links to source DAM assets (/content/dam/...) are made absolute.
 *
 * FD rates widget: the page draws one slab table at a time (button[value] strip; tables rendered
 * from the fd-interest-rate*.json files). preprocess() below runs on the live page (scripts still
 * running), clicks every slab button, waits for its asynchronous redraw and stores each slab table
 * in a hidden holder (CAPTURE_CLASS) inside the widget. The parser emits one "Tab | <label>" row per
 * captured slab, followed by that slab's rows. Without a capture (offline HTML) it emits the slab
 * that is in the DOM, under its active button label. The widget heading / note stay default content
 * before the block. span.high-label ("HIGHEST" badges) is dropped.
 */

const CAPTURE_CLASS = 'excat-captured-tables';
const CAPTURE_ATTR = 'data-excat-tab-label';
const MISSING_ATTR = 'data-excat-missing-tabs';
const SOURCE_ORIGIN = 'https://www.icici.bank.in';

// Widgets whose tab buttons redraw a single table (live DOM)
const TABBED_WIDGETS = '.interest-rates-table';
const TAB_BUTTONS = '.tabs-list button[value]';
const TABLE_HOLDER = 'div.table';

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------ live capture (preprocess) */

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** The table the widget currently shows (never one from the capture holder). */
function currentTable(widget) {
  const holder = [...widget.querySelectorAll(TABLE_HOLDER)].find((h) => !h.closest(`.${CAPTURE_CLASS}`));
  return holder ? holder.querySelector('table') : null;
}

/**
 * Clicks a tab button and waits until it is active and the table is redrawn and stable (longer
 * when the table did not change, as two slabs may share the same rates). Resolves to the table
 * HTML, or '' on timeout.
 */
async function selectTab(widget, button, previous) {
  button.click();
  const start = Date.now();
  let last = null;
  let stableSince = 0;
  while (Date.now() - start < 6000) {
    await wait(60);
    const table = currentTable(widget);
    const html = table ? table.outerHTML : '';
    if (button.classList.contains('active') && html) {
      if (html !== last) {
        last = html;
        stableSince = Date.now();
      } else if (Date.now() - stableSince >= (html !== previous ? 150 : 900)) {
        return html;
      }
    }
  }
  return '';
}

/**
 * Live-page step, awaited by the import script's preprocess before block discovery: captures every
 * tab of each tabbed rate widget into a hidden holder the parser reads in transform.
 * @param {Document} document live page document
 */
export async function preprocess(document) {
  const widgets = [...document.querySelectorAll(TABBED_WIDGETS)];
  for (const widget of widgets) {
    const buttons = [...widget.querySelectorAll(TAB_BUTTONS)];
    if (!buttons.length || widget.querySelector(`.${CAPTURE_CLASS}`)) continue;
    const holder = document.createElement('div');
    holder.className = CAPTURE_CLASS;
    holder.hidden = true;
    const missing = [];
    const initial = buttons.find((b) => b.classList.contains('active'));
    let previous = currentTable(widget) ? currentTable(widget).outerHTML : '';
    for (const button of buttons) {
      const label = clean(button.textContent);
      let html = '';
      if (button === initial && previous) html = previous;
      else {
        try { html = await selectTab(widget, button, previous); } catch (e) { html = ''; }
      }
      if (!html) {
        missing.push(label);
        continue;
      }
      previous = html;
      const tab = document.createElement('div');
      tab.setAttribute(CAPTURE_ATTR, label);
      tab.innerHTML = html;
      holder.append(tab);
    }
    // Back to the tab the page opened with
    if (initial && !initial.classList.contains('active')) {
      try { await selectTab(widget, initial, previous); } catch (e) { /* keep captured state */ }
    }
    if (missing.length) {
      holder.setAttribute(MISSING_ATTR, missing.join(' | '));
      console.warn(`table-rates: slabs not captured: ${missing.join(', ')}`);
    }
    widget.append(holder);
  }
}

/* ------------------------------------------------------------------ cell content */

function absoluteHref(href) {
  if (!href) return '';
  if (/^\/content\/dam\//.test(href)) return `${SOURCE_ORIGIN}${href}`;
  return href;
}

/** Copies inline content: text, links, bold, italics, <br>; other wrappers are unwrapped. */
function copyInline(document, source, target, bold) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('script, style, button, img, svg, .high-label, .sr-only')) return;
    if (n.matches('br')) {
      target.append(document.createElement('br'));
      return;
    }
    let el = null;
    if (n.matches('a[href]')) {
      el = document.createElement('a');
      el.href = absoluteHref(n.getAttribute('href'));
    } else if (n.matches('strong, b') && !bold) {
      el = document.createElement('strong');
    } else if (n.matches('em, i')) {
      el = document.createElement('em');
    }
    if (el) {
      copyInline(document, n, el, bold);
      if (clean(el.textContent)) target.append(el);
    } else {
      copyInline(document, n, target, bold);
    }
  });
  return target;
}

const isBlank = (n) => (n.nodeType === 3 && !n.textContent.trim()) || (n.nodeType === 1 && n.matches('br'));

function trimInline(el) {
  while (el.firstChild && isBlank(el.firstChild)) el.firstChild.remove();
  while (el.lastChild && isBlank(el.lastChild)) el.lastChild.remove();
  if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.textContent = el.firstChild.textContent.replace(/^\s+/, '');
  if (el.lastChild && el.lastChild.nodeType === 3) el.lastChild.textContent = el.lastChild.textContent.replace(/\s+$/, '');
  return el;
}

/** Wraps all inline content of el in one <strong> (header cells). */
function boldAll(document, el) {
  if (!clean(el.textContent)) return el;
  const strong = document.createElement('strong');
  strong.append(...el.childNodes);
  el.append(strong);
  return el;
}

/**
 * Cell content: one inline run (single paragraph) or several paragraphs / lists.
 * Header cells: all text bold. Returns '' for an empty cell.
 */
function cellContent(document, cell, header) {
  const parts = [...cell.children].filter((c) => c.matches('p, div, ul, ol') && clean(c.textContent));
  if (parts.length > 1) {
    const out = [];
    [...cell.children].forEach((child) => {
      if (!clean(child.textContent)) return;
      if (child.matches('ul, ol') && !header) {
        const list = document.createElement(child.tagName.toLowerCase());
        [...child.children].filter((li) => li.tagName === 'LI').forEach((li) => {
          const item = trimInline(copyInline(document, li, document.createElement('li'), false));
          if (clean(item.textContent)) list.append(item);
        });
        if (list.children.length) out.push(list);
        return;
      }
      const p = trimInline(copyInline(document, child, document.createElement('p'), header));
      out.push(header ? boldAll(document, p) : p);
    });
    return out;
  }
  const span = trimInline(copyInline(document, cell, document.createElement('span'), header));
  if (!clean(span.textContent)) return '';
  if (header) boldAll(document, span);
  return [...span.childNodes];
}

/** Rows of a source table (all tbody groups), colspan / rowspan written out as empty cells. */
function tableRows(document, table) {
  const grid = [];
  const rows = [...table.rows];
  rows.forEach((tr, r) => {
    grid[r] = grid[r] || [];
    let c = 0;
    [...tr.cells].forEach((cell) => {
      while (grid[r][c] !== undefined) c += 1;
      const colspan = Math.max(1, parseInt(cell.getAttribute('colspan'), 10) || 1);
      const rowspan = Math.max(1, parseInt(cell.getAttribute('rowspan'), 10) || 1);
      grid[r][c] = cellContent(document, cell, cell.tagName === 'TH');
      for (let dc = 1; dc < colspan; dc += 1) grid[r][c + dc] = '';
      for (let dr = 1; dr < rowspan && r + dr < rows.length; dr += 1) {
        grid[r + dr] = grid[r + dr] || [];
        for (let dc = 0; dc < colspan; dc += 1) grid[r + dr][c + dc] = '';
      }
      c += colspan;
    });
  });
  const width = Math.max(0, ...grid.map((g) => g.length));
  return grid
    .map((g) => Array.from({ length: width }, (_, i) => (g[i] === undefined ? '' : g[i])))
    .filter((g) => g.some((cell) => cell !== '' && (!Array.isArray(cell) || cell.length)));
}

/** Pads every row to the same column count (fixed-column table). */
function pad(rows, width) {
  return rows.map((row) => (row.length < width ? [...row, ...Array(width - row.length).fill('')] : row));
}

/* ------------------------------------------------------------------ parse */

function parseTabbed(element, document) {
  const holder = element.querySelector(`.${CAPTURE_CLASS}`);
  let tabs = holder
    ? [...holder.querySelectorAll(`[${CAPTURE_ATTR}]`)]
      .map((t) => ({ label: t.getAttribute(CAPTURE_ATTR), table: t.querySelector('table') }))
      .filter((t) => t.label && t.table)
    : [];
  if (!tabs.length) {
    // No live capture: the slab in the DOM, under its active button label
    const table = currentTable(element);
    const active = element.querySelector(`${TAB_BUTTONS}.active`) || element.querySelector(TAB_BUTTONS);
    if (table) tabs = [{ label: active ? clean(active.textContent) : '', table }];
  }
  if (!tabs.length) return;

  const tabRows = tabs.map(({ label, table }) => ({ label, rows: tableRows(document, table) }));
  const width = Math.max(2, ...tabRows.flatMap((t) => t.rows.map((r) => r.length)));
  const cells = [];
  tabRows.forEach(({ label, rows }) => {
    if (tabRows.length > 1 && label) cells.push(['Tab', label]);
    cells.push(...rows);
  });

  // Heading and note above the widget's table stay default content
  const intro = [];
  const heading = [...element.querySelectorAll('.cmp__heading')].find((h) => !h.closest(`.${CAPTURE_CLASS}`));
  if (heading) {
    heading.querySelectorAll('h1, h2, h3, h4, h5, h6, p').forEach((el) => {
      if (!clean(el.textContent) || el.parentElement.closest('p')) return;
      if (/^H\d$/.test(el.tagName)) {
        const h = document.createElement(el.tagName.toLowerCase());
        h.textContent = clean(el.textContent);
        intro.push(h);
      } else {
        intro.push(trimInline(copyInline(document, el, document.createElement('p'), false)));
      }
    });
  }
  const notes = [...element.querySelectorAll('.additionalText')]
    .filter((n) => !n.closest(`.${CAPTURE_CLASS}`) && clean(n.textContent))
    .map((n) => trimInline(copyInline(document, n, document.createElement('p'), false)));

  const block = WebImporter.Blocks.createBlock(document, { name: 'table-rates', cells: pad(cells, width) });
  element.replaceWith(...intro, block, ...notes);
}

export default function parse(element, { document }) {
  if (!element.isConnected) return;
  if (element.matches(TABBED_WIDGETS) || element.querySelector(TAB_BUTTONS)) {
    parseTabbed(element, document);
    return;
  }
  const table = element.matches('table') ? element : element.querySelector('table');
  if (!table) return;
  const rows = tableRows(document, table);
  if (!rows.length) return;
  const width = Math.max(...rows.map((r) => r.length));
  const block = WebImporter.Blocks.createBlock(document, { name: 'table-rates', cells: pad(rows, width) });
  // A table alone in its div.table wrapper: replace the wrapper too
  const wrapper = table.parentElement && table.parentElement.matches('div.table')
    && table.parentElement.children.length === 1 ? table.parentElement : table;
  wrapper.replaceWith(block);
}
