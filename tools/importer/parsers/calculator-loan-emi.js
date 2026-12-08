/* eslint-disable */
/* global WebImporter */

import { parseAmount, tickRowCells } from '../../../scripts/calculator-slider.js';

/**
 * Parser for calculator-loan-emi (ICICI Bank loan EMI / eligibility calculators).
 * Target block: blocks/calculator-loan-emi ("Calculator Loan Emi").
 * Selectors (page-templates.json):
 *   .home-loan-calculator-widget      tabbed widget, settings in [data-component="tabs-small-calc"][data-json]
 *   div.card-emi-calculator           EMI calculator, settings in article[data-component="car-emi-calculator"][data-item]
 *   .personal-loan-calculator-widget  eligibility calculator, settings in article.personal-loan-elig-v2[data-item]
 *   .column-container .home-page-loan-calculator-v2 / .home-page-loan-calculator / .get__loan
 *                                     loan-type tabs (homepage, nri-banking), settings in the tab
 *                                     buttons' data-json; see parseLoanTypes() for the rows and the
 *                                     README fallback values of tabs without data-json
 *
 * Settings come from the component JSON; when it is missing or unparsable the rendered DOM
 * (range sliders, duration options, result labels, CTA, disclaimer) is read instead.
 * A widget-level heading (outside any calculator / tab panel) stays default content before the
 * block. Block rows (5 columns, padded) follow blocks/calculator-loan-emi readConfig():
 *   calculator key                      (e.g. "home-loan", optional)
 *   Tab | EMI / Tab | Eligibility       (only when the widget has tabs or is eligibility-only)
 *   panel heading (h3)
 *   Label | default | min | max | step  (input rows)
 *   Label ticks | 20L | 1Cr | ... | 10Cr (after an input row, from the bean's *Intervals, only when
 *                                       the block would not derive the same ticks from min / max)
 *   Tenure presets | 5 Years | 8 Years | 10 years | Custom (from durationOptions + custom button)
 *   FOIR | n                            (eligibility, when the source gives one)
 *   results labels                      (one cell, one paragraph per label; "key | Label" when single)
 *   CTA link
 *   disclaimer (bold, italics and links kept)
 */

const COLS = 5;

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

/** Text of a JSON string that may hold HTML ("<p>EMI</p>\r\n"). */
function htmlText(document, value) {
  if (!value || typeof value !== 'string') return '';
  if (!/[<&]/.test(value)) return clean(value);
  const div = document.createElement('div');
  div.innerHTML = value;
  return clean(div.textContent);
}

function absoluteUrl(document, value) {
  if (!value) return '';
  try {
    return new URL(value, document.baseURI).href;
  } catch (e) {
    return value;
  }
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

/** Number from "2000000", "8.00", "10.50%", "70%"; NaN when empty. */
function num(value) {
  if (value === null || value === undefined) return Number.NaN;
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  return cleaned ? Number.parseFloat(cleaned) : Number.NaN;
}

/** Display form of a number cell: Indian grouping for whole numbers, '' when unknown. */
function fmt(value) {
  const n = num(value);
  if (Number.isNaN(n)) return '';
  if (Number.isInteger(n) && Math.abs(n) >= 1000) {
    try {
      return n.toLocaleString('en-IN');
    } catch (e) {
      return String(n);
    }
  }
  return String(n);
}

/** Rebuilds inline content keeping text, b/strong, i/em and links (absolute hrefs). */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/ /g, ' ')));
      return;
    }
    if (n.nodeType !== 1) return;
    if (n.matches('a[href]')) {
      const a = document.createElement('a');
      a.href = absoluteUrl(document, n.getAttribute('href'));
      a.textContent = clean(n.textContent);
      if (a.textContent) target.append(a);
      return;
    }
    if (n.matches('b, strong, i, em')) {
      const el = document.createElement(n.matches('b, strong') ? 'strong' : 'em');
      copyInline(document, n, el);
      if (clean(el.textContent)) target.append(el);
      return;
    }
    if (n.matches('br')) {
      target.append(document.createElement('br'));
      return;
    }
    copyInline(document, n, target);
  });
  return target;
}

