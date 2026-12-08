/**
 * Cards (quick actions): one non-wrapping row of icon actions (round peach icon + label);
 * the primary action (bold link, or the first row when none is bold) is an orange pill.
 * Rows: one cell per action holding an icon image and a link (same rows as cards-links).
 * A row without a link renders as plain text.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-quick-actions-list';

  const rows = [...block.children].filter((row) => row.textContent.trim() || row.querySelector('img'));
  // bold links are decorated as a.button.primary by scripts.js before the block loads
  const isPrimary = (row) => !!row.querySelector('strong a[href], a.button.primary, a.button.accent');
  const anyPrimary = rows.some(isPrimary);

  rows.forEach((row, i) => {
    const li = document.createElement('li');
    li.className = 'cards-quick-actions-item';
    if (isPrimary(row) || (!anyPrimary && i === 0)) li.classList.add('cards-quick-actions-item-primary');

    const source = row.querySelector('a[href]');
    const action = document.createElement(source ? 'a' : 'span');
    action.className = 'cards-quick-actions-link';
    if (source) {
      action.href = source.href;
      if (source.title && source.title !== source.textContent.trim()) action.title = source.title;
      if (source.target) action.target = source.target;
    }

    const img = row.querySelector('img');
    if (img) {
      const icon = document.createElement('span');
      icon.className = 'cards-quick-actions-icon';
      img.alt = '';
      img.loading = 'lazy';
      icon.append(img);
      action.append(icon);
    }

    const label = document.createElement('span');
    label.className = 'cards-quick-actions-label';
    label.textContent = (source ? source.textContent : row.textContent).replace(/\s+/g, ' ').trim();
    action.append(label);

    li.append(action);
    ul.append(li);
  });

  block.replaceChildren(ul);
}
