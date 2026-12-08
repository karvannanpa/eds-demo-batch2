/* eslint-disable */
/* global WebImporter */

/**
 * Parser for calculator-edu-loan (ICICI Bank).
 * Target block: blocks/calculator-edu-loan ("Calculator Edu Loan").
 * Selector: .education-loan-calculator .edu-loan__calc
 *
 * The calculator heading is default content: it is moved out of the block and
 * left in the DOM right before it. Block rows (5 columns, padded) follow what
 * blocks/calculator-edu-loan/calculator-edu-loan.js readConfig() reads:
 *   education-loan                      (calculator key)
 *   Loan Details                        (group label, optional)
 *   Loan Amount | default | min | max | step   (from range inputs, when present)
 *   Interest Rate | default | min | max | step
 *   Tax Benefit                         (group label, optional)
 *   Monthly EMI / Total Interest / ...  (results labels, one paragraph each)
 *   CTA link
 *   Disclaimer text (links kept)
 */

const COLS = 5;

function absoluteUrl(document, value) {
  if (!value) return '';
  try {
    return new URL(value, document.baseURI).href;
  } catch (e) {
    return value;
  }
}

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function pad(cells) {
  const row = [...cells];
  while (row.length < COLS) row.push('');
  return row;
}

function para(document, text) {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
}

/** Rebuilds a paragraph keeping text and links (absolute hrefs) only. */
function copyInline(document, source) {
  const p = document.createElement('p');
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      p.append(document.createTextNode(n.textContent.replace(/ /g, ' ')));
    } else if (n.nodeType === 1 && n.matches('a[href]')) {
      const a = document.createElement('a');
      a.href = absoluteUrl(document, n.getAttribute('href'));
      if (n.getAttribute('title')) a.title = n.getAttribute('title');
      a.textContent = clean(n.textContent);
      p.append(a);
    } else if (n.nodeType === 1) {
      p.append(document.createTextNode(n.textContent.replace(/ /g, ' ')));
    }
  });
  p.innerHTML = p.innerHTML.replace(/\s+/g, ' ').trim();
  return p;
}

export default function parse(element, { document }) {
  if (element.closest('table')) return;

  // Heading -> default content before the block
  const heading = element.querySelector('.cmp__heading h1, .cmp__heading h2, .cmp__heading h3, h2, h3');
  if (heading && clean(heading.textContent)) {
    const h = document.createElement(heading.tagName.toLowerCase());
    h.textContent = clean(heading.textContent);
    element.before(h);
  }

  const cells = [];
  cells.push(pad(['education-loan']));

  // Group labels (accordion titles) and their range inputs
  const groups = [...element.querySelectorAll('.accordion-container')];
  const addRanges = (scope) => {
    scope.querySelectorAll('input[type="range"]').forEach((range) => {
      const slider = range.closest('.range__slider');
      const title = slider && slider.querySelector('.range__slider_range-title');
      const label = clean(range.getAttribute('aria-label')) || clean(title && title.textContent);
      if (!label) return;
      const value = range.getAttribute('value') || '';
      const min = range.getAttribute('min') || '';
      const max = range.getAttribute('max') || '';
      const step = range.getAttribute('step') || '';
      if (!value && !min && !max) return;
      cells.push([label, value, min, max, step]);
    });
  };
  groups.forEach((group) => {
    const title = clean((group.querySelector('.loan-text') || {}).textContent);
    // Only the groups the block knows about; "Course Details" has no block equivalent
    if (/loan details|tax benefit/i.test(title)) cells.push(pad([title]));
    addRanges(group);
  });
  if (!groups.length) addRanges(element);

  // Results labels
  const resultLabels = [];
  const primary = element.querySelector('.banner-title');
  if (primary && clean(primary.textContent)) resultLabels.push(clean(primary.textContent));
  element.querySelectorAll('.text__input_interest-text').forEach((s) => {
    const t = clean(s.textContent).replace(/\s*:\s*$/, '');
    if (t && !resultLabels.includes(t)) resultLabels.push(t);
  });
  if (resultLabels.length) {
    cells.push(pad([resultLabels.map((t) => para(document, t))]));
  }

  // CTA
  const ctaSrc = element.querySelector('.btn-apply[href], .banner .button a[href], .get__loan-banner a[href]');
  if (ctaSrc && clean(ctaSrc.textContent || ctaSrc.getAttribute('aria-label'))) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.href = absoluteUrl(document, ctaSrc.getAttribute('href'));
    a.textContent = clean(ctaSrc.textContent) || clean(ctaSrc.getAttribute('aria-label'));
    p.append(a);
    cells.push(pad([p]));
  }

  // Disclaimer
  const disclaimer = element.querySelector('.disclaimer-text');
  if (disclaimer && clean(disclaimer.textContent)) {
    const paras = [...disclaimer.querySelectorAll('p')].filter((p) => clean(p.textContent));
    const content = paras.length
      ? paras.map((p) => copyInline(document, p))
      : [copyInline(document, disclaimer)];
    cells.push(pad([content]));
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'Calculator Edu Loan', cells });
  element.replaceWith(block);
}