/** Disclaimer paragraphs from an HTML string or a rendered element. */
function disclaimerParas(document, source) {
  if (!source) return [];
  let root = source;
  if (typeof source === 'string') {
    root = document.createElement('div');
    root.innerHTML = source;
  }
  const blocks = [...root.querySelectorAll('p')];
  const parts = blocks.length ? blocks : [root];
  return parts
    .map((p) => {
      const out = copyInline(document, p, document.createElement('p'));
      out.innerHTML = out.innerHTML.replace(/\s+/g, ' ').trim();
      return out;
    })
    .filter((p) => clean(p.textContent));
}

function parseJson(value) {
  if (!value) return null;
  try {
    const json = JSON.parse(value);
    return json && typeof json === 'object' ? json : null;
  } catch (e) {
    return null;
  }
}

/** Calculator key from the widget class ("home-loan-calculator-widget") or a schedule label. */
function calculatorKey(element, hints) {
  const cls = [...element.classList].map((c) => c.match(/^([a-z0-9-]+?)-calculator-widget$/)).find(Boolean);
  if (cls) return cls[1];
  const text = hints.find((t) => /\bloan\b/i.test(t || ''));
  const m = text && text.match(/^\s*([a-z]+(?:\s+[a-z]+)?\s+loan)\b/i);
  return m ? m[1].toLowerCase().replace(/\s+/g, '-') : '';
}

/* ---------- Tenure ---------- */

/**
 * Tenure row from duration options (values in months), the custom-duration bean and the
 * months error message ("between 12 and 72 months"). Unit is months when the source speaks in
 * months ("12 Months" option, months error message, values that are not whole years).
 */
function tenureRow(label, options, bean, monthsErr, fallbackMonths) {
  const values = (options || [])
    .filter((o) => o && o.type !== 'custom')
    .map((o) => num(o.value || o.tabType))
    .filter((n) => n > 0);
  const titles = (options || []).map((o) => (o && o.tabTitle) || '');
  const errRange = (monthsErr || '').match(/(\d+)\D+(\d+)\s*months?/i);
  const b = bean || {};
  if (!values.length && fallbackMonths > 0) values.push(fallbackMonths);
  if (!values.length && !errRange && !num(b.maxMonthsLimit) && !num(b.maxYearsLimit)) return null;

  const months = Boolean(errRange)
    || titles.some((t) => /\d\s*months?\b/i.test(t))
    || values.some((v) => v % 12 !== 0);
  const optMin = values.length ? Math.min(...values) : Number.NaN;
  const optMax = values.length ? Math.max(...values) : Number.NaN;
  const minMonths = errRange ? num(errRange[1]) : (num(b.minMonthsLimit) || optMin);
  let maxMonths = errRange ? num(errRange[2]) : num(b.maxMonthsLimit);
  if (Number.isNaN(maxMonths) && num(b.maxYearsLimit)) maxMonths = num(b.maxYearsLimit) * 12;
  if (Number.isNaN(maxMonths)) maxMonths = optMax;
  const def = values.length ? values[0] : minMonths;

  const base = clean(label) || 'Loan Tenure';
  const hasUnit = /year|month/i.test(base);
  if (months) {
    return [hasUnit && /month/i.test(base) ? base : `${base.replace(/\s*\((years?)\)/i, '')} (Months)`,
      fmt(def), fmt(minMonths), fmt(maxMonths), '1'];
  }
  const years = (m) => (Number.isNaN(m) ? Number.NaN : Math.round(m / 12));
  const maxYears = num(b.maxYearsLimit) || years(maxMonths);
  const minYears = Number.isNaN(minMonths) ? Number.NaN : Math.max(1, Math.ceil(minMonths / 12));
  return [hasUnit && /year/i.test(base) ? base : `${base} (Years)`,
    fmt(years(def)), fmt(minYears), fmt(maxYears), '1'];
}

