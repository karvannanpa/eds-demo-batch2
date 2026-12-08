import { groupRowsByTab, buildTabList } from '../../scripts/block-tabs.js';

/*
 * Table (rates): authorable rate / notice table.
 *
 * Rows, in order (all optional):
 * - "Caption | <text>"  caption of the table it is in (in the shared rows: default caption)
 * - "Tab | <label>"     starts a tab (scripts/block-tabs.js); the rows after it form its table
 * - header row(s)       the first row of each table; the rows after it are header rows too
 *                       while every non-empty cell is bold
 * - data rows           a fully bold cell becomes a row header (<th scope="row">)
 *
 * Merged header cells: an empty header cell joins the header cell above it when that one
 * spans a single column (rowspan), otherwise the non-empty cell to its left (colspan).
 * Explicit colspan / rowspan (or data-colspan / data-rowspan) attributes are honoured too.
 */

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const squash = (s) => s.replace(/\s+/g, '');

function isCaptionRow(row) {
  const cells = [...row.children];
  return cells.length >= 2 && /^caption$/i.test(text(cells[0]));
}

function span(cell, name) {
  const value = parseInt(cell.getAttribute(name) || cell.getAttribute(`data-${name}`), 10);
  return Number.isInteger(value) && value > 1 ? value : 1;
}

/** A cell is bold when all its text sits inside <strong>/<b>. */
function isBold(cell) {
  const all = squash(cell.textContent);
  if (!all) return false;
  const bold = [...cell.querySelectorAll('strong, b')]
    .filter((el) => !el.parentElement.closest('strong, b'))
    .map((el) => el.textContent)
    .join('');
  return squash(bold) === all;
}

/** Moves the cell content into the table cell; drops bold wrappers (styling comes from CSS). */
function fill(target, cell, unwrapBold) {
  if (unwrapBold) {
    cell.querySelectorAll('strong, b').forEach((el) => el.replaceWith(...el.childNodes));
  }
  // single paragraph: inline its content
  const kids = [...cell.children];
  if (kids.length === 1 && kids[0].tagName === 'P' && text(kids[0]) === text(cell)) {
    target.append(...kids[0].childNodes);
  } else {
    target.append(...cell.childNodes);
  }
}

/**
 * Resolves header rows into a grid of cells with col/row spans.
 * @param {Element[]} rows authored header rows
 * @returns {{ cell: Element|null, colspan: number, rowspan: number, row: number }[][]}
 */
function resolveHeader(rows) {
  const grid = [];
  const owners = rows.map(() => []);
  rows.forEach((row, r) => {
    grid[r] = grid[r] || [];
    let c = 0;
    [...row.children].forEach((cell) => {
      while (grid[r][c]) c += 1; // skip columns taken by a rowspan from above
      const empty = !squash(cell.textContent) && !cell.querySelector('img, picture');
      const colspan = span(cell, 'colspan');
      const rowspan = span(cell, 'rowspan');
      if (empty && colspan === 1) {
        const above = r > 0 ? grid[r - 1][c] : null;
        if (above && above.cell && above.colspan === 1 && above.row + above.rowspan === r) {
          above.rowspan += 1;
          grid[r][c] = above;
          c += 1;
          return;
        }
        const left = c > 0 ? grid[r][c - 1] : null;
        if (left && left.cell && left.row === r) {
          left.colspan += 1;
          grid[r][c] = left;
          c += 1;
          return;
        }
      }
      const owner = {
        cell: empty ? null : cell, colspan, rowspan, row: r, col: c,
      };
      owners[r].push(owner);
      for (let dr = 0; dr < rowspan && r + dr < rows.length; dr += 1) {
        grid[r + dr] = grid[r + dr] || [];
        for (let dc = 0; dc < colspan; dc += 1) grid[r + dr][c + dc] = owner;
      }
      c += colspan;
    });
  });
  return { owners, columns: Math.max(0, ...grid.map((g) => g.length)) };
}

/**
 * Builds one scrollable table from authored rows.
 * @param {Element[]} rows
 * @param {string} fallbackCaption caption used when the rows author none
 * @param {string} fallbackLabel accessible name of the scroll region when there is no caption
 * @returns {Element|null}
 */
