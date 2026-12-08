/*
 * Calculator (education loan): EMI + Section 80E tax-benefit calculator.
 * Authored rows supply labels, defaults/ranges, CTA and disclaimer;
 * the block builds the inputs and computes the results in the browser.
 */

import {
  amountInWords, buildTicks, createScale, parseTickCells, resolveTicks, tickDots, ticksRowField,
  wordsSetting,
} from '../../scripts/calculator-slider.js';

const TAX_BENEFIT_MONTHS = 96; // Section 80E: interest deduction for up to 8 years

const INPUTS = {
  amount: {
    match: /amount|principal/i,
    label: 'Loan Amount',
    value: 1000000,
    min: 50000,
    max: 10000000,
    step: 10000,
    format: 'currency',
    group: 'loan',
  },
  rate: {
    match: /rate|roi/i,
    label: 'Interest Rate (% p.a.)',
    value: 9.5,
    min: 6,
    max: 16,
    step: 0.05,
    format: 'percent',
    group: 'loan',
  },
  tenure: {
    match: /tenure|years|duration/i,
    label: 'Loan Tenure (Years)',
    value: 10,
    min: 1,
    max: 15,
    step: 1,
    format: 'tenure',
    group: 'loan',
  },
  tax: {
    match: /tax|slab|bracket/i,
    label: 'Income Tax Slab (%)',
    value: 30,
    min: 0,
    max: 30,
    step: 5,
    format: 'percent',
    group: 'tax',
  },
};
// Matching order matters: "tax" before "rate" ("tax rate"), "tenure" before "rate".
const INPUT_ORDER = ['tax', 'tenure', 'amount', 'rate'];
const DISPLAY_ORDER = ['amount', 'rate', 'tenure', 'tax'];

const GROUPS = {
  loan: { match: /loan details/i, label: 'Loan Details' },
  tax: { match: /tax benefit/i, label: 'Tax Benefit' },
};

const RESULTS = {
  emi: { match: /emi|monthly/i, label: 'Monthly EMI' },
  interest: { match: /interest/i, label: 'Total Interest' },
  payable: { match: /payable|total amount/i, label: 'Total Payable' },
  rebate: { match: /rebate|saving|benefit/i, label: 'Tax Rebate' },
  roi: { match: /effective|roi/i, label: 'Effective Loan ROI' },
};
// "Effective Loan ROI" and "Total Interest" overlap with other keys; test specific ones first.
const RESULT_MATCH_ORDER = ['roi', 'emi', 'rebate', 'payable', 'interest'];
const RESULT_ORDER = ['emi', 'interest', 'payable', 'rebate', 'roi'];

let instanceCount = 0;

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

/** Parses "10,00,000", "₹ 9.5 %", "15 years" → number, or NaN. */
function toNumber(value) {
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  return cleaned ? Number.parseFloat(cleaned) : Number.NaN;
}

function matchKey(label, keys, defs) {
  return keys.find((key) => defs[key].match.test(label));
}

/**
 * Reads the authored rows into a config object. Unknown or missing rows fall back to defaults.
 * Supported rows:
 *  - heading / calculator key row (e.g. "education-loan")
 *  - input rows: Label | default | min | max | step
 *  - group rows: "Loan Details" / "Tax Benefit" (single cell, optional)
 *  - results labels: one cell with a paragraph/list item per label
 *  - CTA row: a link on its own
 *  - disclaimer: any remaining text row
 *  - "<input label> ticks | 1L | 10L | 1Cr": tick labels; "Amount in words | no"
 */