/** Input row, or null when the bean carries no value at all. */
function inputRow(label, values) {
  const cells = values.map(fmt);
  if (!clean(label) || cells.every((c) => c === '')) return null;
  return [clean(label), ...cells];
}

/**
 * "<label> ticks" row for an input row from a source interval list ([{ label, value }], the slider
 * ticks), or null when the block derives the same ticks from the row's min / max.
 */
function ticksRow(row, intervals, format) {
  if (!row || !Array.isArray(intervals) || intervals.length < 2) return null;
  const min = num(row[2]);
  const max = num(row[3]);
  const step = num(row[4]);
  const ticks = intervals.map((t) => {
    const label = clean(t && (t.label || t.ariaLabel));
    const value = t && clean(String(t.value ?? '')) !== '' ? num(t.value) : parseAmount(label);
    return { label, value, left: null };
  });
  const cells = tickRowCells(ticks, {
    min, max, format, whole: Number.isInteger(step) && Number.isInteger(min),
  });
  return cells ? [`${row[0]} ticks`, ...cells] : null;
}

/** Input row followed by its ticks row (when needed). */
function withTicks(row, intervals, format) {
  return [row, ticksRow(row, intervals, format)];
}

/** "Tenure presets | 5 Years | 8 Years | Custom" from durationOptions (values in months). */
function presetsRow(options, custom) {
  const labels = (options || []).filter((o) => o && o.type !== 'custom').map((o) => {
    const title = clean(o.tabTitle || o.durationTextDesktop);
    if (/\d/.test(title)) return title;
    // a title without its number (source " Months" for 120): from the value in months
    const months = num(o.value || o.tabType);
    if (!(months > 0)) return '';
    return months % 12 ? `${months} Months` : `${months / 12} Years`;
  }).filter(Boolean);
  if (!labels.length) return null;
  const customLabel = clean(custom && (custom.customBtnText || custom.btnText));
  return ['Tenure presets', ...labels, ...(customLabel ? [customLabel] : [])];
}

/* ---------- JSON readers ---------- */

function ctaFrom(document, text, href) {
  const label = clean(text);
  if (!label || !href || href === '#') return null;
  return { text: label, href: absoluteUrl(document, href) };
}

function emiTabFromJson(document, cfg) {
  const amt = cfg.amountCalculatorBean || {};
  const int = cfg.interestCalculatorBean || {};
  const tenure = tenureRow(htmlText(document, cfg.durationLabel || cfg.repaymentTenureText),
    cfg.durationOptions, cfg.customDurationBean, cfg.monthsErrMsg);
  const inputs = [
    ...withTicks(inputRow(htmlText(document, cfg.amountLabel || cfg.amountUsedText) || 'Loan Amount',
      [amt.defaultAmount, amt.minAmount, amt.maxAmount, amt.stepper]), amt.amountIntervals, 'currency'),
    ...withTicks(inputRow(htmlText(document, cfg.interestRateLabel || cfg.interestRateText) || 'Interest Rate',
      [int.defaultInterest, int.minInterest, int.maxInterest, int.stepper]), int.interestIntervals, 'percent'),
    tenure,
    tenure && presetsRow(cfg.durationOptions, cfg.customDurationBean),
  ].filter(Boolean);
  if (!inputs.length) return null;
  return {
    type: 'emi',
    heading: htmlText(document, cfg.heading),
    inputs,
    results: [
      ['Monthly EMI', htmlText(document, cfg.monthlyEmiText || cfg.monthlyEMIText)],
      ['Total Interest', htmlText(document, cfg.totalInterestText)],
      ['Total Payable', htmlText(document, cfg.totalPayableText)],
    ].filter(([, v]) => v),
    cta: ctaFrom(document, cfg.applyText || cfg.applyAriaLabel, cfg.applyLinkWithITM || cfg.applyLink),
    disclaimer: cfg.disclaimer || cfg.disclaimerText || '',
    hint: htmlText(document, cfg.amortizationLinkText || cfg.amortizationText),
  };
}

