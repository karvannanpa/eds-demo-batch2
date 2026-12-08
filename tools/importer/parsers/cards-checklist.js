/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-checklist (ICICI Bank).
 * Base: cards. Target block: blocks/cards-checklist ("Cards Checklist").
 * Selectors:
 *   .product-summary .product-redirection-list           (campus-power "Best for" checklist)
 *   .best-for-v1 .product-redirection-list               (pockets "Best for" checklist)
 *   .product-eligibility .tabs-small                     (eligibility / documents tab widget)
 *   .product-eligibility .product-eligibility__description-list (eligibility list without tabs)
 *   .why-get-it-from-us .whygetitfromus__content:has(.orange-tick) (orange-tick titled items:
 *     customer-care contacts; personal-banking "Things to know" / "Interest rate, fees & charges")
 * Rows: one row per item, one cell with the item text (optional icon image, inline links kept).
 *   Titled items (.whygetitfromus__item): <h3> title, body paragraphs, CTA link paragraph.
 * Tab widgets (blocks/cards-checklist/README.md): "Tab | <label>" rows start a tab; the item
 *   rows after it belong to that tab. Buttons pair with panels through aria-controls (hidden
 *   panels included). A button without a label is dropped with its panel; one tab left is no tab
 *   set, so no Tab row. In free-text panels (.product-eligibility__description-text) list items
 *   are the check items and a short label paragraph before a list ("Age", "Income*") becomes a
 *   bold item; notes (paragraphs after the last list, or starting with "*") stay default content
 *   after the block. Panels built from subheadings and link lists (savings "Fees & Charges") are
 *   not check lists: they are emitted as default content (subheadings as <h3>).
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

const HEADINGS = 'h1, h2, h3, h4, h5, h6';

/** Copies inline content (text, links with absolute href, bold, italics, <br>). */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('script, style, button, .sr-only, img')) return;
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
      copyInline(document, n, target); // unwrap span, u, ...
    }
  });
  return target;
}

function trim(el) {
  el.innerHTML = el.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
  return el;
}

function inlinePara(document, source) {
  return trim(copyInline(document, source, document.createElement('p')));
}

/**
 * Titled check item (.whygetitfromus__item, e.g. customer-care contact list / fraud reporting):
 * <h3> title, body paragraphs (inline links kept), then the item CTA ("Know more", "Report") as
 * its own link paragraph.
 */
function titledItem(document, item) {
  const content = [];
  const heading = item.querySelector('.whygetitfromus__heading');
  const title = clean(heading && heading.textContent);
  if (title) {
    const h3 = document.createElement('h3');
    h3.textContent = title;
    content.push(h3);
  }
  const body = item.querySelector('.whygetitfromus__body');
  if (body) {
    const paras = [...body.querySelectorAll('p')].filter((p) => clean(p.textContent));
    (paras.length ? paras : [body]).forEach((p) => {
      const np = inlinePara(document, p);
      if (clean(np.textContent)) content.push(np);
    });
  }
  item.querySelectorAll('.whygetitfromus__item-link a[href]').forEach((link) => {
    const text = clean(link.textContent);
    if (!text) return;
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = absoluteUrl(document, link.getAttribute('href'));
    a.textContent = text;
    p.append(a);
    content.push(p);
  });
  return content.length ? [content] : null;
}

/** One check item from a list entry: optional icon + text paragraph (inline links kept). */
function listItem(document, item) {
  if (item.matches('.whygetitfromus__item')) return titledItem(document, item);
  const textEl = item.querySelector('.product-redirection-checkbox-text, p') || item;
  if (!clean(textEl.textContent)) return null;
  const content = [];
  const icon = item.querySelector('img');
  if (icon && icon.getAttribute('src')) {
    const img = document.createElement('img');
    img.src = absoluteUrl(document, icon.getAttribute('src'));
    img.alt = clean(icon.getAttribute('alt'));
    content.push(img);
  }
  const p = inlinePara(document, textEl);
  // An item wrapped in a link (no inline link inside): the whole text is the link
  const wrap = !p.querySelector('a') && (item.querySelector('a[href]') || item.closest('a[href]'));
  if (wrap && clean(wrap.textContent) === clean(textEl.textContent)) {
    const a = document.createElement('a');
    a.href = absoluteUrl(document, wrap.getAttribute('href'));
    a.textContent = clean(textEl.textContent);
    p.replaceChildren(a);
  }
  content.push(p);
  return [content];
}

/** Items of a plain list container (.product-redirection-list, .product-eligibility__description-list). */
function listRows(document, element) {
  let items = [...element.querySelectorAll(':scope > ul > li, :scope > ol > li')];
  if (!items.length) items = [...element.querySelectorAll('li')];
  if (!items.length) items = [...element.querySelectorAll('.product-redirection-checkbox')];
  return items.map((item) => listItem(document, item)).filter(Boolean);
}

