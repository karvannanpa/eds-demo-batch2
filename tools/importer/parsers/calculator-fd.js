/* eslint-disable */
/* global WebImporter */

import { parseAmount, tickRowCells } from '../../../scripts/calculator-slider.js';

/**
 * Parser for calculator-fd (ICICI Bank).
 * Base: calculator. Target block: blocks/calculator-fd ("Calculator Fd").
 * Selectors:
 *   .fd-calculator-widget .fd-calc-gen        (fixed deposit calculator)
 *   .savings-account-calculator .savings_calc (savings account interest calculator)
 * Rows (blocks/calculator-fd/README.md), all optional, any order:
 *   heading row (<h2>); calculator key row ('fixed-deposit' | 'savings-account');
 *   'Customer | General | Senior Citizen';
 *   '<amount label> | default | min | max | step' (min / max from the slider ticks, or the
 *     range input attributes when they hold real amounts);
 *   'Amount presets | 1L | 3L | 5L | 10L';
 *   'Interest Payout | On Maturity | Monthly | Quarterly' (option labels de-duplicated;
 *     .show-only-mobile duplicates dropped);
 *   '<tenure label> | years | months | days' (defaults);
 *   rate slab rows 'Rate | <slab with Y/M/D tokens> | <general %> | <senior %> | Highest'
 *     ('2Y 1D to 3Y'; the senior cell stays empty, the source does not show it; 'Highest' only on
 *     the slab badged HIGHEST); savings: 'Rate | all | 2.5';
 *   results labels row (one cell, one paragraph per label);
 *   related-features row (one cell, one paragraph per item, e.g. 'Overdraft Against FD');
 *   CTA row (links only); disclaimer rows (one per paragraph / list);
 *   'Amount ticks | 10k | 25L | 50L | 75L | 1Cr (70%) | 500Cr' from the slider's tick buttons
 *     (.line-container .point: label, data-x, style left); "(n%)" pins a tick where the source
 *     scale is not linear (FD: 10k..1Cr on the first 70% of the track);
 *   'Amount in words | yes' when #rangesliderval-span has a data-value (amount in words shown);
 *   'Maturity date | <label>' when the source has the .calender-wrapper date picker.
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

const notMobile = (el) => !el.closest('.show-only-mobile');

function textOf(el) {
  if (!el) return '';
  const copy = el.cloneNode(true);
  copy.querySelectorAll('.show-only-mobile, .sr-only, script, style').forEach((n) => n.remove());
  return clean(copy.textContent);
}

/** "5,00,000" -> "500000"; "10k" / "500Cr" / "2L" -> plain number string; '' when not a number. */
function amountOf(value) {
  const m = clean(value).replace(/[₹,\s]/g, '').match(/^(\d+(?:\.\d+)?)(k|l|lac|lakh|cr|crore)?$/i);
  if (!m) return '';
  const n = parseFloat(m[1]);
  const unit = (m[2] || '').toLowerCase();
  const mult = unit === 'k' ? 1e3 : unit.startsWith('l') ? 1e5 : unit.startsWith('c') ? 1e7 : 1;
  return String(Math.round(n * mult));
}

/** "For Tenure of 2 Years 1 Day to 3 Years" -> "2Y 1D to 3Y". */
function slabOf(text) {
  return clean(text)
    .replace(/^for\s+(a\s+)?tenure\s+of\s*/i, '')
    .replace(/(\d+)\s*(years?|yrs?|y)\b/gi, '$1Y')
    .replace(/(\d+)\s*(months?|mths?|m)\b/gi, '$1M')
    .replace(/(\d+)\s*(days?|d)\b/gi, '$1D')
    .replace(/\s*(?:-|–|to)\s*/gi, ' to ')
    .replace(/\s+/g, ' ')
    .trim();
}