function eligibilityTabFromJson(document, cfg) {
  const inc = cfg.incomeCalculatorBean || {};
  const oth = cfg.otherEMICalculatorBean || {};
  const int = cfg.interestCalculatorBean || {};
  let rate = inputRow(htmlText(document, cfg.interestRateLabel) || 'Interest Rate',
    [int.defaultInterest, int.minInterest, int.maxInterest, int.stepper]);
  // Fixed rate (e.g. "roi": "10.50%"): not user-editable in the source
  if (!rate && !Number.isNaN(num(cfg.roi))) rate = inputRow('Interest Rate', [cfg.roi, cfg.roi, cfg.roi, '0.01']);
  const fixedTenor = num(cfg.tenor);
  let tenure = tenureRow(htmlText(document, cfg.durationLabel), cfg.durationOptions, cfg.customDurationBean,
    cfg.monthsErrMsg);
  // Fixed tenor in months (e.g. "tenor": "60"): not user-editable in the source
  if (!tenure && fixedTenor > 0) tenure = ['Loan Tenure (Months)', fmt(fixedTenor), fmt(fixedTenor), fmt(fixedTenor), '1'];
  const inputs = [
    ...withTicks(inputRow(htmlText(document, cfg.monthlyIncomeLabel) || 'Monthly Income',
      [inc.defaultIncome, inc.minIncome, inc.maxIncome, inc.incomeStepper]), inc.incomeIntervals, 'currency'),
    ...withTicks(inputRow(htmlText(document, cfg.otherEMIsLabel) || 'Existing EMIs',
      [oth.defaultOtherEMI, oth.minOtherEMI, oth.maxOtherEMI, oth.otherEMIStepper]), oth.otherEMIsIntervals, 'currency'),
    ...withTicks(rate, int.interestIntervals, 'percent'),
    tenure,
    tenure && presetsRow(cfg.durationOptions, cfg.customDurationBean),
  ].filter(Boolean);
  if (!inputs.length) return null;
  const foir = num(cfg.foir ?? cfg.FOIR ?? cfg.leverage ?? cfg.multiplier ?? cfg.eligibilityMultiplier);
  return {
    type: 'eligibility',
    heading: htmlText(document, cfg.heading),
    inputs,
    foir: Number.isNaN(foir) ? '' : fmt(foir <= 1 ? foir * 100 : foir),
    results: [
      ['Total Eligible Amount', htmlText(document, cfg.totalEligibleText)],
      ['Total EMI', htmlText(document, cfg.totalEMIText)],
    ].filter(([, v]) => v),
    cta: ctaFrom(document, cfg.applyText || cfg.applyAriaLabel, cfg.applyLinkWithITM || cfg.applyLink),
    disclaimer: cfg.disclaimer || '',
    hint: '',
  };
}

/** Tabs from a widget JSON: either {emi, eligibility, eligibilityV2, hide*} or a flat EMI config. */
function tabsFromJson(document, json) {
  const tabs = [];
  const nested = json.emi || json.eligibility || json.eligibilityV2;
  if (!nested) {
    const emi = emiTabFromJson(document, json);
    if (emi) tabs.push(emi);
    return { tabs, tabbed: false };
  }
  if (json.emi && !json.hideEMICalc) {
    const emi = emiTabFromJson(document, json.emi);
    if (emi) tabs.push({ ...emi, label: htmlText(document, json.emiTabName) || 'EMI' });
  }
  const elig = (json.eligibilityV2 && !json.hideEligibilityV2Calc && json.eligibilityV2)
    || (json.eligibility && !json.hideEligibilityCalc && json.eligibility);
  if (elig) {
    const tab = eligibilityTabFromJson(document, elig);
    if (tab) tabs.push({ ...tab, label: htmlText(document, json.eligibilityTabName) || 'Eligibility' });
  }
  return { tabs, tabbed: /tabs/i.test(json.tabType || '') };
}

