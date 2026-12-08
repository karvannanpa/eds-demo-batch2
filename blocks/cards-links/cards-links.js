/**
 * Cards (links): single-line link pills with a trailing arrow, in a 3-column grid.
 * Rows: one cell per tile holding a link. A row without a link renders as plain text.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-links-list';

  [...block.children].forEach((row) => {
    const text = row.textContent.trim();
    if (!text) return;

    const li = document.createElement('li');
    li.className = 'cards-links-item';

    const source = row.querySelector('a[href]');
    const tile = document.createElement(source ? 'a' : 'span');
    tile.className = 'cards-links-link';
    if (source) {
      tile.href = source.href;
      if (source.title) tile.title = source.title;
      if (source.target) tile.target = source.target;
    }

    const label = document.createElement('span');
    label.className = 'cards-links-label';
    label.textContent = source ? source.textContent.trim() || text : text;

    const arrow = document.createElement('span');
    arrow.className = 'cards-links-arrow';
    arrow.setAttribute('aria-hidden', 'true');

    tile.append(label, arrow);
    li.append(tile);
    ul.append(li);
  });

  block.replaceChildren(ul);
}