/*
 * Rates of customers that are not selected on load. The source widget shows only the selected
 * customer's slabs and loads the others from its data-api JSON when the visitor switches customer,
 * so they are not in the DOM. Values per tenure slab, from blocks/calculator-fd/README.md
 * (business-banking "Callable FD / Non-Callable FD" example), keyed by the lower-case label.
 */
const FD_RATE_FALLBACKS = {
  'non-callable fd': { '2Y 1D to 3Y': '7.05', '3Y 1D to 5Y': '7.20', '5Y 1D to 10Y': '7.10' },
};

function rateOf(text) {
  const m = clean(text).match(/(\d+(?:\.\d+)?)\s*%?/);
  return m ? m[1] : '';
}

function paragraphs(document, texts) {
  return texts.map((t) => {
    const p = document.createElement('p');
    p.textContent = t;
    return p;
  });
}

/** Copies a disclaimer paragraph / list with inline links and bold. */
function copyRich(document, source) {
  const el = document.createElement(source.tagName === 'UL' || source.tagName === 'OL' ? source.tagName.toLowerCase() : 'p');
  const walk = (node, target) => {
    node.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document.createTextNode(n.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ')));
        return;
      }
      if (n.nodeType !== 1 || n.matches('.show-only-mobile, .sr-only, script, style')) return;
      if (n.matches('br')) { target.append(document.createElement('br')); return; }
      let child = null;
      if (n.matches('li')) child = document.createElement('li');
      else if (n.matches('a[href]')) {
        child = document.createElement('a');
        child.href = absoluteUrl(document, n.getAttribute('href'));
      } else if (n.matches('strong, b')) child = document.createElement('strong');
      else if (n.matches('em, i')) child = document.createElement('em');
      if (child) {
        walk(n, child);
        if (clean(child.textContent)) target.append(child);
      } else {
        walk(n, target);
      }
    });
  };
  walk(source, el);
  return el;
}

/**
 * A label merged with its mobile copy ("On MaturityOn Maturity", "5 Years5Y") -> one label.
 * Same rule as dedupeOptionLabel() in transformers/icici-cleanup.js.
 */
function dedupeLabel(text) {
  const half = text.length / 2;
  if (text.length > 1 && text.length % 2 === 0 && text.slice(0, half) === text.slice(half)) {
    return text.slice(0, half).trim();
  }
  const m = text.match(/^(\d+)\s*([A-Za-z]+)\s*(\d+)([A-Za-z])$/);
  if (m && m[1] === m[3] && m[2][0].toUpperCase() === m[4].toUpperCase()) return `${m[1]} ${m[2]}`;
  return text;
}