function readJson(element) {
  const host = element.matches('[data-json], [data-item]')
    ? element
    : element.querySelector('[data-component="tabs-small-calc"][data-json], [data-json]')
      || element.querySelector('article[data-component][data-item], [data-item]');
  if (!host) return null;
  return parseJson(host.getAttribute('data-json') || host.getAttribute('data-item'));
}

/* ---------- DOM fallback ---------- */

function sliderRows(scope) {
  return [...scope.querySelectorAll('.range__slider')].map((slider) => {
    const title = slider.querySelector('.range__slider_range-title');
    const range = slider.querySelector('input[type="range"]');
    const text = slider.querySelector('input[type="text"]');
    const label = clean(title && title.textContent)
      || clean((range || text || { getAttribute: () => '' }).getAttribute('aria-label'));
    if (!label) return null;
    const attr = (el, ...names) => {
      if (!el) return '';
      const name = names.find((n) => el.getAttribute(n));
      return name ? el.getAttribute(name) : '';
    };
    const value = (text && text.getAttribute('value')) || attr(range, 'value');
    return inputRow(label, [
      value,
      attr(range, 'data-min-value', 'min'),
      attr(range, 'data-max-value', 'max'),
      attr(range, 'data-step', 'step'),
    ]); // label-only rows are dropped: the block would read them as disclaimer text
  }).filter(Boolean);
}

function domTab(document, scope, label) {
  const inputs = sliderRows(scope);
  const durationWrap = scope.querySelector('.get__loan--duration');
  if (durationWrap) {
    const titleEl = durationWrap.querySelector('.tabs--duration-text');
    const options = [...durationWrap.querySelectorAll('input[type="radio"]')].map((r) => {
      const lab = r.id ? durationWrap.querySelector(`label[for="${r.id}"]:not(.show-only-mobile)`) : null;
      return { value: r.getAttribute('value'), tabTitle: clean(lab && lab.textContent), type: 'pre-defined' };
    });
    const row = tenureRow(clean(titleEl && titleEl.textContent), options, {}, '');
    if (row) inputs.push(row);
  }
  const labels = [...scope.querySelectorAll('.range__slider_range-title')].map((t) => clean(t.textContent));
  const isElig = /eligib/i.test(label || '') || labels.some((l) => /income|salary/i.test(l));
  // An eligibility calculator without readable ranges still renders from the block defaults
  if (!inputs.length && !isElig) return null;
  const results = [];
  const primary = scope.querySelector('.banner-title');
  if (primary && clean(primary.textContent)) results.push(['', clean(primary.textContent)]);
  scope.querySelectorAll('.banner__text-sub-text p, .text__input_interest-text').forEach((p) => {
    const t = clean(p.textContent).replace(/\s*:\s*$/, '');
    if (t && t.length < 60 && !/[₹\d]/.test(t) && !results.some(([, v]) => v === t)) results.push(['', t]);
  });
  const ctaEl = scope.querySelector('.btn-apply[href], .banner .button a[href]');
  const headingEl = scope.querySelector('.cmp__heading');
  return {
    type: isElig ? 'eligibility' : 'emi',
    label,
    heading: clean(headingEl && headingEl.textContent),
    inputs,
    foir: '',
    results,
    cta: ctaEl ? ctaFrom(document, ctaEl.textContent || ctaEl.getAttribute('aria-label'), ctaEl.getAttribute('href')) : null,
    disclaimer: scope.querySelector('.disclaimer-text'),
    hint: clean((scope.querySelector('.emi-table-link') || {}).textContent),
  };
}