function readConfig(block) {
  const config = {
    inputs: Object.fromEntries(Object.entries(INPUTS).map(([k, v]) => [k, { ...v }])),
    groups: Object.fromEntries(Object.entries(GROUPS).map(([k, v]) => [k, { ...v }])),
    results: Object.fromEntries(Object.entries(RESULTS).map(([k, v]) => [k, { ...v }])),
    currency: 'INR',
    locale: 'en-IN',
    title: null,
    type: '',
    cta: null,
    disclaimer: null,
    words: true, // amount in words under the amount box ("Amount in words | no" hides it)
  };

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const rowText = text(row);
    if (!rowText) return;

    // Input / setting rows: Label | value(s)
    if (cells.length >= 2) {
      const label = text(cells[0]);
      if (/^currency$/i.test(label)) {
        config.currency = text(cells[1]).toUpperCase() || config.currency;
        return;
      }
      if (/^locale$/i.test(label)) {
        config.locale = text(cells[1]) || config.locale;
        return;
      }
      const words = wordsSetting(label, text(cells[1]));
      if (words !== null) {
        config.words = words;
        return;
      }
      // "<input label> ticks | 1L | 10L | ... | 1Cr": tick labels of that slider
      const tickField = ticksRowField(label);
      const tickKey = tickField && matchKey(tickField, INPUT_ORDER, INPUTS);
      if (tickKey) {
        config.inputs[tickKey].ticks = parseTickCells(cells.slice(1).map(text));
        return;
      }
      const resultKey = matchKey(label, RESULT_MATCH_ORDER, RESULTS);
      const numbers = cells.slice(1).map((c) => toNumber(text(c)));
      const inputKey = matchKey(label, INPUT_ORDER, INPUTS);
      if (inputKey && numbers.some((n) => !Number.isNaN(n))) {
        const input = config.inputs[inputKey];
        input.label = label;
        ['value', 'min', 'max', 'step'].forEach((prop, i) => {
          if (!Number.isNaN(numbers[i]) && numbers[i] !== undefined) input[prop] = numbers[i];
        });
        if (input.min > input.max) [input.min, input.max] = [input.max, input.min];
        if (input.step <= 0) input.step = INPUTS[inputKey].step;
        input.value = Math.min(input.max, Math.max(input.min, input.value));
        return;
      }
      if (resultKey && text(cells[1])) {
        // key | label form, e.g. "monthly-emi | Monthly EMI"
        config.results[resultKey].label = text(cells[1]);
        return;
      }
    }

    const cell = cells[0] || row;
    const links = [...row.querySelectorAll('a[href]')];
    const linkText = links.map(text).join(' ');

    // CTA: a row holding only link(s)
    if (links.length && linkText === rowText && !config.cta) {
      [config.cta] = links;
      return;
    }

    const heading = cell.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading && !config.title) {
      config.title = heading;
      return;
    }

    // Results labels: several paragraphs / list items in one cell
    const items = [...cell.querySelectorAll(':scope > p, li')].map(text).filter(Boolean);
    if (items.length >= 2 && items.every((t) => t.length < 60)) {
      items.forEach((item, i) => {
        const key = matchKey(item, RESULT_MATCH_ORDER, RESULTS) || RESULT_ORDER[i];
        if (key) config.results[key].label = item.replace(/\s*:\s*$/, '');
      });
      return;
    }

    // Group label rows
    const groupKey = Object.keys(GROUPS).find((key) => GROUPS[key].match.test(rowText));
    if (groupKey && rowText.length < 40) {
      config.groups[groupKey].label = rowText;
      return;
    }

    // Calculator key, e.g. "education-loan"
    if (!config.type && /^[a-z0-9-]+$/i.test(rowText) && rowText.length < 40) {
      config.type = rowText.toLowerCase();
      return;
    }

    if (!config.disclaimer) config.disclaimer = cell;
  });

  return config;
}

/** Standard EMI: P*r*(1+r)^n / ((1+r)^n - 1), r = monthly rate, n = months. */
export function calculate({
  amount, rate, tenure, tax,
}) {
  const principal = Math.max(0, amount);
  const months = Math.max(1, Math.round(tenure * 12));
  const r = rate / 12 / 100;
  const emi = r === 0
    ? principal / months
    : (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1);
  const totalPayable = emi * months;
  const totalInterest = totalPayable - principal;

  // Interest paid in the first 8 years (Section 80E deduction window)
  let balance = principal;
  let deductibleInterest = 0;
  for (let m = 0; m < Math.min(months, TAX_BENEFIT_MONTHS); m += 1) {
    const interest = balance * r;
    deductibleInterest += interest;
    balance -= emi - interest;
  }
  const taxRebate = deductibleInterest * (Math.max(0, tax) / 100);
  const effectiveRoi = totalInterest > 0.01
    ? rate * ((totalInterest - taxRebate) / totalInterest)
    : 0;

  return {
    emi, totalInterest, totalPayable, taxRebate, effectiveRoi,
  };
}

