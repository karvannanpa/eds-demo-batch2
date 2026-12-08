/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-feature (ICICI Bank). Kept separate from the WKND
 * parsers/cards-feature.js; both output the project block "Cards (cards-feature)"
 * (blocks/cards).
 * Selectors:
 *   .product-list .product-list-wrapper       (grey link cards)
 *   .product-benefits-v1 .max-benefits__lists (benefit / country cards)
 *   .discover-product .loan-suggestion-widget (tab panel cards; the inner widget
 *     only, so the tab section breaks and labels from icici-sections.js survive)
 *   .blog-video-article-filter .article-cards (nriedge article grid: image |
 *     <h3><a>title</a></h3> + meta line "6 mins Read | 2 Years Ago"; only the
 *     server-rendered items exist, the rest load from an API)
 *   .financial-products-grid .financial-products__cards (icon cards; the section
 *     heading ".financial-products__heading h3 > p" becomes an <h2> before the block)
 *   .third-party-offers .card__list (offer cards; JS-only "#" links such as
 *     "Activate" are dropped, the .view__all link stays default content)
 *   .things-you-will-need .NRI_tab_content (nri-banking profile tab panels; the tab
 *     sections and <h3> labels come from icici-sections.js; see nriTabRows())
 * Rows: one row per card (Cards "no images" convention: one text cell with
 * <h3> title, wrapped in the card link when the whole card is a link,
 * description paragraph(s), optional CTA link). If any card has an image, every
 * row gets a leading image cell (Cards convention: image | text).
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

const HEADING = 'h1, h2, h3, h4, h5, h6';

/** Copies inline content (text, links with absolute hrefs, bold, italic, line breaks). */
function copyInlineNodes(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1) return;
    let el = null;
    if (n.matches('a[href]')) {
      el = document.createElement('a');
      el.href = absoluteUrl(document, n.getAttribute('href'));
    } else if (n.matches('strong, b')) {
      el = document.createElement('strong');
    } else if (n.matches('em, i')) {
      el = document.createElement('em');
    } else if (n.matches('br')) {
      target.append(document.createElement('br'));
      return;
    }
    if (el) {
      copyInlineNodes(document, n, el);
      if (clean(el.textContent)) target.append(el);
    } else {
      copyInlineNodes(document, n, target); // unwrap span, u, ...
    }
  });
}

function copyInline(document, source) {
  const p = document.createElement('p');
  copyInlineNodes(document, source, p);
  // trim leading/trailing whitespace text
  while (p.firstChild && p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim()) p.firstChild.remove();
  while (p.lastChild && p.lastChild.nodeType === 3 && !p.lastChild.textContent.trim()) p.lastChild.remove();
  if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.textContent = p.firstChild.textContent.replace(/^\s+/, '');
  if (p.lastChild && p.lastChild.nodeType === 3) p.lastChild.textContent = p.lastChild.textContent.replace(/\s+$/, '');
  return p;
}

/** Card containers: innermost <li> holding a heading; fallback to heading parents. */
function findCards(element) {
  const lis = [...element.querySelectorAll('li')].filter((li) => li.querySelector(HEADING));
  const leaf = lis.filter((li) => !lis.some((o) => o !== li && li.contains(o)));
  if (leaf.length) return leaf;
  return [...element.querySelectorAll(HEADING)].map((h) => h.parentElement.closest('div, li') || h.parentElement);
}

/** nriedge article tiles (.recommended-blogs-videos__item): image | linked title + meta line. */
function articleRows(document, element) {
  const rows = [];
  [...element.querySelectorAll('.recommended-blogs-videos__item')]
    .filter((item) => !item.closest('template'))
    .forEach((item) => {
      const titleEl = item.querySelector('.detail-title');
      const title = clean(titleEl && titleEl.textContent);
      if (!title) return;
      const link = (titleEl.closest('a[href]') || titleEl.querySelector('a[href]')
        || item.querySelector('a[href]:not([href="#"])'));
      const body = [];
      const h3 = document.createElement('h3');
      if (link && link.getAttribute('href') !== '#') {
        const a = document.createElement('a');
        a.href = absoluteUrl(document, link.getAttribute('href'));
        a.textContent = title;
        h3.append(a);
      } else {
        h3.textContent = title;
      }
      body.push(h3);
      const meta = clean((item.querySelector('.info .time') || {}).textContent);
      // "mins read |" without values is an empty template line
      if (meta && !/^\d*\s*mins?\s*read\s*\|?\s*$/i.test(meta)) {
        const p = document.createElement('p');
        p.textContent = meta;
        body.push(p);
      }
      let image = null;
      const srcImg = item.querySelector('.recommended-blogs-videos__image img, img');
      if (srcImg && srcImg.getAttribute('src')) {
        image = document.createElement('img');
        image.src = absoluteUrl(document, srcImg.getAttribute('src'));
        const alt = clean(srcImg.getAttribute('alt'));
        image.alt = alt === 'undefined' ? '' : alt;
      }
      rows.push({ image, body });
    });
  return rows;
}

/**
 * Financial products grid: its section heading is a <p> inside an <h3>; make it an <h2>. When the
 * heading strip holds several headings (landing pages: "WHAT DO YOU NEED TODAY?" eyebrow, then the
 * title), the ones before the last are the eyebrow and become paragraphs.
 */
function promoteGridHeading(document, element) {
  const grid = element.closest('.financial-products');
  if (!grid) return;
  const headings = [...grid.querySelectorAll('.financial-products__heading h1, .financial-products__heading h2, .financial-products__heading h3')];
  headings.filter((h) => !clean(h.textContent)).forEach((h) => h.remove());
  const filled = headings.filter((h) => clean(h.textContent));
  filled.forEach((h, i) => {
    const el = document.createElement(i < filled.length - 1 ? 'p' : 'h2');
    el.textContent = clean(h.textContent);
    h.replaceWith(el);
  });
}