function readDom(document, element) {
  const triggers = [...element.querySelectorAll('[role="tab"].tab-trigger, .tab_list_calc [role="tab"]')];
  const tabs = [];
  triggers.forEach((button) => {
    const label = clean(button.textContent);
    if (!/^(emi|eligib)/i.test(label)) return;
    const id = button.getAttribute('aria-controls');
    const panel = id ? element.querySelector(`#${id}`) : null;
    const tab = panel && domTab(document, panel, label);
    if (tab) tabs.push(tab);
  });
  if (!tabs.length) {
    const tab = domTab(document, element, '');
    if (tab) tabs.push(tab);
  }
  return { tabs, tabbed: triggers.length > 1 };
}

/* ---------- Loan-type tabs (.get__loan: homepage "Choose Your Loan", nri-banking) ---------- */

/*
 * Settings of a loan-type tab come from the data-json of its tab button. The source only renders
 * that attribute for some buttons (homepage: Personal only; the other tabs load their settings from
 * the widget's data-api endpoint when clicked, nothing in the DOM or in inline scripts). Tabs without
 * data-json fall back to the source values recorded in blocks/calculator-loan-emi/README.md, keyed
 * by the button's data-loan. Tabs with neither (and the Gold tab, a different calculator) are left out.
 */
const LOAN_TYPE_FALLBACKS = {
  'personal-loan': {
    amount: ['50000', '50000', '5000000', '10000'], rate: '10.25', presets: ['12 Months', '2 Year', '5 Year'],
  },
  'home-loan': {
    amount: ['2000000', '2000000', '100000000', '10000'], rate: '8.75', presets: ['10 Year', '20 Year'],
    notes: ['Online Application Process', 'Minimal documentation'],
    links: [['Details', '/personal-banking/loans/home-loan']],
  },
  'vehicle-loan': {
    amount: ['100000', '100000', '20000000', '10000'], rate: '9.1', presets: ['1 Year', '2 Year', '5 Year'],
  },
  'education-loan': {
    amount: ['100000', '100000', '10000000', '10000'], rate: '9.00', presets: ['6 Months', '1 Year', '2 Year'],
  },
};

/** Months of a preset label ("12 Months" -> 12, "2 Year" -> 24); NaN when unknown. */
function presetMonths(label) {
  const m = clean(label).match(/(\d+(?:\.\d+)?)\s*(m|months?|y|yrs?|years?)\b/i);
  if (!m) return Number.NaN;
  const n = Number.parseFloat(m[1]);
  return /^m/i.test(m[2]) ? n : n * 12;
}

/** Paragraph texts of an HTML string ("<p>Minimal documentation</p>\r\n<p>...</p>"). */
function htmlParas(document, value) {
  if (!value || typeof value !== 'string') return [];
  const div = document.createElement('div');
  div.innerHTML = value;
  const paras = [...div.querySelectorAll('p, li')];
  return (paras.length ? paras : [div]).map((p) => clean(p.textContent)).filter(Boolean);
}

