/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product (ICICI Bank).
 * Base: cards. Target block: blocks/cards-product ("Cards Product").
 * Selectors:
 *   .card-suggestion-widget .card__list-items          (credit cards, savings programmes)
 *   .discover-product-deposits .dep-subproducts__wrapper (FD plans, net-banking services)
 *   .tab-card-list-widget .credit-card                  ("Cards Product (catalogue)")
 * Rows (default, Cards convention image | text): one row per card: [card art image or empty] |
 *   [body]. Body, in order, every item optional: badge <p>, <h3> title (linked when the source
 *   title is a link), label <p> ("Best for"), <h4> tagline, <ul> features, CTA paragraphs
 *   (<strong><a> = primary, <a> = secondary). Optional last row "View all | <text and link>"
 *   from the widget's .view__all strip.
 * Rows (catalogue option, blocks/cards-product/README.md): one row per UNIQUE card (the source
 *   repeats every card in each category panel; cards are keyed by href, in "All" panel order):
 *   [image] | [<h3><a>name</a></h3>, tagline <p>, CTA <p>] | [comma-separated category labels
 *   of the panels that list the card].
 * Items are always the stable <li> wrappers (.dep-subproducts__item, .card__list-item,
 * .credit-card__list-item) and every part is looked up inside its own item.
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

/** Text of an element with <br> turned into spaces ("Select<br>Banking" -> "Select Banking"). */
function textOf(el) {
  if (!el) return '';
  const copy = el.cloneNode(true);
  copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
  copy.querySelectorAll('.sr-only, button').forEach((b) => b.remove());
  return clean(copy.textContent);
}

// Hidden or duplicated copies inside a card (cleanup removes most of them already)
const SKIP = '.card-overlay__wrap, .show-only-mobile, .icon__wrap, .tc-container, .sr-only';

function find(root, selector) {
  return [...root.querySelectorAll(selector)].find((el) => !el.closest(SKIP)) || null;
}

function findAll(root, selector) {
  return [...root.querySelectorAll(selector)].filter((el) => !el.closest(SKIP));
}

function makeImage(document, src, alt) {
  if (!src) return '';
  const img = document.createElement('img');
  img.src = absoluteUrl(document, src);
  const a = clean(alt);
  img.alt = a === 'undefined' ? '' : a;
  return img;
}

function para(document, text) {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
}

function linkPara(document, href, text, primary) {
  const p = document.createElement('p');
  const a = document.createElement('a');
  a.href = absoluteUrl(document, href);
  a.textContent = text;
  if (primary) {
    const strong = document.createElement('strong');
    strong.append(a);
    p.append(strong);
  } else {
    p.append(a);
  }
  return p;
}

function heading(document, level, text, href) {
  const h = document.createElement(level);
  if (href) {
    const a = document.createElement('a');
    a.href = absoluteUrl(document, href);
    a.textContent = text;
    h.append(a);
  } else {
    h.textContent = text;
  }
  return h;
}

/** Paragraph keeping text, links and <br> ("More than a Card.<br>A Masterpiece"). */
function inlinePara(document, source) {
  const p = document.createElement('p');
  const walk = (node, target) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
        return;
      }
      if (n.nodeType !== 1 || n.matches(SKIP) || n.matches('button')) return;
      if (n.matches('br')) {
        target.append(document.createElement('br'));
      } else if (n.matches('a[href]')) {
        const text = textOf(n);
        if (!text) return;
        const a = document.createElement('a');
        a.href = absoluteUrl(document, n.getAttribute('href'));
        a.textContent = text;
        target.append(a);
      } else {
        walk(n, target);
      }
    });
  };
  walk(source, p);
  p.innerHTML = p.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
  return p;
}

function featureList(document, texts) {
  const items = texts.map(clean).filter(Boolean);
  if (!items.length) return null;
  const ul = document.createElement('ul');
  items.forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    ul.append(li);
  });
  return ul;
}

/** .card-suggestion-widget card (credit cards, savings programmes). */
function suggestionCard(document, li) {
  const body = [];
  const badge = textOf(find(li, '.card-badge'));
  if (badge) body.push(para(document, badge));

  const titleEl = find(li, '.card__heading h1, .card__heading h2, .card__heading h3, .card__heading h4')
    || find(li, '.card__heading');
  const title = textOf(titleEl);
  if (title) {
    const link = titleEl.closest('a[href]');
    body.push(heading(document, 'h3', title, link && link.getAttribute('href')));
  }

  const label = textOf(find(li, '.card__badge'));
  if (label) body.push(para(document, label));

  const tagline = textOf(find(li, '.offer__head'));
  if (tagline) body.push(heading(document, 'h4', tagline));

  const offer = find(li, '.offer__text p') || find(li, '.offer__text');
  if (offer) {
    const list = featureList(document, textOf(offer).split('|'));
    if (list) body.push(list);
  }

  findAll(li, '.cta__btn a[href]')
    .filter((a) => textOf(a) && a.getAttribute('href') !== '#')
    .forEach((a, i) => body.push(linkPara(document, a.getAttribute('href'), textOf(a), i === 0)));

  const img = find(li, '.card__item img') || find(li, 'img');
  const image = img ? makeImage(document, img.getAttribute('src'), img.getAttribute('alt')) : '';
  return { image, body };
}

