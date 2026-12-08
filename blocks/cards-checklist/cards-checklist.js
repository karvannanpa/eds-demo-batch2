import { groupRowsByTab, buildTabList } from '../../scripts/block-tabs.js';

/**
 * Builds the checklist from item rows (one cell per item, optional icon image).
 * @param {Element[]} rows
 * @returns {Element} ul.cards-checklist-list
 */
function buildList(rows) {
  const ul = document.createElement('ul');
  ul.className = 'cards-checklist-list';

  rows.forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-checklist-item';

    const icon = document.createElement('span');
    icon.className = 'cards-checklist-icon';
    icon.setAttribute('aria-hidden', 'true');

    // Authored icon image (bare <img> inside <p> or <picture>) replaces the CSS check
    const iconImg = row.querySelector('picture') || row.querySelector('img');
    if (iconImg) {
      const parent = iconImg.parentElement;
      icon.append(iconImg);
      icon.classList.add('cards-checklist-icon-custom');
      if (parent && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) {
        parent.remove();
      }
    }

    const body = document.createElement('div');
    body.className = 'cards-checklist-body';
    [...row.children].forEach((cell) => body.append(...cell.childNodes));
    if (!body.textContent.trim()) return;

    li.append(icon, body);
    ul.append(li);
  });
  return ul;
}

/**
 * Cards (checklist): compact text-only items with a check icon, in a 2-column list.
 * Rows: one cell per item (text, optional icon image). Extra cells are merged in.
 * Optional "Tab | label" rows split the items into tabbed groups (pill tab bar);
 * rows before the first Tab row stay above the tabs.
 * @param {Element} block
 */
export default function decorate(block) {
  const { shared, tabs } = groupRowsByTab([...block.children]);
  if (!tabs.length) {
    block.replaceChildren(buildList(shared));
    return;
  }

  block.classList.add('tabs');
  const children = [];
  if (shared.length) children.push(buildList(shared));
  const panels = tabs.map((tab) => {
    const panel = document.createElement('div');
    panel.className = 'cards-checklist-panel';
    panel.append(buildList(tab.rows));
    return panel;
  });
  children.push(buildTabList('cards-checklist', tabs.map((t) => t.label), panels), ...panels);
  block.replaceChildren(...children);
}