/** One loan-type tab from its button: { label, icon, rows } or null. */
function loanTypeTab(document, button) {
  const key = clean(button.getAttribute('data-loan') || button.getAttribute('data-type') || button.getAttribute('aria-label')).toLowerCase();
  const label = clean(button.textContent);
  if (!label || /gold/.test(key) || /^gold\b/i.test(label)) return null;

  const json = parseJson(button.getAttribute('data-json'));
  const fallback = LOAN_TYPE_FALLBACKS[key];
  if (!json && !fallback) return null;

  const rows = [];
  let notes = [];
  let disclaimer = [];
  let links = [];
  if (json) {
    const min = json.minimumAmount;
    // The source slider starts at its first tick (nri Home: 50L, not the 1L minimum)
    const ticks = (json.rangeDataList || []).map((t) => num(t && t.value)).filter((n) => n > 0);
    const def = ticks.length ? ticks[0] : min;
    const amountRow = [clean(json.amountHeading) || 'Amount', fmt(def), fmt(min), fmt(json.maximumAmount), fmt(json.stepper)];
    rows.push(pad(amountRow));
    const amountTicks = ticksRow(amountRow, json.rangeDataList, 'currency');
    if (amountTicks) rows.push(pad(amountTicks));
    const rate = json.defaultInterestRate || json.minInterestRate;
    if (!Number.isNaN(num(rate))) rows.push(pad(['Rate', String(num(rate))]));
    const options = (json.durationOptions || []).filter((o) => o && clean(o.durationTextDesktop || o.durationTextMobile));
    const presets = options.map((o) => clean(o.durationTextDesktop || o.durationTextMobile));
    const custom = json.customDurationOptions || null;
    const maxMonths = custom && custom.month ? num(custom.month.maxValue) : Number.NaN;
    const months = presets.map(presetMonths).filter((n) => n > 0);
    if (custom && months.length && maxMonths > 0) {
      const base = clean(json.durationHeading).replace(/\s*\(.*\)\s*$/, '') || 'Duration';
      rows.push(pad([`${base} (Months)`, fmt(months[0]), fmt(Math.min(...months)), fmt(maxMonths), '1']));
    }
    const customLabel = custom ? clean(custom.btnText) : '';
    if (presets.length) rows.push(pad(['Tenure presets', ...presets, ...(customLabel ? [customLabel] : [])]));
    // "More details": feature notes; a "*..." line is a disclaimer, not a note
    htmlParas(document, json.moreDetails).forEach((t) => (/^\*/.test(t) ? disclaimer : notes).push(t));
    if (clean(json.disclaimerText)) disclaimer.push(clean(json.disclaimerText));
    links = [
      [json.detailsCtaText, json.detailsCtaLink],
      [json.applyNowCtaText, json.applyNowCtaLink],
    ].filter(([text, href]) => clean(text) && href && href !== '#');
  } else {
    const { amount, rate, presets } = fallback;
    rows.push(pad(['Amount', ...amount.map(fmt)]));
    rows.push(pad(['Rate', rate]));
    rows.push(pad(['Tenure presets', ...presets, 'Custom']));
    notes = fallback.notes || [];
    links = fallback.links || [];
  }
  if (notes.length) rows.push(pad(['Notes', ...notes]));
  if (links.length) {
    rows.push(pad([links.map(([text, href]) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, href);
      a.textContent = clean(text);
      p.append(a);
      return p;
    })]));
  }
  if (disclaimer.length) rows.push(pad([disclaimer.map((t) => para(document, t))]));

  const icon = [...button.querySelectorAll('img')].find((img) => !img.matches('.hide, .button-btn-hover, .button-btn-active') && img.getAttribute('src'));
  return { label, icon, rows };
}

/** Loan-type calculator block (Tab | <icon> label, then Amount / Rate / tenure / presets / notes / CTAs). */
function parseLoanTypes(element, document) {
  const widget = element.matches('.get__loan') ? element : element.querySelector('.get__loan');
  const buttons = [...widget.querySelectorAll('.get__loan-tabs button')];
  const tabs = buttons.map((b) => loanTypeTab(document, b)).filter(Boolean);
  if (!tabs.length) return false;

  // Widget heading ("Choose Your Loan", "Loan EMI Calculator") -> default content before the block
  const headingEl = widget.querySelector('.get__loan-title h1, .get__loan-title h2, .get__loan-title h3, .get__loan-title');
  if (headingEl && clean(headingEl.textContent)) {
    const h = document.createElement(/^H[1-3]$/.test(headingEl.tagName) ? headingEl.tagName.toLowerCase() : 'h2');
    h.textContent = clean(headingEl.textContent);
    element.before(h);
  }

  const cells = [];
  // The source hides the amount in words on some loan-type widgets (nri-banking): the words
  // span is there but its ::after shows nothing. The block shows the words unless told not to.
  const wordsSpan = widget.querySelector('#rangesliderval-span');
  if (wordsSpan && typeof getComputedStyle === 'function') {
    const after = getComputedStyle(wordsSpan, '::after');
    if (after && (after.content === 'none' || after.display === 'none')) cells.push(pad(['Amount in words', 'no']));
  }
  tabs.forEach(({ label, icon, rows }) => {
    const labelCell = document.createElement('p');
    if (icon) {
      const img = document.createElement('img');
      img.src = absoluteUrl(document, icon.getAttribute('src'));
      img.alt = clean(icon.getAttribute('alt'));
      labelCell.append(img, document.createTextNode(' '));
    }
    labelCell.append(document.createTextNode(label));
    cells.push(pad(['Tab', labelCell]));
    cells.push(...rows);
  });
  const block = WebImporter.Blocks.createBlock(document, { name: 'Calculator Loan Emi', cells });
  element.replaceWith(block);
  return true;
}