function buildTable(rows, fallbackCaption = '', fallbackLabel = '') {
  let captionRow = null;
  const content = rows.filter((row) => {
    if (isCaptionRow(row)) {
      captionRow = captionRow || row;
      return false;
    }
    return [...row.children].some((cell) => squash(cell.textContent) || cell.querySelector('img'));
  });
  if (!content.length) return null;

  // Block rows are as wide as the widest tab: columns after the last filled cell of every row of
  // this table are padding, not empty cells to merge
  const hasContent = (cell) => squash(cell.textContent) || cell.querySelector('img, picture');
  const used = Math.max(...content.map((row) => {
    const cells = [...row.children];
    for (let i = cells.length - 1; i >= 0; i -= 1) if (hasContent(cells[i])) return i + 1;
    return 0;
  }));
  content.forEach((row) => [...row.children].slice(used).forEach((cell) => cell.remove()));

  let headerCount = 1;
  while (headerCount < content.length) {
    const cells = [...content[headerCount].children].filter((cell) => squash(cell.textContent));
    if (!cells.length || !cells.every(isBold)) break;
    headerCount += 1;
  }
  const headerRows = content.slice(0, headerCount);
  const bodyRows = content.slice(headerCount);

  const table = document.createElement('table');
  const captionText = captionRow ? text(captionRow.children[1]) : fallbackCaption;
  if (captionText) {
    const caption = document.createElement('caption');
    if (captionRow) fill(caption, captionRow.children[1], false);
    else caption.textContent = captionText;
    table.append(caption);
  }

  const { owners, columns } = resolveHeader(headerRows);
  const thead = document.createElement('thead');
  owners.forEach((rowOwners) => {
    const tr = document.createElement('tr');
    rowOwners.forEach((owner) => {
      const th = document.createElement(owner.cell ? 'th' : 'td');
      if (owner.cell) {
        th.scope = owner.colspan > 1 ? 'colgroup' : 'col';
        fill(th, owner.cell, true);
      }
      if (owner.colspan > 1) th.colSpan = owner.colspan;
      if (owner.rowspan > 1) th.rowSpan = owner.rowspan;
      if (owner.col === 0) th.classList.add('table-rates-col-start');
      tr.append(th);
    });
    thead.append(tr);
  });
  table.append(thead);
  if (headerRows.length > 1) table.classList.add('table-rates-grouped');

  // grouped headers: a single column whose header spans every header row (e.g. Tenure) labels
  // the body rows; its body cells are tinted
  const labelColumns = headerRows.length > 1
    ? owners[0].filter((o) => o.cell && o.colspan === 1 && o.rowspan === headerRows.length)
      .map((o) => o.col)
    : [];

  let bodyColumns = 0;
  if (bodyRows.length) {
    const tbody = document.createElement('tbody');
    bodyRows.forEach((row) => {
      const tr = document.createElement('tr');
      let count = 0;
      [...row.children].forEach((cell) => {
        const header = isBold(cell);
        const td = document.createElement(header ? 'th' : 'td');
        if (header) td.scope = 'row';
        const colspan = span(cell, 'colspan');
        const rowspan = span(cell, 'rowspan');
        if (colspan > 1) td.colSpan = colspan;
        if (rowspan > 1) td.rowSpan = rowspan;
        fill(td, cell, header);
        if (!count) td.classList.add('table-rates-col-start');
        if (labelColumns.includes(count)) td.classList.add('table-rates-label');
        tr.append(td);
        count += colspan;
      });
      bodyColumns = Math.max(bodyColumns, count);
      tbody.append(tr);
    });
    table.append(tbody);
  }

  const scroller = document.createElement('div');
  scroller.className = 'table-rates-scroll';
  scroller.tabIndex = 0;
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', captionText || fallbackLabel || 'Table');
  scroller.style.setProperty('--table-rates-columns', Math.max(columns, bodyColumns, 1));
  scroller.append(table);
  return scroller;
}

/** Text of the nearest heading before the block in its section (accessible-name fallback). */
function precedingHeading(block) {
  let el = block.closest('.table-rates-wrapper') || block;
  while (el) {
    el = el.previousElementSibling;
    if (el && /^H[1-6]$/.test(el.tagName)) return text(el);
    const headings = el ? el.querySelectorAll('h1, h2, h3, h4, h5, h6') : [];
    if (headings.length) return text(headings[headings.length - 1]);
  }
  return '';
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  const { shared, tabs } = groupRowsByTab([...block.children]);
  const heading = precedingHeading(block);
  const sharedCaptionRow = shared.find(isCaptionRow);
  const sharedCaption = sharedCaptionRow ? text(sharedCaptionRow.children[1]) : '';

  if (!tabs.length) {
    const table = buildTable(shared, '', heading);
    block.replaceChildren(...(table ? [table] : []));
    return;
  }

  block.classList.add('tabs');
  const children = [];
  const sharedTable = buildTable(shared.filter((row) => !isCaptionRow(row)), '', heading);
  if (sharedTable) children.push(sharedTable);
  const panels = tabs.map((tab) => {
    const panel = document.createElement('div');
    panel.className = 'table-rates-panel';
    const table = buildTable(tab.rows, sharedCaption, tab.label);
    if (table) panel.append(table);
    return panel;
  });
  children.push(buildTabList('table-rates', tabs.map((t) => t.label), panels), ...panels);
  block.replaceChildren(...children);
}