function createInput(key, def, id, fmt) {
  const field = document.createElement('div');
  field.className = `calculator-edu-loan-field calculator-edu-loan-field-${key}`;

  const label = document.createElement('label');
  label.className = 'calculator-edu-loan-label';
  label.htmlFor = `${id}-${key}`;
  label.textContent = def.label;

  const controls = document.createElement('div');
  controls.className = 'calculator-edu-loan-controls';

  let control;
  if (key === 'tax') {
    control = document.createElement('select');
    for (let v = def.min; v <= def.max + 1e-9; v += def.step) {
      const option = document.createElement('option');
      const rounded = Math.round(v * 100) / 100;
      option.value = rounded;
      option.textContent = `${rounded}%`;
      control.append(option);
    }
    control.value = String(def.value);
    if (control.value === '') control.selectedIndex = control.options.length - 1;
    control.id = `${id}-${key}`;
    control.className = 'calculator-edu-loan-select';
    controls.append(control);
  } else {
    // Authored ticks with a position ("1Cr (70%)") make the track uneven (0..1000 positions)
    const scale = createScale(def.min, def.max, def.ticks || []);
    const mapped = scale.piecewise;
    const clamp = (v) => Math.min(def.max, Math.max(def.min, v));
    const snap = (v) => clamp(Math.round(v / def.step) * def.step);
    const toRange = (v) => (mapped ? Math.round(scale.toPos(v) * 1000) : v);
    const fromRange = (r) => (mapped ? snap(scale.fromPos(r / 1000)) : r);

    const number = document.createElement('input');
    number.type = 'text';
    number.inputMode = 'decimal';
    number.autocomplete = 'off';
    number.id = `${id}-${key}`;
    number.className = 'calculator-edu-loan-number';
    const range = document.createElement('input');
    range.type = 'range';
    range.className = 'calculator-edu-loan-range';
    range.setAttribute('aria-label', def.label);
    range.min = mapped ? 0 : def.min;
    range.max = mapped ? 1000 : def.max;
    range.step = mapped ? 1 : def.step;
    range.value = toRange(def.value);

    // Value box text as on the source calculators: Indian grouping, "9.5%", "10 Years"
    const show = (v) => {
      if (def.format === 'currency') number.value = fmt.grouped.format(v);
      else if (def.format === 'percent') number.value = `${Number(v.toFixed(2))}%`;
      else if (def.format === 'tenure') number.value = `${v} ${v === 1 ? 'Year' : 'Years'}`;
      else number.value = String(v);
    };
    show(def.value);
    controls.append(number, range);

    number.addEventListener('input', () => {
      const v = toNumber(number.value);
      if (!Number.isNaN(v)) range.value = toRange(v);
    });
    range.addEventListener('input', () => show(fromRange(toNumber(range.value))));
    number.addEventListener('change', () => {
      const v = toNumber(number.value);
      const clamped = Number.isNaN(v) ? def.value : clamp(v);
      range.value = toRange(clamped);
      show(clamped);
    });
    control = number;

    // Tick labels under the track (clickable): authored row, else derived from min / max
    const tickList = resolveTicks({
      min: def.min,
      max: def.max,
      authored: def.ticks,
      format: def.format,
      whole: Number.isInteger(def.step) && Number.isInteger(def.min),
      scale,
    });
    range.style.setProperty('--calculator-edu-loan-dots', tickDots(tickList));
    const ticks = buildTicks('calculator-edu-loan', tickList, (v) => {
      number.value = String(v);
      number.dispatchEvent(new Event('change', { bubbles: true }));
    });
    controls.append(ticks);

    // Amount in words under the amount box (source #rangesliderval-span::after)
    let words = null;
    if (def.format === 'currency' && fmt.words) {
      words = document.createElement('p');
      words.className = 'calculator-edu-loan-words';
      words.id = `${id}-${key}-words`;
      number.setAttribute('aria-describedby', words.id);
      controls.append(words);
    }

    // Styling hook: orange track fill up to the thumb (--calculator-edu-loan-fill)
    const refresh = () => {
      const typed = toNumber(number.value);
      const value = Number.isNaN(typed) ? def.value : clamp(typed);
      range.style.setProperty('--calculator-edu-loan-fill', `${scale.toPos(value) * 100}%`);
      if (words) words.textContent = amountInWords(Number.isNaN(typed) ? value : typed);
    };
    field.addEventListener('input', refresh);
    field.addEventListener('change', refresh);
    refresh();
  }

  field.append(label, controls);
  return { field, control };
}

