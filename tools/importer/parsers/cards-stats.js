/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-stats (ICICI Bank trust markers on the home page).
 * Base: cards. Target block: blocks/cards-stats ("Cards Stats").
 * Selector (page-templates.json): .trust-marker .trust-and-key__statistics
 * Rows ("Cards (no images)" convention, blocks/cards-stats/README.md): one row per stat, one cell
 * holding the value paragraph (bold, optional icon image such as the rating star) followed by the
 * label paragraph. Stat values are not headings. The section heading, description and data
 * disclaimer (.trust-and-key__heading / __description / __disclaimer) are outside the selector
 * and stay default content.
 */

function absoluteUrl(document, value) {
  if (!value) return '';
  try {
    return new URL(value, document.baseURI).href;
  } catch (e) {
    return value;
  }
}

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const cells = [];
  // Each stat is a direct child holding .number and .text
  const items = [...element.children].filter((el) => el.querySelector('.number, .text'));
  items.forEach((item) => {
    const numberEl = item.querySelector('.number');
    const labelEl = item.querySelector('.text');
    const value = clean(numberEl && numberEl.textContent);
    const label = clean(labelEl && labelEl.textContent);
    if (!value && !label) return;

    const cell = [];
    const valueP = document.createElement('p');
    if (value) {
      const strong = document.createElement('strong');
      strong.textContent = value;
      valueP.append(strong);
    }
    const icon = numberEl && numberEl.querySelector('img');
    if (icon && icon.getAttribute('src')) {
      const img = document.createElement('img');
      img.src = absoluteUrl(document, icon.getAttribute('src'));
      img.alt = clean(icon.getAttribute('alt'));
      valueP.append(img);
    }
    cell.push(valueP);
    if (label) {
      const labelP = document.createElement('p');
      labelP.textContent = label;
      cell.push(labelP);
    }
    cells.push([cell]);
  });

  if (!cells.length) return;
  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Stats', cells });
  element.replaceWith(block);
}
