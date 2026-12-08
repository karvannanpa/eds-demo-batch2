/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-split (ICICI Bank).
 * Base: hero. Target block: blocks/hero-split ("Hero Split").
 * Selectors: ".hero-banner .hero-widget", ".hero-banner" (either may be passed in), ".nri-banner"
 *   (NRI landing banner: .banner__text-wrap / .banner__img-wrap, description in .description).
 * The hero image is looked up by priority (.banner__img-wrap first), not in document order: the
 * hero's "save" icon button carries images of its own that come first (heart-line.png).
 * Rows: [image], [content: optional breadcrumb link, H1, description,
 *        feature line "A | B | C", CTAs (<strong><a> primary, <em><a> secondary)].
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
  return (text || '').replace(/\s+/g, ' ').trim();
}

/** Resolves the hero widget root for either matched selector; null if nothing to parse. */
function resolveRoot(element) {
  // Already-parsed content (a block table) or a detached node: nothing to do
  if (!element.isConnected && !element.parentNode) return null;
  if (element.closest('table')) return null;
  // UI toggles inside a widget also carry the .hero-widget class
  if (element.matches('button, a')) return null;
  if (element.querySelector('.banner, h1, h2')) {
    const inner = element.querySelector('.hero-widget');
    if (inner && inner.querySelector('.banner, h1, h2')) return inner;
    return element;
  }
  return null;
}

export default function parse(element, { document }) {
  const root = resolveRoot(element);
  if (!root) return;
  // When given .hero-banner whose widget was parsed earlier, the widget is now a table
  if (root.querySelector('table')) return;

  // Image row
  const imageCell = [];
  const srcImg = ['.banner__img-wrap img', '.hero-vector img', 'picture img', 'img']
    .map((sel) => [...root.querySelectorAll(sel)].find((img) => !img.closest('button, .save-item')))
    .find(Boolean);
  if (srcImg && srcImg.getAttribute('src')) {
    const img = document.createElement('img');
    img.src = absoluteUrl(document, srcImg.getAttribute('src'));
    img.alt = clean(srcImg.getAttribute('alt'));
    imageCell.push(img);
  }

  // Content row
  const content = [];

  // Breadcrumb: the last ancestor link (the parent page), not the current page's own entry
  const pathOf = (href) => {
    try {
      return new URL(href, document.baseURI).pathname.replace(/\/$/, '').replace(/\.html?$/, '');
    } catch (e) {
      return href;
    }
  };
  const self = pathOf(document.baseURI);
  const crumbs = [...root.querySelectorAll('.breadcrumb__list a[href], .breadcrumb a[href]')]
    .filter((a, i, arr) => arr.indexOf(a) === i && clean(a.textContent));
  // Drop the current page's own entry (campus-power has only that one: no breadcrumb row)
  const ancestors = crumbs.filter((a) => pathOf(a.getAttribute('href')) !== self);
  const crumb = ancestors.length ? ancestors[ancestors.length - 1] : null;
  if (crumb && clean(crumb.textContent)) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = absoluteUrl(document, crumb.getAttribute('href'));
    a.textContent = clean(crumb.textContent);
    p.append(a);
    content.push(p);
  }

  const heading = root.querySelector('h1') || root.querySelector('h2');
  if (heading) {
    const h1 = document.createElement('h1');
    // keep the authored line break, e.g. "Finance Your<br> Education, Smarter"
    heading.childNodes.forEach((n) => {
      if (n.nodeName === 'BR') h1.append(document.createElement('br'));
      else h1.append(document.createTextNode(n.textContent.replace(/\s+/g, ' ')));
    });
    h1.innerHTML = h1.innerHTML.trim();
    content.push(h1);
  }

  // .hero-widget heroes keep their text in .description-text; the NRI banner only has .description
  const descParas = root.querySelector('.description-text')
    ? root.querySelectorAll('.description-text p, .description-text')
    : root.querySelectorAll('.description p, .description');
  const seen = new Set();
  [...descParas].forEach((d) => {
    if (d.matches('.description-text, .description') && d.querySelector('p')) return;
    const text = clean(d.textContent);
    if (!text || seen.has(text)) return;
    seen.add(text);
    const p = document.createElement('p');
    p.textContent = text;
    content.push(p);
  });

  const features = [...root.querySelectorAll('.summary-section .pipe-icon')]
    .map((s) => clean(s.textContent))
    .filter(Boolean);
  if (features.length) {
    const p = document.createElement('p');
    p.textContent = features.join(' | ');
    content.push(p);
  }

  const ctaLinks = [...root.querySelectorAll('.hero-banner-cta-buttons a[href], .hero-widget__button a[href]')]
    .filter((a, i, arr) => arr.indexOf(a) === i && clean(a.textContent));
  ctaLinks.forEach((link, i) => {
    const isSecondary = link.classList.contains('button-btn-secondary')
      || (!link.classList.contains('button-btn-primary') && i > 0);
    const p = document.createElement('p');
    const wrap = document.createElement(isSecondary ? 'em' : 'strong');
    const a = document.createElement('a');
    a.href = absoluteUrl(document, link.getAttribute('href'));
    a.textContent = clean(link.textContent);
    wrap.append(a);
    p.append(wrap);
    content.push(p);
  });

  if (!imageCell.length && !content.length) return;

  const cells = [];
  cells.push([imageCell.length ? imageCell : '']);
  cells.push([content.length ? content : '']);

  const block = WebImporter.Blocks.createBlock(document, { name: 'Hero Split', cells });
  // Replace the outermost matched element so no empty hero wrapper is left behind
  element.replaceWith(block);
}
