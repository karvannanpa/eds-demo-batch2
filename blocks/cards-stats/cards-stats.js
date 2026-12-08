/**
 * Cards (stats): a row of centred statistics, each a large value and a small label.
 * Rows: one per stat. Either one cell holding the value paragraph (bold allowed,
 * optional icon image such as a rating star) followed by the label paragraph,
 * or two cells: value | label.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  ul.className = 'cards-stats-list';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    let parts;
    if (cells.length >= 2 && cells[1].textContent.trim()) {
      parts = cells;
    } else {
      const cell = cells[0] || row;
      const paras = [...cell.children].filter((el) => el.textContent.trim() || el.querySelector('img'));
      // bare text in the cell (no paragraphs): value only
      parts = paras.length ? paras : [cell];
    }
    if (!parts.some((p) => p.textContent.trim())) return;

    const li = document.createElement('li');
    li.className = 'cards-stats-item';

    const value = document.createElement('p');
    value.className = 'cards-stats-value';
    const [first, ...rest] = parts;
    // unwrap <strong>: the value is styled by the block
    value.append(...first.childNodes);
    value.querySelectorAll('strong, b').forEach((s) => s.replaceWith(...s.childNodes));
    value.querySelectorAll('img').forEach((img) => {
      img.classList.add('cards-stats-icon');
      img.loading = 'lazy';
      img.setAttribute('aria-hidden', 'true');
      img.alt = '';
    });
    li.append(value);

    const labelText = rest.map((p) => p.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ');
    if (labelText) {
      const label = document.createElement('p');
      label.className = 'cards-stats-label';
      label.textContent = labelText;
      li.append(label);
    }
    ul.append(li);
  });

  block.replaceChildren(ul);
}
