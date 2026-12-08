/* eslint-disable */
/* global WebImporter */

/**
 * Parser for steps (ICICI Bank).
 * Target block: blocks/steps ("Steps").
 * Selector: .steps-to-apply .steps-tp-apply
 * Rows (blocks/steps/README.md), all optional, in order:
 *   - "Tab | <label>" rows when the stepper sits in a small in-card tab widget (.tabs-small with
 *     a .tabs__list of two or more buttons that is still in the DOM when the parser runs).
 *     Buttons pair with their panels through aria-controls (hidden panels included); the
 *     rows after a Tab row are that panel's steps. The whole widget becomes one block.
 *     Top-level tab widgets are already split into section tabs by icici-sections.js (their
 *     strip is gone by now), so each panel's stepper becomes its own block without Tab rows.
 *   - one row per step: one cell with the step text (links, bold, italics and <br> kept);
 *   - an image row (.steps-tp-a__media-section img) and a CTA row (.steps-tp-apply__button link).
 * The stepper heading (.cmp__heading) stays default content right before the block.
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

/** Copies inline content: text, links (absolute href), bold, italics, line breaks. */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('script, style, button, .sr-only')) return;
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
}

function trimParagraph(p) {
  p.innerHTML = p.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
  return p;
}

/** Step text as paragraphs (a step may hold several, e.g. "Know more about <a>...</a>"). */
function stepContent(document, li) {
  const source = li.querySelector('.steps-text') || li;
  const blocks = [...source.children].filter((c) => c.matches('p, div'));
  const paras = [];
  if (blocks.length) {
    blocks.forEach((b) => {
      const p = document.createElement('p');
      copyInline(document, b, p);
      if (clean(p.textContent)) paras.push(trimParagraph(p));
    });
  } else {
    const p = document.createElement('p');
    copyInline(document, source, p);
    if (clean(p.textContent)) paras.push(trimParagraph(p));
  }
  return paras;
}

/** Rows of one stepper: steps, then optional image row and CTA row. */
function stepperRows(document, stepper) {
  const rows = [];
  let items = [...stepper.querySelectorAll('.steps .ul-list > .li-list')];
  if (!items.length) items = [...stepper.querySelectorAll('.li-list')];
  if (!items.length) items = [...stepper.querySelectorAll('.steps li')];
  items.forEach((li) => {
    const content = stepContent(document, li);
    if (content.length) rows.push([content]);
  });

  const img = stepper.querySelector('.steps-tp-a__media-section img');
  if (img && img.getAttribute('src')) {
    const image = document.createElement('img');
    image.src = absoluteUrl(document, img.getAttribute('src'));
    image.alt = clean(img.getAttribute('alt'));
    rows.push([image]);
  }

  const ctas = [...stepper.querySelectorAll('.steps-tp-apply__button a[href]')]
    .filter((a) => clean(a.textContent) && a.getAttribute('href') !== '#');
  if (ctas.length) {
    const content = ctas.map((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = clean(link.textContent);
      p.append(a);
      return p;
    });
    rows.push([content]);
  }
  return rows;
}

/** In-card tab widget around the stepper: { widget, tabs: [{ label, panel }] } or null. */
function findTabWidget(element) {
  const widget = element.closest('.tabs-small');
  if (!widget) return null;
  const list = [...widget.querySelectorAll('.tabs__list')].find((l) => l.closest('.tabs-small') === widget);
  const content = [...widget.querySelectorAll('.tab__content')].find((c) => c.closest('.tabs-small') === widget);
  if (!list || !content || !content.contains(element)) return null;
  const buttons = [...list.querySelectorAll('button, [role="tab"]')];
  if (buttons.length < 2) return null;
  const panels = [...content.children].filter((p) => p.tagName === 'DIV');
  const used = new Set();
  const tabs = buttons.map((button, i) => {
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
  return tabs.length >= 2 ? { widget, tabs } : null;
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const tabWidget = findTabWidget(element);
  if (tabWidget) {
    const cells = [];
    tabWidget.tabs.forEach(({ label, panel }) => {
      const rows = [...panel.querySelectorAll('.steps-tp-apply')]
        .filter((s) => !s.parentElement.closest('.steps-tp-apply'))
        .flatMap((s) => stepperRows(document, s));
      if (!label || !rows.length) return;
      cells.push(['Tab', label], ...rows);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: 'Steps', cells });
    tabWidget.widget.replaceWith(block);
    return;
  }

  const cells = stepperRows(document, element);
  if (!cells.length) return;

  // The stepper's own heading stays default content before the block
  const heading = element.querySelector('.cmp__heading');
  const block = WebImporter.Blocks.createBlock(document, { name: 'Steps', cells });
  if (heading) element.before(heading);
  element.replaceWith(block);
}
