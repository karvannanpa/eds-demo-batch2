/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-redirect (ICICI Bank).
 * Base: cards ("no images" convention: one text cell per card).
 * Target block: blocks/cards-redirect ("Cards Redirect", options "orange" and "dark").
 * Selector: .redirections .redirection
 * Rows (blocks/cards-redirect/README.md): one row per tile, one body cell: the title
 *   (.redirection__heading: its heading keeps its level, a paragraph becomes <p><strong>),
 *   optional subtitle (.redirection__text heading or paragraph; &nbsp;-only paragraphs dropped)
 *   and the tile link (the <a> wrapping .redirection): on the title when it is a heading,
 *   otherwise as the last paragraph.
 *   Contact tile (.redirection__dark--help, "Need Help? Contact Us"): the title, then for each
 *   contact item (.dark__head__small label + its link) a label paragraph and a link paragraph.
 *   CTA-styled links (.button-cta) are bold (<p><strong><a>), plain links stay plain. A link
 *   without href whose text is an e-mail address becomes a mailto: link.
 * Options: "Cards Redirect (orange)" when the tile has .redirection__orange, "Cards Redirect (dark)"
 *   for the contact tile (.redirection__dark--help).
 * Grouping: tiles of the same .redirections component with the same look share one block.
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

const HEADING = /^H[1-6]$/;

/** Title / subtitle nodes of a wrapper: headings keep their level, paragraphs stay paragraphs. */
function textNodes(document, wrapper, asTitle) {
  if (!wrapper) return [];
  const parts = [...wrapper.querySelectorAll('h1, h2, h3, h4, h5, h6, p')]
    .filter((el) => !el.parentElement.closest('h1, h2, h3, h4, h5, h6, p') && clean(el.textContent));
  if (!parts.length && clean(wrapper.textContent)) {
    const p = document.createElement('p');
    p.textContent = clean(wrapper.textContent);
    return [p];
  }
  return parts.map((el, i) => {
    if (HEADING.test(el.tagName)) {
      const h = document.createElement(el.tagName.toLowerCase());
      h.textContent = clean(el.textContent);
      return h;
    }
    const p = document.createElement('p');
    if (asTitle && i === 0) {
      const strong = document.createElement('strong');
      strong.textContent = clean(el.textContent);
      p.append(strong);
    } else {
      p.textContent = clean(el.textContent);
    }
    return p;
  });
}

/*
 * Tiles that are buttons opening a journey popup (no href on the source), keyed by the button's
 * data-journey-type: the popup is not migrated, so the tile links to the closest landing page
 * (absolute source URL: that page is not migrated either).
 */
const JOURNEY_LINKS = {
  'product-journey/deposit': 'https://www.icici.bank.in/personal-banking/deposits',
};

function journeyLink(button) {
  const type = (button && button.getAttribute('data-journey-type')) || '';
  const key = Object.keys(JOURNEY_LINKS).find((k) => type.endsWith(k));
  return key ? JOURNEY_LINKS[key] : '';
}

/** One block row (the tile body) and the node the tile occupies in the source. */
function tileRow(document, element) {
  const wrapLink = element.closest('a[href]');
  const wrapButton = wrapLink ? null : element.closest('button.redirection__btn');
  const journey = !element.querySelector('a[href]') ? journeyLink(wrapButton) : '';
  const link = wrapLink || element.querySelector('a[href]');
  const body = [
    ...textNodes(document, element.querySelector('.redirection__heading'), true),
    ...textNodes(document, element.querySelector('.redirection__text'), false),
  ];
  if (!body.length) return null;

  const href = link && link.getAttribute('href') !== '#' ? absoluteUrl(document, link.getAttribute('href')) : journey;
  if (href) {
    const a = document.createElement('a');
    a.href = href;
    if (HEADING.test(body[0].tagName)) {
      // A linked heading title is the tile link (no repeated link text)
      a.textContent = body[0].textContent;
      body[0].replaceChildren(a);
    } else {
      const p = document.createElement('p');
      a.textContent = clean(body[0].textContent);
      p.append(a);
      body.push(p);
    }
  }
  // The link that wraps the tile goes with it, so no empty link is left behind
  // (same for a journey button: a block must not end up inside a <button>)
  const wrapper = wrapLink || (journey ? wrapButton : null);
  const target = wrapper && wrapper.querySelectorAll('.redirection').length === 1 ? wrapper : element;
  return { body, target };
}

const has = (el, cls) => el.matches(cls) || !!el.querySelector(cls);
/** Look of a tile: 'dark' (contact tile), 'orange' or '' (default redirect tile). */
const lookOf = (el) => {
  if (has(el, '.redirection__dark--help')) return 'dark';
  return has(el, '.redirection__orange') ? 'orange' : '';
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Contact tile row: title, then label + link paragraphs per contact item. */
function contactRow(document, element) {
  const body = textNodes(document, element.querySelector('.redirection__heading'), true);
  if (!body.length) return null;
  element.querySelectorAll('.dark__head__small').forEach((labelEl) => {
    const label = clean(labelEl.textContent);
    // the item's link: the next link inside the label's wrapper (e.g. .contact__wrap, .visit__wrap)
    const item = labelEl.parentElement;
    const source = item && item.querySelector('a');
    if (label) {
      const p = document.createElement('p');
      p.textContent = label;
      body.push(p);
    }
    const text = clean(source && source.textContent);
    if (!text) return;
    const a = document.createElement('a');
    const href = source.getAttribute('href');
    if (href && href !== '#') a.href = absoluteUrl(document, href);
    else if (EMAIL.test(text)) a.href = `mailto:${text}`;
    a.textContent = text;
    const p = document.createElement('p');
    if (source.matches('.button-cta')) {
      const strong = document.createElement('strong');
      strong.append(a);
      p.append(strong);
    } else {
      p.append(a);
    }
    body.push(p);
  });
  return { body, target: element };
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  // Tiles of one .redirections component with the same look form one block (one row per tile),
  // so the block can lay them out side by side; the first tile's parser call takes them all.
  const group = element.closest('.redirections');
  const look = lookOf(element);
  const tiles = group
    ? [...group.querySelectorAll('.redirection')]
      .filter((t) => t.isConnected && !t.closest('table') && lookOf(t) === look)
    : [element];
  if (!tiles.includes(element)) tiles.unshift(element);

  const rows = tiles.map((t) => (look === 'dark' ? contactRow(document, t) : tileRow(document, t)))
    .filter(Boolean);
  if (!rows.length) return;

  const name = look ? `Cards Redirect (${look})` : 'Cards Redirect';
  const block = WebImporter.Blocks.createBlock(document, { name, cells: rows.map(({ body }) => [body]) });
  rows[0].target.replaceWith(block);
  rows.slice(1).forEach(({ target }) => target.remove());
}
