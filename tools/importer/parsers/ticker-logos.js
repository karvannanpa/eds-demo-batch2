/* eslint-disable */
/* global WebImporter */

/**
 * Parser for ticker-logos (ICICI Bank).
 * Base: ticker. Target block: blocks/ticker-logos ("Ticker Logos").
 * Selector: .best-for-v1 .marquee-wrap
 * Rows (blocks/ticker-logos/README.md): one logo image per row (a logo may be wrapped in a link).
 * Only the first ul.marquee__items is read: the second (aria-hidden) is the loop copy, and the
 * block duplicates the track itself. In each item the desktop image (.mobile-hide, 112x98) is kept
 * and the .show-only-mobile duplicate dropped. The source logos have empty alt text: the brand name
 * is derived from the file name (Yatra.webp -> "Yatra").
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

// Brand names whose spelling cannot be derived from the file name alone
const BRANDS = {
  yatra: 'Yatra',
  uspa: 'U.S. Polo Assn.',
  'flying-machine': 'Flying Machine',
  myntra: 'Myntra',
  easemytrip: 'EaseMyTrip',
  arrow: 'Arrow',
};

function brandFromSrc(src) {
  const file = (src || '').split(/[?#]/)[0].split('/').pop() || '';
  const key = file.replace(/\.[a-z0-9]+$/i, '').toLowerCase();
  if (!key) return '';
  if (BRANDS[key]) return BRANDS[key];
  return key.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const tracks = [...element.querySelectorAll('ul.marquee__items')];
  const track = tracks.find((ul) => ul.getAttribute('aria-hidden') !== 'true') || tracks[0];
  if (!track) return;

  const cells = [];
  [...track.children].filter((li) => li.tagName === 'LI').forEach((li) => {
    const imgs = [...li.querySelectorAll('img')].filter((img) => img.getAttribute('src'));
    const src = imgs.find((img) => !img.matches('.show-only-mobile')) || imgs[0];
    if (!src) return;
    const img = document.createElement('img');
    img.src = absoluteUrl(document, src.getAttribute('src'));
    img.alt = clean(src.getAttribute('alt')) || brandFromSrc(src.getAttribute('src'));
    const link = li.querySelector('a[href]');
    if (link) {
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.append(img);
      cells.push([a]);
    } else {
      cells.push([img]);
    }
  });
  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Ticker Logos', cells });
  element.replaceWith(block);
}
