/* eslint-disable */
/* global WebImporter */

/**
 * Parser for faq-list (ICICI Bank). Kept separate from the WKND parsers/faq-list.js.
 * Target block: blocks/faq-list ("Faq List").
 * Selector: .faq-widget .faq-section
 * Rows: one row per item: question | answer (paragraphs, lists, links).
 * The widget heading and the "VIEW ALL FAQs" link sit outside .faq-section and
 * are left untouched in the DOM as default content.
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

const KEEP = new Set(['P', 'UL', 'OL', 'LI', 'A', 'STRONG', 'B', 'EM', 'I', 'BR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'H4', 'H5', 'H6']);

/** Copies answer content keeping semantic tags only; links get absolute hrefs. */
function copyContent(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ')));
      return;
    }
    if (n.nodeType !== 1) return;
    if (KEEP.has(n.tagName)) {
      const el = document.createElement(n.tagName.toLowerCase());
      if (n.tagName === 'A') {
        el.href = absoluteUrl(document, n.getAttribute('href'));
        if (n.getAttribute('title')) el.title = n.getAttribute('title');
      }
      copyContent(document, n, el);
      if (el.tagName === 'BR' || el.textContent.trim()) target.append(el);
    } else {
      // unwrap layout wrappers (div, span, ...)
      copyContent(document, n, target);
    }
  });
}

export default function parse(element, { document }) {
  if (element.closest('table')) return;

  let items = [...element.querySelectorAll('details')];
  if (!items.length) items = [...element.querySelectorAll('.faq-item, .accordion-item')];

  const cells = [];
  items.forEach((item) => {
    const qEl = item.querySelector('summary') || item.querySelector('h3, h4, .faq-question');
    const question = clean(qEl && qEl.textContent);
    if (!question) return;

    const answerSrc = item.querySelector('.detailText') || item.querySelector('.faq-answer');
    const answer = document.createElement('div');
    if (answerSrc) {
      copyContent(document, answerSrc, answer);
    } else {
      [...item.children].filter((c) => c !== qEl).forEach((c) => copyContent(document, c, answer));
    }
    // Bare text answers become a paragraph
    if (answer.childNodes.length && ![...answer.children].length && clean(answer.textContent)) {
      const p = document.createElement('p');
      p.textContent = clean(answer.textContent);
      answer.replaceChildren(p);
    }
    [...answer.childNodes].forEach((n) => {
      if (n.nodeType === 3 && !n.textContent.trim()) n.remove();
    });

    const q = document.createElement('p');
    q.textContent = question;
    cells.push([q, answer.childNodes.length ? [...answer.childNodes] : '']);
  });

  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Faq List', cells });
  element.replaceWith(block);
}