/** .dep-subproducts card (FD plans, net-banking services): no card art, title in a colour band. */
function depositCard(document, li) {
  const body = [];
  const titleEl = find(li, '.dep-subproducts__topheading h1, .dep-subproducts__topheading h2, .dep-subproducts__topheading h3')
    || find(li, '.dep-subproducts__topheading');
  const title = textOf(titleEl);
  if (title) {
    const link = titleEl.closest('a[href]');
    body.push(heading(document, 'h3', title, link && link.getAttribute('href')));
  }

  const label = textOf(find(li, '.tag-lable p') || find(li, '.tag-lable span'));
  if (label) body.push(para(document, label));

  const tagline = textOf(find(li, '.dep-subproducts__title'));
  if (tagline) body.push(heading(document, 'h4', tagline));

  const list = featureList(document, findAll(li, '.dep-subproducts__list li').map(textOf));
  if (list) body.push(list);

  findAll(li, '.dep-subproducts__link a[href]')
    .filter((a) => textOf(a) && a.getAttribute('href') !== '#')
    .forEach((a) => body.push(linkPara(document, a.getAttribute('href'), textOf(a), false)));

  const img = find(li, '.dep-subproducts__img img');
  const image = img ? makeImage(document, img.getAttribute('src'), img.getAttribute('alt')) : '';
  return { image, body };
}

/** "View all" row from the widget's .view__all strip, which is then removed from the page. */
function viewAllRow(document, element) {
  const widget = element.closest('.card-suggestion-widget, .discover-product-deposits');
  if (!widget) return null;
  // Hidden copy of the view-all strip next to the slider controls
  widget.querySelectorAll('.navigatesec').forEach((el) => el.remove());
  const strip = [...widget.querySelectorAll('.view__all')].find((v) => !element.contains(v));
  if (!strip) return null;
  const content = [];
  const parts = [...strip.querySelectorAll('.cta__btn')];
  (parts.length ? parts : [strip]).forEach((part) => {
    if (textOf(part)) content.push(inlinePara(document, part));
  });
  strip.remove();
  return content.length ? ['View all', content] : null;
}

/** Catalogue: unique cards (by href) with the labels of every category panel that lists them. */
function catalogueRows(document, element) {
  const content = element.querySelector('.tab__content');
  const panels = content ? [...content.children].filter((p) => p.tagName === 'DIV') : [];
  const buttons = [...element.querySelectorAll('.tabs__list button[aria-controls]')]
    .filter((b) => !b.matches('.clear-all') && b.getAttribute('aria-controls') !== (element.querySelector('.tabs__list') || {}).id);
  const labelOf = (panel, i) => {
    const button = buttons.find((b) => b.getAttribute('aria-controls') === panel.id) || buttons[i];
    return button ? textOf(button) : '';
  };

  const cards = new Map();
  (panels.length ? panels : [element]).forEach((panel, pi) => {
    const label = panels.length ? labelOf(panel, pi) : '';
    panel.querySelectorAll('.credit-card__list-item').forEach((item) => {
      const link = item.querySelector('a[href]');
      const href = link ? link.getAttribute('href') : '';
      const key = href || textOf(item);
      if (!key) return;
      if (!cards.has(key)) cards.set(key, { item, href, categories: [] });
      const card = cards.get(key);
      if (label && !/^all$/i.test(label) && !card.categories.includes(label)) card.categories.push(label);
    });
  });

  const rows = [];
  cards.forEach(({ item, href, categories }) => {
    const body = [];
    const name = textOf(item.querySelector('.credit-card__name p') || item.querySelector('.credit-card__name'));
    if (name) body.push(heading(document, 'h3', name, href));
    const taglineEl = item.querySelector('.credit-card__title p') || item.querySelector('.credit-card__title');
    if (taglineEl && textOf(taglineEl)) body.push(inlinePara(document, taglineEl));
    const cta = [...item.querySelectorAll('.action-container a[href]')].find((a) => textOf(a));
    if (cta) body.push(linkPara(document, cta.getAttribute('href'), textOf(cta), false));

    // Card art; the promo tile carries its art as data-img-desk (CSS background)
    let image = '';
    const img = item.querySelector('.credit-card__img img') || item.querySelector('img');
    if (img) {
      image = makeImage(document, img.getAttribute('src'), img.getAttribute('alt'));
    } else {
      const bg = item.querySelector('[data-img-desk]');
      if (bg) image = makeImage(document, bg.getAttribute('data-img-desk'), '');
    }
    // A promo tile without a name is still a link: keep it as a CTA named after its target page
    if (!body.length && href) {
      const slug = href.split(/[?#]/)[0].replace(/\/$/, '').split('/').pop() || 'offers';
      const text = slug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      body.push(linkPara(document, href, text, false));
    }
    if (!body.length && !image) return;
    rows.push([image, body.length ? body : '', categories.join(', ')]);
  });
  return rows;
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  if (element.matches('.credit-card') || element.querySelector('.credit-card__list-item')) {
    const cells = catalogueRows(document, element);
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Product (catalogue)', cells });
    element.replaceWith(block);
    return;
  }

  const deposits = element.matches('.dep-subproducts__wrapper') || !!element.querySelector('.dep-subproducts__item');
  let items = deposits
    ? [...element.querySelectorAll('.dep-subproducts__item')]
    : [...element.querySelectorAll('.card__list-item')];
  if (!items.length) items = [...element.querySelectorAll('.swiper-slide')];
  items = items.filter((li) => !li.matches('.swiper-slide-duplicate'));

  const cells = [];
  items.forEach((li) => {
    const { image, body } = deposits ? depositCard(document, li) : suggestionCard(document, li);
    if (!body.length && !image) return;
    cells.push([image || '', body.length ? body : '']);
  });
  if (!cells.length) return;

  const viewAll = viewAllRow(document, element);
  if (viewAll) cells.push(viewAll);

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Product', cells });
  element.replaceWith(block);
}