function createResult(key, def, primary) {
  const item = document.createElement('div');
  item.className = `calculator-edu-loan-result calculator-edu-loan-result-${key}`;
  if (primary) item.classList.add('calculator-edu-loan-result-primary');
  const label = document.createElement(primary ? 'p' : 'dt');
  label.className = 'calculator-edu-loan-result-label';
  label.textContent = def.label;
  const value = document.createElement(primary ? 'p' : 'dd');
  value.className = 'calculator-edu-loan-result-value';
  item.append(label, value);
  return { item, value };
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  instanceCount += 1;
  const id = `calculator-edu-loan-${instanceCount}`;
  const config = readConfig(block);
  if (config.type) block.dataset.type = config.type;

  const currency = new Intl.NumberFormat(config.locale, {
    style: 'currency', currency: config.currency, maximumFractionDigits: 0,
  });
  const fmt = {
    grouped: new Intl.NumberFormat(config.locale, { maximumFractionDigits: 2 }),
    words: config.words,
  };

  // Inputs
  const form = document.createElement('form');
  form.className = 'calculator-edu-loan-form';
  form.addEventListener('submit', (e) => e.preventDefault());
  const controls = {};
  const fieldsets = {};
  Object.entries(config.groups).forEach(([key, group]) => {
    const fieldset = document.createElement('fieldset');
    fieldset.className = `calculator-edu-loan-group calculator-edu-loan-group-${key}`;
    const legend = document.createElement('legend');
    legend.textContent = group.label;
    fieldset.append(legend);
    fieldsets[key] = fieldset;
    form.append(fieldset);
  });
  DISPLAY_ORDER.forEach((key) => {
    const def = config.inputs[key];
    const { field, control } = createInput(key, def, id, fmt);
    fieldsets[def.group].append(field);
    controls[key] = control;
  });

  // Results
  const results = document.createElement('div');
  results.className = 'calculator-edu-loan-results';
  results.setAttribute('aria-live', 'polite');
  const values = {};
  const primary = createResult('emi', config.results.emi, true);
  values.emi = primary.value;
  results.append(primary.item);
  const list = document.createElement('dl');
  list.className = 'calculator-edu-loan-result-list';
  RESULT_ORDER.slice(1).forEach((key) => {
    const { item, value } = createResult(key, config.results[key], false);
    values[key] = value;
    list.append(item);
  });
  results.append(list);

  if (config.cta) {
    const cta = document.createElement('p');
    cta.className = 'calculator-edu-loan-cta';
    config.cta.classList.add('button');
    cta.append(config.cta);
    results.append(cta);
  }

  const update = () => {
    const read = (key) => {
      const v = toNumber(controls[key].value);
      return Number.isNaN(v) ? config.inputs[key].value : v;
    };
    const out = calculate({
      amount: read('amount'), rate: read('rate'), tenure: read('tenure'), tax: read('tax'),
    });
    values.emi.textContent = currency.format(out.emi);
    values.interest.textContent = currency.format(out.totalInterest);
    values.payable.textContent = currency.format(out.totalPayable);
    values.rebate.textContent = currency.format(out.taxRebate);
    values.roi.textContent = `${out.effectiveRoi.toFixed(2)}%`;
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);

  const body = document.createElement('div');
  body.className = 'calculator-edu-loan-body';
  body.append(form, results);

  const children = [];
  if (config.title) {
    const header = document.createElement('div');
    header.className = 'calculator-edu-loan-header';
    header.append(config.title);
    children.push(header);
  }
  children.push(body);
  if (config.disclaimer) {
    const disclaimer = document.createElement('div');
    disclaimer.className = 'calculator-edu-loan-disclaimer';
    disclaimer.append(...config.disclaimer.childNodes);
    children.push(disclaimer);
  }
  block.replaceChildren(...children);
  update();
}
