/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-photo (ICICI Bank landing pages: home, business-banking, nri-banking).
 * Base: hero. Target block: blocks/hero-photo ("Hero Photo").
 * Selectors (page-templates.json): .hero-banner-v5 .hero-banner-new, .hero-banner-v5 .hero-banner
 * Rows (Hero convention, 1 column, plus the optional rows of blocks/hero-photo/README.md):
 *   image row:   background photo (fallback <img> of the <picture>, alt kept);
 *   content row: <h1>, optional text paragraphs (.subheaderText), CTA paragraphs
 *                (<strong><a> = primary orange pill, <em><a> = secondary);
 *   quick links: one cell, one paragraph per chip: icon image + link (.bottom-section__journeys
 *                a.journey-tab).
 * Search row ("Search | <url> | <placeholder>"): only when the source exposes a real search URL
 * (a form action or a link to a search page). The source search box is a JS dialog trigger
 * (div.search-icon, no URL), so on the current pages search is left out.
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

function copyImage(document, img) {
  const out = document.createElement('img');
  out.src = absoluteUrl(document, img.getAttribute('src'));
  const alt = clean(img.getAttribute('alt'));
  out.alt = alt === 'undefined' ? '' : alt;
  return out;
}

/** Inline copy of a text paragraph (text, links, bold, italics, <br>). */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('.sr-only, script, style, button, svg')) return;
    if (n.matches('br')) {
      target.append(document.createElement('br'));
      return;
    }
    let el = null;
    if (n.matches('a[href]')) {
      el = document.createElement('a');
      el.href = absoluteUrl(document, n.getAttribute('href'));
    } else if (n.matches('strong, b')) {
      el = document.createElement('strong');
    } else if (n.matches('em, i')) {
      el = document.createElement('em');
    }
    if (el) {
      copyInline(document, n, el);
      if (clean(el.textContent)) target.append(el);
    } else {
      copyInline(document, n, target);
    }
  });
  target.innerHTML = target.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
  return target;
}

/** A real search URL: a form action or a link to a search page inside the search area; else ''. */
function searchUrl(document, element) {
  const area = element.querySelector('.bottom-section__search, .ff-search-wrapper, [role="search"]');
  if (!area) return '';
  const form = area.querySelector('form[action]');
  const action = form && form.getAttribute('action');
  if (action && !/^(#|javascript:)/i.test(action)) {
    const input = form.querySelector('input[name]');
    const url = new URL(absoluteUrl(document, action));
    if (input && !url.searchParams.has(input.getAttribute('name'))) url.searchParams.set(input.getAttribute('name'), '');
    return url.href;
  }
  const link = [...area.querySelectorAll('a[href]')]
    .find((a) => /search/i.test(a.getAttribute('href')) && !/^(#|javascript:)/i.test(a.getAttribute('href')));
  return link ? absoluteUrl(document, link.getAttribute('href')) : '';
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const cells = [];

  // Image row: the fallback <img> of the background <picture>
  const photo = [...element.querySelectorAll('picture img, img[data-device="fallback"]')]
    .find((img) => img.getAttribute('src') && !img.closest('.bottom-section, .hero-banner__content'));
  if (photo) cells.push([copyImage(document, photo)]);

  // Content row: H1, text, CTAs
  const content = [];
  const main = element.querySelector('.hero-banner__content') || element;
  const title = main.querySelector('h1') || main.querySelector('h2');
  if (title && clean(title.textContent)) {
    const h1 = document.createElement('h1');
    h1.textContent = clean(title.textContent);
    content.push(h1);
  }
  const texts = [...main.querySelectorAll('.subheaderText p')];
  (texts.length ? texts : [...main.querySelectorAll('.subheaderText')])
    .map((p) => copyInline(document, p, document.createElement('p')))
    .filter((p) => clean(p.textContent))
    .forEach((p) => content.push(p));
  [...main.querySelectorAll('.buttons a[href], a.hero-button[href]')]
    .filter((a, i, all) => all.indexOf(a) === i && clean(a.textContent) && a.getAttribute('href') !== '#')
    .forEach((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = clean(link.textContent);
      // orange pill = primary, anything else = secondary
      const wrap = document.createElement(/--orange|primary/.test(link.className) ? 'strong' : 'em');
      wrap.append(a);
      p.append(wrap);
      content.push(p);
    });
  if (content.length) cells.push([content]);

  // Quick-link chips: icon + link, one paragraph each
  const chips = [...element.querySelectorAll('.bottom-section__journeys a[href]')]
    .map((link) => {
      const label = clean((link.querySelector('p, span') || link).textContent);
      if (!label) return null;
      const p = document.createElement('p');
      const icon = link.querySelector('img');
      if (icon && icon.getAttribute('src')) p.append(copyImage(document, icon));
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = label;
      p.append(a);
      return p;
    })
    .filter(Boolean);
  if (chips.length) cells.push([chips]);

  // Search row: only with a real search URL (none on the current source pages)
  const url = searchUrl(document, element);
  if (url) {
    const placeholder = clean((element.querySelector('.bottom-section__search .input-content') || {}).textContent);
    cells.push(['Search', url, placeholder]);
    cells.forEach((row) => { while (row.length < 3) row.push(''); });
  }

  if (!cells.length) return;
  const block = WebImporter.Blocks.createBlock(document, { name: 'Hero Photo', cells });
  element.replaceWith(block);
}
