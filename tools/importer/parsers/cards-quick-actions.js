/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-quick-actions (ICICI Bank "get support" strip on landing pages).
 * Base: cards. Target block: blocks/cards-quick-actions ("Cards Quick Actions").
 * Selectors (page-templates.json): .getsupport .get__support, .get-support-widget .get__support
 * Rows (blocks/cards-quick-actions/README.md, the project contract): one row per action, one cell
 * holding the icon image and the link (same rows as cards-links). The primary action
 * (.get__support-complaint, the orange pill: "Service request", "Raise a query") is a bold link;
 * the other actions are plain links. The hover copy of each icon (img.button-btn-hover) is dropped.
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

function actionCell(document, link, primary) {
  const label = clean((link.querySelector('p, .get__support-text') || link).textContent);
  if (!label) return null;
  const cell = [];
  const icon = [...link.querySelectorAll('img')].find((img) => !img.matches('.button-btn-hover') && img.getAttribute('src'));
  if (icon) {
    const img = document.createElement('img');
    img.src = absoluteUrl(document, icon.getAttribute('src'));
    img.alt = clean(icon.getAttribute('alt'));
    const p = document.createElement('p');
    p.append(img);
    cell.push(p);
  }
  const p = document.createElement('p');
  const a = document.createElement('a');
  a.href = absoluteUrl(document, link.getAttribute('href'));
  a.textContent = label;
  if (primary) {
    const strong = document.createElement('strong');
    strong.append(a);
    p.append(strong);
  } else {
    p.append(a);
  }
  cell.push(p);
  return cell;
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const cells = [];
  const primary = element.querySelector('.get__support-complaint a[href]');
  if (primary) {
    const cell = actionCell(document, primary, true);
    if (cell) cells.push([cell]);
  }
  [...element.querySelectorAll('a[href]')]
    .filter((a) => a !== primary && !a.closest('.get__support-complaint') && a.getAttribute('href') !== '#')
    .forEach((link) => {
      const cell = actionCell(document, link, false);
      if (cell) cells.push([cell]);
    });

  if (!cells.length) return;
  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Quick Actions', cells });
  element.replaceWith(block);
}