/* ---------- parse ---------- */

const TAB_NAMES = { emi: 'EMI', eligibility: 'Eligibility' };

export default function parse(element, { document }) {
  if (element.closest('table')) return;

  // Loan-type tab widget (homepage / nri-banking); the product-page calculators have no .get__loan-tabs
  if (element.querySelector('.get__loan-tabs button') && parseLoanTypes(element, document)) return;

  const json = readJson(element);
  let config = json ? tabsFromJson(document, json) : null;
  if (!config || !config.tabs.length) config = readDom(document, element);

  // Widget-level heading (outside any calculator / tab panel) -> default content before the block
  const outerHeading = [...element.querySelectorAll('.cmp__heading, h1, h2, h3, h4')]
    .find((h) => !h.closest('.calc_comp, [role="tabpanel"], article') && clean(h.textContent));
  if (outerHeading) {
    const h = document.createElement(/^H[1-4]$/.test(outerHeading.tagName) ? outerHeading.tagName.toLowerCase() : 'h2');
    h.textContent = clean(outerHeading.textContent);
    element.before(h);
  }

  if (!config.tabs.length) {
    // Nothing usable: leave a minimal block so the calculator still renders with its defaults
    const block = WebImporter.Blocks.createBlock(document, { name: 'Calculator Loan Emi', cells: [pad(['loan'])] });
    element.replaceWith(block);
    return;
  }

  const cells = [];
  const key = calculatorKey(element, config.tabs.map((t) => t.hint));
  if (key) cells.push(pad([key]));

  const { tabs } = config;
  const withTabRows = tabs.length > 1 || tabs[0].type !== 'emi';

  tabs.forEach((tab) => {
    if (withTabRows) cells.push(pad(['Tab', TAB_NAMES[tab.type]]));
    if (tab.heading) {
      const h3 = document.createElement('h3');
      h3.textContent = tab.heading;
      cells.push(pad([h3]));
    }
    tab.inputs.forEach((row) => cells.push(pad(row)));
    if (tab.type === 'eligibility' && tab.foir) cells.push(pad(['FOIR', tab.foir]));

    const labels = tab.results.map(([, v]) => v).filter(Boolean);
    if (labels.length >= 2) {
      cells.push(pad([labels.map((t) => para(document, t))]));
    } else if (labels.length === 1) {
      const resultKey = tab.results[0][0] || (tab.type === 'eligibility' ? 'Total Eligible Amount' : 'Monthly EMI');
      cells.push(pad([resultKey, labels[0]]));
    }

    if (tab.cta) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = tab.cta.href;
      a.textContent = tab.cta.text;
      p.append(a);
      cells.push(pad([p]));
    }

    const disclaimer = disclaimerParas(document, tab.disclaimer);
    if (disclaimer.length) cells.push(pad([disclaimer]));
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'Calculator Loan Emi', cells });
  element.replaceWith(block);
}