/** Labels of a radio option list, without mobile copies and merged duplicates. */
function optionLabels(list) {
  const labels = [];
  [...list.querySelectorAll('li')].forEach((li) => {
    const label = [...li.querySelectorAll('label')].find(notMobile) || li;
    const text = dedupeLabel(textOf(label));
    if (text && !labels.includes(text)) labels.push(text);
  });
  return labels;
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  const savings = element.matches('.savings_calc') || !!element.closest('.savings-account-calculator');
  const cells = [];

  // Heading
  const headingEl = element.querySelector('.cmp__heading h1, .cmp__heading h2, .cmp__heading h3, h2');
  if (headingEl && textOf(headingEl)) {
    const h2 = document.createElement('h2');
    h2.textContent = textOf(headingEl);
    cells.push([h2]);
  }

  // Calculator key
  cells.push([savings ? 'savings-account' : 'fixed-deposit']);

  // Customer type (radio citizenOption)
  const customerList = element.querySelector('.CustomerType ul, .citizenBtnContainer ul');
  if (customerList) {
    const labels = optionLabels(customerList);
    if (labels.length) cells.push(['Customer', ...labels]);
  }

  // Amount: label | default | min | max | step
  const slider = element.querySelector('.range__slider');
  if (slider) {
    const label = textOf(slider.querySelector('.range__slider_range-title')) || 'Amount';
    const textInput = slider.querySelector('input.range__slider-value, input[type="text"]');
    const range = slider.querySelector('input[type="range"]');
    const ticks = [...slider.querySelectorAll('.line-container .point')]
      .map((b) => amountOf(b.getAttribute('aria-label') || b.textContent)).filter(Boolean);
    let value = amountOf(textInput ? (textInput.getAttribute('value') || textInput.value) : '');
    let min = ticks[0] || '';
    let max = ticks[ticks.length - 1] || '';
    let step = '';
    if (range) {
      // Savings: the range input holds real amounts; FD: it is a 0-100 log scale
      const rMin = parseFloat(range.getAttribute('min'));
      const rMax = parseFloat(range.getAttribute('max'));
      if (rMax > 1000) {
        min = String(rMin);
        max = String(rMax);
        step = range.getAttribute('step') || '';
        if (!value) value = range.getAttribute('value') || '';
      }
    }
    if (value || min || max) cells.push([label, value, min, max, step]);

    // Tick labels and their track positions (blocks/calculator-fd README, "Amount ticks")
    const points = [...slider.querySelectorAll('.line-container .point')].map((b) => {
      const tickLabel = clean(b.getAttribute('aria-label') || b.textContent);
      const x = parseFloat(b.getAttribute('data-x'));
      const left = parseFloat(b.style && b.style.left);
      return { label: tickLabel, value: Number.isNaN(x) ? parseAmount(tickLabel) : x, left: Number.isNaN(left) ? null : left };
    }).filter((t) => t.label && !Number.isNaN(t.value));
    const lo = parseFloat(min);
    const hi = parseFloat(max);
    const tickCells = points.length >= 2 && hi > lo
      ? tickRowCells(points, { min: lo, max: hi, format: 'currency', always: true }) : null;
    if (tickCells) cells.push(['Amount ticks', ...tickCells]);
  }

  // Amount in words: the source shows it under the amount box when its widget script writes the
  // words into #rangesliderval-span[data-value] (live page only)
  const wordsSpan = element.querySelector('#rangesliderval-span');
  if (wordsSpan && wordsSpan.hasAttribute('data-value')) cells.push(['Amount in words', 'yes']);

  // Amount presets
  const presets = [...element.querySelectorAll('.amout-btn-list button, .amount-buttons-wrapper button')]
    .map(textOf).filter(Boolean);
  if (presets.length) cells.push(['Amount presets', ...presets]);

  // Interest payout (radio selectedDuration)
  const payout = element.querySelector('.get__loan--duration .durationBtn ul, .durationBtn ul');
  if (payout) {
    const label = textOf(element.querySelector('.get__loan--duration .tabs--duration-text')) || 'Interest Payout';
    const labels = optionLabels(payout);
    if (labels.length) cells.push([label, ...labels]);
  }

  // Tenure defaults: years | months | days
  const diary = element.querySelector('.diary-section .duration-wrapper');
  if (diary) {
    const label = textOf(diary.querySelector('.diary-label')) || 'Deposit Tenure';
    const val = (sel) => {
      const input = diary.querySelector(sel);
      return input ? clean(input.getAttribute('value') || input.value) || '0' : '0';
    };
    cells.push([label, val('input[name="years"]'), val('input[name="months"]'), val('input[name="days"]')]);
  } else {
    const dropdowns = element.querySelector('.duration-dropdown');
    if (dropdowns) {
      const label = textOf(element.querySelector('.interest-rate__duration-elm .tabs--duration-text'))
        || textOf(dropdowns.parentElement.querySelector('.tabs--duration-text')) || 'Duration';
      const sel = (name) => {
        const s = dropdowns.querySelector(`select[name="${name}"]`);
        if (!s) return 0;
        const selected = s.querySelector('option[selected]');
        return parseInt((selected || s).value || '0', 10) || 0;
      };
      let years = sel('year');
      const months = sel('month');
      const days = sel('days');
      // The selects render unselected (all 0) before the widget script runs: the widget's default is 1 year
      if (!years && !months && !days) years = 1;
      cells.push([label, String(years), String(months), String(days)]);
    }
  }

  // FD maturity date picker next to the tenure boxes ('Maturity date | <field label>')
  const calendar = element.querySelector('.calender-wrapper');
  if (calendar) {
    cells.push(['Maturity date', textOf(calendar.querySelector('.diary-label')) || 'FD maturity date']);
  }

  // Rate slabs (FD) or the single savings rate. The DOM only holds the slabs of the selected
  // (first) customer; customers after it get a rate column of their own when their rates are known
  // (FD_RATE_FALLBACKS), else their cell stays empty and the block falls back to the first rate
  // (or rate + premium for a Senior customer), as before.
  const customers = customerList ? optionLabels(customerList) : [];
  const others = customers.slice(1).map((label) => FD_RATE_FALLBACKS[label.toLowerCase()] || null);
  const perCustomer = others.some(Boolean);
  const slabs = [...element.querySelectorAll('.best-rate_card li')];
  slabs.forEach((li) => {
    const rate = rateOf(textOf(li.querySelector('.card-interest-rate_title')));
    const slab = slabOf(textOf(li.querySelector('.card-interest-rate_description')));
    if (!rate || !slab) return;
    const highest = /highest/i.test(textOf(li.querySelector('.card-interest_badge')));
    if (perCustomer) {
      cells.push(['Rate', slab, rate, ...others.map((rates) => (rates && rates[slab]) || ''), ...(highest ? ['Highest'] : [])]);
      return;
    }
    cells.push(highest ? ['Rate', slab, rate, '', 'Highest'] : ['Rate', slab, rate]);
  });
  if (!slabs.length) {
    const rateEl = element.querySelector('.interest-rate-div .get__loan-interest');
    const rate = rateOf(textOf(rateEl));
    if (rate) cells.push(['Rate', 'all', rate]);
  }

  // Results labels
  const resultLabels = [];
  const addLabel = (t) => {
    const label = clean(t).replace(/\s*:\s*$/, '');
    if (label && !resultLabels.includes(label)) resultLabels.push(label);
  };
  const banner = element.querySelector('.nav__banner, .get__loan-banner') || element;
  banner.querySelectorAll('.maturity-label, .result-label, .text__input_interest-text').forEach((el) => addLabel(textOf(el)));
  if (resultLabels.length) cells.push([paragraphs(document, resultLabels)]);

  // Related features
  const notes = [...banner.querySelectorAll('.note-items .note-item')].map(textOf).filter(Boolean);
  if (notes.length) cells.push([paragraphs(document, notes)]);

  // CTAs
  const ctas = [...banner.querySelectorAll('.button a[href], .fd-cta-btn a[href]')]
    .filter((a, i, arr) => arr.indexOf(a) === i && textOf(a) && a.getAttribute('href') !== '#');
  if (ctas.length) {
    cells.push([ctas.map((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = textOf(link);
      p.append(a);
      return p;
    })]);
  }

  // Disclaimer: one row per paragraph; a heading-like paragraph ("Disclaimer*:") stays with the list after it
  const disclaimer = element.querySelector('.disclaimer-text');
  if (disclaimer) {
    let pending = null;
    [...disclaimer.children].forEach((child) => {
      if (!textOf(child)) return;
      const copy = copyRich(document, child);
      if (child.matches('p') && /:\s*$/.test(textOf(child)) && textOf(child).length < 40) {
        pending = copy;
        return;
      }
      cells.push([pending ? [pending, copy] : copy]);
      pending = null;
    });
    if (pending) cells.push([pending]);
  }

  const block = WebImporter.Blocks.createBlock(document, { name: 'Calculator Fd', cells });
  element.replaceWith(block);
}
