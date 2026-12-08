/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-links (ICICI Bank).
 * Base: cards. Target block: blocks/cards-links ("Cards Links").
 * Selectors: .entry-points .grid, .column-container .entry-points .grid, .entry__point .grid
 *   (landing pages: "Open an Account"; nri-banking tiles hold an <h3> label instead of a <p>,
 *   which falls back to the link text). The widget heading and the "View all" CTA are outside the
 *   grid and stay default content.
 * Rows: one row per tile, one cell holding the link (label text only; the
 * decorative arrow icon is rendered by the block CSS). A tile without a link
 * becomes plain text.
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
  if (element.closest('table')) return;

  let items = [...element.querySelectorAll(':scope > .grid__item')];
  if (!items.length) items = [...element.querySelectorAll('.grid__item, li')];
  if (!items.length) items = [...element.querySelectorAll('a[href]')];

  const cells = [];
  items.forEach((item) => {
    const link = item.matches('a[href]') ? item : item.querySelector('a[href]');
    const labelEl = (link || item).querySelector('p, span:not([class*="arrow"])');
    const label = clean((labelEl || link || item).textContent);
    if (!label) return;

    const p = document.createElement('p');
    if (link) {
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      if (link.getAttribute('title')) a.title = link.getAttribute('title');
      a.textContent = label;
      p.append(a);
    } else {
      p.textContent = label;
    }
    cells.push([p]);
  });

  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Links', cells });
  element.replaceWith(block);
}