/**
 * NRI profile tab panel (.things-you-will-need .NRI_tab_content): one row per tile, in document
 * order: video card (.left-container-cards.video-card: photo | title + "Watch now"), redirection
 * cards (.redirection-card: title + description + "Details") and blog card (.blog-card: "Blog" tag
 * pill + title + "Read Now"). The play icon and the blog star icon are decorative.
 */
function nriTabRows(document, element) {
  return [...element.querySelectorAll('.left-container-cards, .redirection-card')].map((card) => {
    const body = [];
    const tag = clean((card.querySelector('.blog-card-banner p, .blog-card-banner') || {}).textContent);
    if (tag) body.push(Object.assign(document.createElement('p'), { textContent: tag }));
    const titleEl = card.querySelector(HEADING);
    const title = clean(titleEl && titleEl.textContent);
    if (title) body.push(Object.assign(document.createElement('h3'), { textContent: title }));
    card.querySelectorAll('.card-description p, .card-description').forEach((p) => {
      if (p.matches('.card-description') && p.querySelector('p')) return;
      if (clean(p.textContent)) body.push(copyInline(document, p));
    });
    const cta = [...card.querySelectorAll('.card-link-text a[href], .video-card-text a[href]')]
      .find((a) => clean(a.textContent) && a.getAttribute('href') !== '#');
    if (cta) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, cta.getAttribute('href'));
      a.textContent = clean(cta.textContent);
      p.append(a);
      body.push(p);
    }
    let image = null;
    const srcImg = card.querySelector('.video-card-image img:not(.play-btn), img.bg-img');
    if (srcImg && srcImg.getAttribute('src')) {
      image = document.createElement('img');
      image.src = absoluteUrl(document, srcImg.getAttribute('src'));
      image.alt = clean(srcImg.getAttribute('alt'));
    }
    return { image, body };
  }).filter((r) => r.body.length || r.image);
}

export default function parse(element, { document }) {
  if (element.closest('table')) return;

  if (element.querySelector('.recommended-blogs-videos__item')) {
    const rows = articleRows(document, element);
    if (!rows.length) return;
    const withImages = rows.some((r) => r.image);
    const cells = rows.map(({ image, body }) => (withImages ? [image || '', body] : [body]));
    const block = WebImporter.Blocks.createBlock(document, { name: 'Cards (cards-feature)', cells });
    element.replaceWith(block);
    return;
  }

  if (element.matches('.NRI_tab_content') || element.querySelector('.redirection-card, .left-container-cards')) {
    const rows = nriTabRows(document, element);
    if (!rows.length) return;
    const withImages = rows.some((r) => r.image);
    const cells = rows.map(({ image, body }) => (withImages ? [image || '', body.length ? body : ''] : [body]));
    const block = WebImporter.Blocks.createBlock(document, { name: 'Cards (cards-feature)', cells });
    element.replaceWith(block);
    return;
  }

  promoteGridHeading(document, element);

  // Financial products grid: each .card holds its body (icon, title, text) and its CTA strip
  const gridCards = element.matches('.financial-products__cards') ? [...element.querySelectorAll(':scope > .card')] : [];
  const cards = gridCards.length ? gridCards : findCards(element);
  const rows = [];

  cards.forEach((card) => {
    const titleEl = card.querySelector(HEADING);
    const title = clean(titleEl && titleEl.textContent);

    // A link that wraps the title is the card link
    const overlay = titleEl ? titleEl.closest('a[href]') : null;

    // Description paragraphs keep their inline links ("... using the <a>mVisa</a> feature");
    // a paragraph that is nothing but link text is a CTA, handled below.
    const inlineLinks = new Set();
    const paras = [];
    card.querySelectorAll('p').forEach((p) => {
      if (titleEl && titleEl.contains(p)) return;
      const text = clean(p.textContent);
      if (!text) return;
      const wrapLink = p.parentElement && p.parentElement.closest('a[href]');
      if (wrapLink && wrapLink !== overlay) return;
      const links = [...p.querySelectorAll('a[href]')];
      if (links.length && clean(links.map((a) => a.textContent).join(' ')) === text) return;
      links.forEach((a) => inlineLinks.add(a));
      paras.push(copyInline(document, p));
    });

    // Remaining links are CTAs
    const ctas = [...card.querySelectorAll('a[href]')]
      .filter((a) => a !== overlay && !a.contains(titleEl) && !inlineLinks.has(a) && clean(a.textContent)
        && a.getAttribute('href') !== '#');

    const body = [];
    if (title) {
      const h3 = document.createElement('h3');
      if (overlay) {
        const a = document.createElement('a');
        a.href = absoluteUrl(document, overlay.getAttribute('href'));
        a.textContent = title;
        h3.append(a);
      } else {
        h3.textContent = title;
      }
      body.push(h3);
    }

    body.push(...paras);

    ctas.forEach((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = clean(link.textContent);
      p.append(a);
      body.push(p);
    });

    let image = null;
    const srcImg = card.querySelector('img');
    if (srcImg && srcImg.getAttribute('src')) {
      image = document.createElement('img');
      image.src = absoluteUrl(document, srcImg.getAttribute('src'));
      image.alt = clean(srcImg.getAttribute('alt'));
    }

    if (body.length || image) rows.push({ image, body });
  });

  if (!rows.length) return;

  const withImages = rows.some((r) => r.image);
  const cells = rows.map(({ image, body }) => (withImages
    ? [image || '', body.length ? body : '']
    : [body]));

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards (cards-feature)', cells });
  element.replaceWith(block);
}
