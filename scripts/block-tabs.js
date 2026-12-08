/*
 * Shared "Tab | label" row convention for blocks (steps, cards-checklist).
 * Same authoring convention as calculator-loan-emi: a row whose first cell is "Tab"
 * starts a tab; the rows after it belong to that tab until the next Tab row.
 */

let tabsetCount = 0;

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

/**
 * Returns the tab label when the row is a "Tab | label" row, otherwise null.
 * @param {Element} row
 * @returns {string|null}
 */
export function getTabLabel(row) {
  const cells = [...row.children];
  if (cells.length < 2 || !/^tabs?$/i.test(text(cells[0]))) return null;
  return text(cells[1]);
}

/**
 * Splits block rows into groups. Rows before the first Tab row are returned in `shared`.
 * A Tab row with an empty label is dropped together with its rows.
 * @param {Element[]} rows
 * @returns {{ shared: Element[], tabs: { label: string, rows: Element[] }[] }}
 */
export function groupRowsByTab(rows) {
  const shared = [];
  const tabs = [];
  let current = null;
  let skipping = false;
  rows.forEach((row) => {
    const label = getTabLabel(row);
    if (label !== null) {
      skipping = !label;
      current = skipping ? null : { label, rows: [] };
      if (current) tabs.push(current);
      return;
    }
    if (skipping) return;
    (current ? current.rows : shared).push(row);
  });
  return { shared, tabs };
}

/**
 * Builds an accessible pill tab bar and wires it to the panels (one panel per label).
 * @param {string} prefix block name, used for ids and class names
 *   (`${prefix}-tabs`, `${prefix}-tab`)
 * @param {string[]} labels
 * @param {Element[]} panels
 * @returns {Element} the tablist element
 */
export function buildTabList(prefix, labels, panels) {
  tabsetCount += 1;
  const id = `${prefix}-tabset-${tabsetCount}`;
  const tablist = document.createElement('div');
  tablist.className = `${prefix}-tabs`;
  tablist.setAttribute('role', 'tablist');

  const buttons = labels.map((label, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `${prefix}-tab`;
    button.id = `${id}-tab-${i}`;
    button.textContent = label;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `${id}-panel-${i}`);
    panels[i].id = `${id}-panel-${i}`;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', button.id);
    tablist.append(button);
    return button;
  });

  const select = (index, focus) => {
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (focus) buttons[index].focus();
  };
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  tablist.addEventListener('keydown', (e) => {
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;
    const moves = {
      ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: buttons.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select((moves[e.key] + buttons.length) % buttons.length, true);
  });
  select(0);
  return tablist;
}