/** Default-content copy of a free-text panel (headings demoted to <h3>, &nbsp; paragraphs dropped). */
function richCopy(document, root) {
  const out = [];
  [...root.children].forEach((child) => {
    if (!clean(child.textContent) && !child.querySelector('img')) return;
    if (child.matches(HEADINGS)) {
      const h = document.createElement('h3');
      h.textContent = clean(child.textContent);
      out.push(h);
    } else if (child.matches('ul, ol')) {
      const list = document.createElement(child.tagName.toLowerCase());
      [...child.children].filter((li) => li.tagName === 'LI').forEach((li) => {
        const item = trim(copyInline(document, li, document.createElement('li')));
        if (clean(item.textContent)) list.append(item);
      });
      if (list.children.length) out.push(list);
    } else if (child.matches('p')) {
      out.push(inlinePara(document, child));
    } else {
      out.push(...richCopy(document, child));
    }
  });
  return out;
}

/**
 * One tab panel: { rows, notes, content }. rows = check item rows; notes = default content kept
 * after the block; content = default content replacing a non-checklist panel.
 */
function panelParts(document, panel) {
  const list = [...panel.querySelectorAll('.product-eligibility__description-list')]
    .find((l) => l.querySelector('li'));
  if (list) return { rows: listRows(document, list), notes: [], content: [] };

  const text = panel.querySelector('.product-eligibility__description-text') || panel;
  if (text.querySelector(HEADINGS)) return { rows: [], notes: [], content: richCopy(document, text) };

  const children = [...text.children].filter((c) => clean(c.textContent));
  const lastList = children.map((c) => c.matches('ul, ol')).lastIndexOf(true);
  const rows = [];
  const notes = [];
  children.forEach((child, i) => {
    if (child.matches('ul, ol')) {
      [...child.children].filter((li) => li.tagName === 'LI').forEach((li) => {
        const p = inlinePara(document, li);
        if (clean(p.textContent)) rows.push([[p]]);
      });
      return;
    }
    const t = clean(child.textContent);
    if (i > lastList || /^\*/.test(t) || t.length > 80) {
      notes.push(...(child.matches('p') ? [inlinePara(document, child)] : richCopy(document, child)));
      return;
    }
    // Short label paragraph before a list ("Age", "Income*")
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = t;
    p.append(strong);
    rows.push([[p]]);
  });
  return { rows, notes, content: [] };
}

/** Tab widget: [{ label, panel }] paired by aria-controls ("-tab" / "-tabpanel" ids, then order). */
function tabsOf(widget) {
  const list = widget.querySelector('.tabs__list');
  const content = widget.querySelector('.tab__content');
  if (!list || !content) return null;
  const buttons = [...list.querySelectorAll('button, [role="tab"]')];
  const panels = [...content.children].filter((p) => p.tagName === 'DIV');
  const used = new Set();
  return buttons.map((button, i) => {
    const id = button.getAttribute('aria-controls');
    let panel = (id && panels.find((p) => p.id === id)) || null;
    if (!panel && button.id && button.id.endsWith('-tab')) {
      const panelId = button.id.replace(/-tab$/, '-tabpanel');
      panel = panels.find((p) => p.id === panelId) || null;
    }
    if (!panel) panel = panels[i] || null;
    if (!panel || used.has(panel)) return null;
    used.add(panel);
    return { label: clean(button.textContent), panel };
  }).filter(Boolean);
}

function parseTabs(document, element) {
  const tabs = tabsOf(element);
  if (!tabs) return false;
  const parts = tabs
    .filter(({ label }) => label) // an unlabeled tab is dropped with its panel
    .map(({ label, panel }) => ({ label, ...panelParts(document, panel) }));

  const checklists = parts.filter((p) => p.rows.length);
  const cells = [];
  checklists.forEach(({ label, rows }) => {
    if (checklists.length > 1) cells.push(['Tab', label]);
    cells.push(...rows);
  });
  const before = parts.flatMap((p) => p.content);
  const after = parts.flatMap((p) => p.notes);

  const nodes = [...before];
  if (cells.length) nodes.push(WebImporter.Blocks.createBlock(document, { name: 'Cards Checklist', cells }));
  nodes.push(...after);
  if (!nodes.length) return true;
  element.replaceWith(...nodes);
  return true;
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  if (element.matches('.tabs-small') || (element.querySelector('.tabs__list') && element.querySelector('.tab__content'))) {
    if (parseTabs(document, element)) return;
  }

  const cells = listRows(document, element);
  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Checklist', cells });
  element.replaceWith(block);
}
