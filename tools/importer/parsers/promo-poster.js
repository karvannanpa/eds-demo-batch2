/* eslint-disable */
/* global WebImporter */

/**
 * Parser for promo-poster (ICICI Bank).
 * Base: promo. Target block: blocks/promo-poster ("Promo Poster").
 * Selectors: .poster .poster__wrap, .poster-component-country-variation .poster__country
 * Rows (blocks/promo-poster/README.md):
 *   row 1: heading cell (<h2>, <br> kept);
 *   row 2 (optional): text paragraph(s) (.poster-text);
 *   row 3 (optional): QR code image (unlinked, .poster__icons img outside links) | store badge
 *     links (each an <a> wrapping its badge image; the sr-only "Apple logo" text is dropped).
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
  out.alt = clean(img.getAttribute('alt'));
  return out;
}

/** Inline copy (text, links, bold, italics, <br>). */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('.sr-only, script, style, button')) return;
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

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const cells = [];

  // The heading may be split over sibling headings (business-banking:
  // <h2>Seamless Mobile</h2><h2>Banking</h2>): join them into one <h2> with <br>,
  // as a single heading with a <br> (home page) is imported.
  const headingParts = [...element.querySelectorAll('.poster-heading h1, .poster-heading h2, .poster-heading h3')]
    .filter((h) => clean(h.textContent));
  if (!headingParts.length) {
    const fallback = element.querySelector('.poster-heading, h1, h2, h3');
    if (fallback && clean(fallback.textContent)) headingParts.push(fallback);
  }
  if (headingParts.length) {
    const h2 = document.createElement('h2');
    headingParts.forEach((part, i) => {
      if (i) h2.append(document.createElement('br'));
      h2.append(...copyInline(document, part, document.createElement('span')).childNodes);
    });
    cells.push([h2]);
  }

  const texts = [...element.querySelectorAll('.poster-text p')];
  const textParas = (texts.length ? texts : [...element.querySelectorAll('.poster-text')])
    .map((p) => copyInline(document, p, document.createElement('p')))
    .filter((p) => clean(p.textContent));
  if (textParas.length) cells.push([textParas]);

  // QR code: images not inside a link; badges: links wrapping an image
  const qr = [...element.querySelectorAll('.poster__icons img, :scope > img')]
    .filter((img) => !img.closest('a') && img.getAttribute('src'));
  const badges = [...element.querySelectorAll('.poster__icons a[href]')]
    .filter((a) => a.querySelector('img'))
    .map((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.append(copyImage(document, link.querySelector('img')));
      p.append(a);
      return p;
    });
  if (qr.length || badges.length) {
    cells.push([qr.length ? copyImage(document, qr[0]) : '', badges.length ? badges : '']);
  }

  // Country variation (.poster__country, nri-banking): decorative globe (.poster__image) | one link
  // per country (.poster-list), each wrapping its flag; the flag alt carries the country name
  // because the block shows the image only. The empty "more" item has no link and is skipped.
  const countries = [...element.querySelectorAll('.poster-list a[href]')]
    .filter((a) => a.querySelector('img'))
    .map((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      const flag = copyImage(document, link.querySelector('img'));
      flag.alt = clean(link.textContent) || flag.alt;
      a.append(flag);
      p.append(a);
      return p;
    });
  const globe = element.querySelector('.poster__image img');
  if (countries.length || (globe && globe.getAttribute('src'))) {
    cells.push([globe && globe.getAttribute('src') ? copyImage(document, globe) : '', countries.length ? countries : '']);
  }

  if (!cells.length) return;
  const block = WebImporter.Blocks.createBlock(document, { name: 'Promo Poster', cells });
  element.replaceWith(block);
}
