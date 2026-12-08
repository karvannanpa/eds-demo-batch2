/*
 * Calculator (FD): working fixed-deposit and savings-account interest calculator.
 * Authored rows supply labels, defaults/ranges, rate slabs, CTA and disclaimer
 * (same row model as calculator-loan-emi / calculator-edu-loan); the block builds
 * the inputs and computes the results in the browser.
 *
 *  - fixed-deposit (default): quarterly compounding, M = P * (1 + r/4)^(4t);
 *    Monthly / Quarterly payout options pay the interest out instead.
 *    Senior Citizen adds the slab's senior rate or the authored premium (default 0.50%).
 *  - savings-account (type row "savings"): simple interest on the balance, I = P * r * t.
 */

import {
  amountInWords, buildTicks, createScale, parseTickCells, resolveTicks, tickDots, ticksRowField,
} from '../../scripts/calculator-slider.js';

export { amountInWords };

const DEFAULT_PREMIUM = 0.5;
const DAYS_IN_YEAR = 365;

const TYPES = {
  fd: {
    amount: {
      label: 'Amount to be saved', value: 500000, min: 10000, max: 5000000000, step: 1,
    },
    rate: {
      label: 'Interest Rate (% p.a.)', value: 6.6, min: 2.5, max: 9, step: 0.05,
    },
    tenure: {
      label: 'Deposit Tenure', years: 3, months: 0, days: 1, maxYears: 10, minDays: 7,
    },
    results: {
      maturity: 'Maturity Amount',
      principal: 'Principal Amount',
      interest: 'Total Interest',
      rate: 'Interest Rate',
      yield: 'Effective yield',
      date: 'Maturity Date',
      duration: 'Duration',
      payout: 'Interest Payout',
    },
  },
  savings: {
    amount: {
      label: 'Amount', value: 100000, min: 10000, max: 100000000, step: 10000,
    },
    rate: {
      label: 'Interest Rate (% p.a.)', value: 2.5, min: 0, max: 10, step: 0.05,
    },
    tenure: {
      label: 'Duration', years: 1, months: 0, days: 0, maxYears: 5, minDays: 1,
    },
    results: {
      maturity: 'Total Balance',
      principal: 'Principal Amount',
      interest: 'Interest Earned',
      rate: 'Interest Rate',
      yield: 'Effective yield',
      date: 'Maturity Date',
      duration: 'Duration',
      payout: 'Interest Payout',
    },
  },
};

/** Result label matchers, tested in order ("Maturity Date" before "Maturity Amount"). */
const RESULT_MATCHERS = [
  ['yield', /yield/i],
  ['date', /date/i],
  ['rate', /interest rate|rate of interest|^rate/i],
  ['payout', /payout/i],
  ['maturity', /maturity|balance|total amount/i],
  ['principal', /principal|invested|deposit amount/i],
  ['interest', /interest|earned/i],
  ['duration', /duration|tenure|period/i],
];

let instanceCount = 0;

const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

/** Parses "10,00,000", "6.55 %", "₹ 5L", "1Cr" → number, or NaN. */
export function toNumber(value) {
  const str = String(value).trim();
  const match = str.match(/(-?[\d,]*\.?\d+)\s*(k|l|lac|lakh|lakhs|cr|crore|crores)?\b/i);
  if (!match) return Number.NaN;
  const n = Number.parseFloat(match[1].replace(/,/g, ''));
  const unit = (match[2] || '').toLowerCase();
  if (unit === 'k') return n * 1e3;
  if (unit.startsWith('l')) return n * 1e5;
  if (unit.startsWith('cr')) return n * 1e7;
  return n;
}

const resultKey = (label) => (RESULT_MATCHERS.find(([, re]) => re.test(label)) || [])[0];

/** "2Y 1D" → { years: 2, months: 0, days: 1, total: 731 } */
function parseDuration(str) {
  const d = { years: 0, months: 0, days: 0 };
  let found = false;
  [...String(str).matchAll(/(\d+)\s*(y|m|d)/gi)].forEach(([, n, unit]) => {
    found = true;
    const key = { y: 'years', m: 'months', d: 'days' }[unit.toLowerCase()];
    d[key] += Number(n);
  });
  if (!found) return null;
  return { ...d, total: d.years * DAYS_IN_YEAR + d.months * 30 + d.days };
}

/** "2Y 1D to 3Y" → { min: 731, max: 1095, upper: {years: 3, ...} }; "all" → any tenure. */
function parseSlab(label) {
  if (/^(all|any)$/i.test(label.trim())) return { min: 0, max: Infinity, upper: null };
  const parts = label.split(/\s+(?:to|-|–)\s+/i);
  const lower = parts.length > 1 ? parseDuration(parts[0]) : null;
  const upper = parseDuration(parts[parts.length - 1]);
  if (!upper) return { min: 0, max: Infinity, upper: null };
  return { min: lower ? lower.total : 0, max: upper.total, upper };
}

/** Total tenure in years and days, from years / months / days. */
export function tenureOf({ years = 0, months = 0, days = 0 }) {
  const totalDays = years * DAYS_IN_YEAR + months * 30 + days;
  return { t: years + months / 12 + days / DAYS_IN_YEAR, totalDays };
}

/**
 * FD maturity. payout: 'maturity' (quarterly compounding, reinvested),
 * 'monthly' or 'quarterly' (interest paid out, principal returned at maturity).
 */
export function calculateFd({
  amount, rate, t, payout = 'maturity',
}) {
  const p = Math.max(0, amount);
  const r = Math.max(0, rate) / 100;
  const years = Math.max(0, t);
  if (payout === 'monthly') {
    const perPeriod = p * ((1 + r / 4) ** (1 / 3) - 1);
    const interest = perPeriod * years * 12;
    return {
      maturity: p, interest, perPeriod, yield: years ? (interest / p / years) * 100 : 0,
    };
  }
  if (payout === 'quarterly') {
    const perPeriod = (p * r) / 4;
    const interest = p * r * years;
    return {
      maturity: p, interest, perPeriod, yield: years ? (interest / p / years) * 100 : 0,
    };
  }
  const maturity = p * (1 + r / 4) ** (4 * years);
  const interest = maturity - p;
  return {
    maturity, interest, perPeriod: 0, yield: years && p ? (interest / p / years) * 100 : 0,
  };
}

/** Savings account: simple interest on the balance. */
export function calculateSavings({ amount, rate, t }) {
  const p = Math.max(0, amount);
  const interest = p * (Math.max(0, rate) / 100) * Math.max(0, t);
  return {
    maturity: p + interest, interest, perPeriod: 0, yield: rate,
  };
}

const sameLabel = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Customer labels containing "senior" get the senior rate / premium. */
const isSeniorLabel = (label) => /senior/i.test(label || '');

const payoutKey = (label) => {
  if (/month/i.test(label)) return 'monthly';
  if (/quarter/i.test(label)) return 'quarterly';
  return 'maturity';
};

function readConfig(block) {
  const config = {
    kind: 'fd',
    type: '',
    currency: 'INR',
    locale: 'en-IN',
    title: null,
    customers: null,
    premium: DEFAULT_PREMIUM,
    amount: null,
    presets: [],
    payouts: null,
    payoutLabel: 'Interest Payout',
    tenure: null,
    rate: null,
    slabs: [],
    slabsLabel: 'Find the best interest rates and duration',
    results: {},
    ctas: [],
    notes: null,
    disclaimer: [],
    maturityDate: null, // { label } from an optional "Maturity date | <label>" row
    amountWords: false, // optional "Amount in words | yes" row
    amountTicks: null, // optional "Amount ticks | 10K | 25L | 1Cr (70%) | 500Cr" row
    rateTicks: null, // optional "Rate ticks | 0% | 5% | 10%" row (interest rate slider)
  };

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const rowText = text(row);
    if (!rowText) return;
    const label = text(cells[0]);
    const values = cells.slice(1).map(text);
    const numbers = values.map(toNumber);

    if (cells.length >= 2) {
      if (/^currency$/i.test(label)) {
        config.currency = values[0].toUpperCase() || config.currency;
        return;
      }
      if (/^locale$/i.test(label)) {
        config.locale = values[0] || config.locale;
        return;
      }
      // optional fields; checked before the result-label and amount rows they resemble
      const tickField = ticksRowField(label);
      if (tickField !== null) {
        const key = /rate|roi|interest/i.test(tickField) ? 'rateTicks' : 'amountTicks';
        config[key] = parseTickCells(values);
        return;
      }
      if (/^(fd\s+)?maturity\s+date$/i.test(label)) {
        config.maturityDate = { label: values[0] || 'FD maturity date' };
        return;
      }
      if (/^amount\s+in\s+words$/i.test(label)) {
        config.amountWords = /^(yes|true|on|show|1)$/i.test(values[0]);
        return;
      }
      if (/^(type|calculator)$/i.test(label)) {
        config.type = values[0].toLowerCase();
        return;
      }
      if (/premium/i.test(label)) {
        if (!Number.isNaN(numbers[0])) [config.premium] = numbers;
        return;
      }
      if (/preset/i.test(label)) {
        config.presets = values.filter(Boolean)
          .map((v) => ({ label: v, value: toNumber(v) }))
          .filter((p) => !Number.isNaN(p.value));
        return;
      }
      if (/^customer|citizen/i.test(label)) {
        // Any labels (General / Senior Citizen, Callable FD / Non-Callable FD, ...)
        config.customers = values.filter(Boolean);
        return;
      }
      if (/payout/i.test(label)) {
        config.payoutLabel = label;
        config.payouts = [...new Set(values.filter(Boolean))];
        return;
      }
      const isSlab = (v) => !!v && (!!parseDuration(v) || /^(all|any)$/i.test(v));
      if (/^(rates?|slabs?)$/i.test(label) && (isSlab(values[0]) || isSlab(values[1]))) {
        // "Rate | <customer> | <slab> | <rate> | Highest": slab of one customer only
        const customerName = isSlab(values[0]) ? null : values[0];
        const cellsAfter = customerName ? values.slice(1) : values;
        const rates = cellsAfter.slice(1).map(toNumber).filter((n) => !Number.isNaN(n));
        if (!rates.length) return;
        config.slabs.push({
          label: cellsAfter[0],
          general: rates[0],
          senior: rates[1],
          // rate per customer column (blank cells are NaN), for labels other than Senior
          rates: cellsAfter.slice(1).map(toNumber),
          customer: customerName,
          highest: cellsAfter.some((v) => /highest/i.test(v)),
          ...parseSlab(cellsAfter[0]),
        });
        return;
      }
      if (/slab|best interest/i.test(label) && !values.join('')) {
        config.slabsLabel = label;
        return;
      }
      if (/tenure|duration|period/i.test(label) && numbers.some((n) => !Number.isNaN(n))) {
        config.tenure = {
          label,
          years: numbers[0],
          months: numbers[1],
          days: numbers[2],
        };
        return;
      }
      if (/rate|roi|interest/i.test(label) && !Number.isNaN(numbers[0])) {
        config.rate = { label, numbers };
        return;
      }
      if (/amount|deposit|principal|balance|saved|invest/i.test(label) && !Number.isNaN(numbers[0])) {
        config.amount = { label, numbers };
        return;
      }
      const key = resultKey(label);
      if (key && values[0]) {
        [config.results[key]] = values;
        return;
      }
    }

    const cell = cells[0] || row;
    const links = [...row.querySelectorAll('a[href]')];
    // CTA row: only links (one per paragraph or space-separated)
    const squash = (s) => s.replace(/\s+/g, '');
    if (links.length && squash(links.map(text).join('')) === squash(rowText)) {
      config.ctas.push(...links);
      return;
    }

    const heading = cell.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading && !config.title) {
      config.title = heading;
      return;
    }

    const items = [...cell.querySelectorAll(':scope > p, li')].map(text).filter(Boolean);
    if (items.length >= 2 && items.every((t) => t.length < 60)) {
      const keys = items.map((item) => resultKey(item.replace(/\s*:\s*$/, '')));
      if (keys.filter(Boolean).length >= 2) {
        items.forEach((item, i) => {
          if (keys[i]) config.results[keys[i]] = item.replace(/\s*:\s*$/, '');
        });
      } else if (!config.notes) {
        config.notes = items;
      }
      return;
    }

    if (!config.type && /^[a-z0-9-]+$/i.test(rowText) && rowText.length < 40) {
      config.type = rowText.toLowerCase();
      return;
    }

    config.disclaimer.push(cell);
  });

  if (/saving/.test(config.type)) config.kind = 'savings';
  const defs = TYPES[config.kind];

  const range = (def, authored) => {
    const out = { ...def };
    if (authored) {
      out.label = authored.label;
      ['value', 'min', 'max', 'step'].forEach((prop, i) => {
        const n = authored.numbers[i];
        if (n !== undefined && !Number.isNaN(n)) out[prop] = n;
      });
    }
    if (out.min > out.max) [out.min, out.max] = [out.max, out.min];
    if (!(out.step > 0)) out.step = def.step;
    out.value = Math.min(out.max, Math.max(out.min, out.value));
    return out;
  };
  config.amount = range(defs.amount, config.amount);

  // A single "all" slab (savings) just sets the rate
  const allSlab = config.slabs.find((s) => s.max === Infinity);
  const rateDef = { ...defs.rate };
  // slabs of the first customer: untagged slabs, or slabs tagged with its label
  const firstCustomer = (config.customers || [])[0];
  const tagged = config.slabs.filter((s) => s.customer && sameLabel(s.customer, firstCustomer));
  const firstSlabs = tagged.length ? tagged : config.slabs.filter((s) => !s.customer);
  if (allSlab) rateDef.value = allSlab.general;
  else if (firstSlabs.length) {
    rateDef.value = (firstSlabs.find((s) => s.highest) || firstSlabs[0]).general;
  }
  config.rate = range(rateDef, config.rate);
  config.slabs = config.slabs.filter((s) => s.max !== Infinity);

  const tenure = { ...defs.tenure };
  if (config.tenure) {
    tenure.label = config.tenure.label;
    ['years', 'months', 'days'].forEach((k) => {
      if (!Number.isNaN(config.tenure[k]) && config.tenure[k] !== undefined) {
        tenure[k] = config.tenure[k];
      }
    });
  }
  config.tenure = tenure;
  config.results = { ...defs.results, ...config.results };
  if (config.kind === 'fd' && !config.customers) config.customers = ['General', 'Senior Citizen'];
  if (config.kind === 'savings') config.payouts = null;
  return config;
}

/* ---------- UI builders ---------- */

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

/** Pill radio group (Customer type, Interest payout). */
function radioGroup(name, legend, options, showLegend) {
  const fieldset = el('fieldset', `calculator-fd-choice calculator-fd-choice-${name.split('-').pop()}`);
  const leg = el('legend', 'calculator-fd-label', legend);
  if (!showLegend) leg.classList.add('calculator-fd-sr-only');
  fieldset.append(leg);
  const list = el('div', 'calculator-fd-pills');
  options.forEach((option, i) => {
    const id = `${name}-${i}`;
    const input = el('input', 'calculator-fd-pill-input');
    input.type = 'radio';
    input.name = name;
    input.id = id;
    input.value = String(i);
    input.checked = i === 0;
    const label = el('label', 'calculator-fd-pill', option);
    label.htmlFor = id;
    list.append(input, label);
  });
  fieldset.append(list);
  const selected = () => Number(fieldset.querySelector('input:checked')?.value || 0);
  return { node: fieldset, selected };
}

function amountField(def, presets, id, fmt, showWords = false, authoredTicks = null) {
  const field = el('div', 'calculator-fd-field calculator-fd-field-amount');
  const label = el('label', 'calculator-fd-label', def.label);
  label.htmlFor = `${id}-amount`;
  const number = el('input', 'calculator-fd-number');
  number.type = 'text';
  number.inputMode = 'numeric';
  number.autocomplete = 'off';
  number.id = `${id}-amount`;

  // Scale: authored ticks ("Amount ticks" row) set it, as on the source (10K..1Cr on the first
  // 70% of the track, 1Cr..500Cr on the rest); without them wide ranges (10,000 to 500 Cr) use a
  // logarithmic slider and narrower ones a linear one (as before).
  const ticked = !!(authoredTicks && authoredTicks.length);
  const scale = createScale(def.min, def.max, ticked ? authoredTicks : []);
  const log = !ticked && def.min > 0 && def.max / def.min >= 100;
  const mapped = log || scale.piecewise;
  const range = el('input', 'calculator-fd-range');
  range.type = 'range';
  range.setAttribute('aria-label', def.label);
  range.min = mapped ? 0 : def.min;
  range.max = mapped ? 1000 : def.max;
  range.step = mapped ? 1 : def.step;
  const toPos = (v) => {
    if (log) return (Math.log(v / def.min) / Math.log(def.max / def.min)) * 1000;
    return mapped ? scale.toPos(v) * 1000 : v;
  };
  const fromPos = (pos) => {
    let raw = pos;
    if (log) raw = def.min * (def.max / def.min) ** (pos / 1000);
    else if (mapped) raw = scale.fromPos(pos / 1000);
    const stepped = Math.round(raw / def.step) * def.step;
    return Math.min(def.max, Math.max(def.min, stepped));
  };

  let { value } = def;
  const chips = [];
  // optional "Amount in words" line under the amount box (source #rangesliderval-span::after)
  let words = null;
  if (showWords) {
    words = el('p', 'calculator-fd-amount-words');
    words.id = `${id}-amount-words`;
    number.setAttribute('aria-describedby', words.id);
  }
  const syncWords = () => {
    if (words) words.textContent = amountInWords(value);
  };
  const sync = (fromRange) => {
    syncWords();
    number.value = fmt.grouped.format(value);
    if (!fromRange) range.value = toPos(value);
    const pct = ((toNumber(range.value) - range.min) / (range.max - range.min || 1)) * 100;
    range.style.setProperty('--calculator-fd-fill', `${Math.min(100, Math.max(0, pct))}%`);
    chips.forEach((chip) => chip.setAttribute('aria-pressed', String(Number(chip.value) === value)));
  };
  const clamp = (v) => Math.min(def.max, Math.max(def.min, v));

  number.addEventListener('change', () => {
    const v = toNumber(number.value);
    value = Number.isNaN(v) ? def.value : clamp(v);
    sync();
  });
  number.addEventListener('input', () => {
    const v = toNumber(number.value);
    if (!Number.isNaN(v)) value = clamp(v);
    syncWords();
  });
  range.addEventListener('input', () => {
    value = fromPos(toNumber(range.value));
    sync(true);
  });

  const head = el('div', 'calculator-fd-field-head');
  head.append(label, number);
  field.append(head);
  if (words) field.append(words);
  field.append(range);

  // Tick labels under the track (clickable, source .line-container .point): the authored ones,
  // else regular ticks on a linear slider; a logarithmic slider keeps its min / max labels.
  if (log) {
    const bounds = el('div', 'calculator-fd-bounds');
    bounds.setAttribute('aria-hidden', 'true');
    bounds.append(el('span', '', fmt.short(def.min)), el('span', '', fmt.short(def.max)));
    field.append(bounds);
  } else {
    const tickList = resolveTicks({
      min: def.min, max: def.max, authored: authoredTicks, format: 'currency', scale,
    });
    range.style.setProperty('--calculator-fd-dots', tickDots(tickList));
    field.append(buildTicks('calculator-fd', tickList, (v) => {
      value = clamp(v);
      sync();
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }));
  }

  if (presets.length) {
    const list = el('div', 'calculator-fd-presets');
    presets.forEach((preset) => {
      const chip = el('button', 'calculator-fd-preset', preset.label);
      chip.type = 'button';
      chip.value = String(clamp(preset.value));
      chip.setAttribute('aria-label', fmt.currency.format(clamp(preset.value)));
      chip.addEventListener('click', () => {
        value = clamp(preset.value);
        sync();
        field.dispatchEvent(new Event('input', { bubbles: true }));
      });
      chips.push(chip);
      list.append(chip);
    });
    field.append(list);
  }
  sync();
  return { node: field, read: () => value };
}

function rateField(def, id, authoredTicks = null) {
  const field = el('div', 'calculator-fd-field calculator-fd-field-rate');
  const head = el('div', 'calculator-fd-field-head');
  const label = el('label', 'calculator-fd-label', def.label);
  label.htmlFor = `${id}-rate`;
  const number = el('input', 'calculator-fd-number');
  number.type = 'text';
  number.inputMode = 'decimal';
  number.autocomplete = 'off';
  number.id = `${id}-rate`;
  const range = el('input', 'calculator-fd-range');
  range.type = 'range';
  range.min = def.min;
  range.max = def.max;
  range.step = def.step;
  range.setAttribute('aria-label', def.label);
  let { value } = def;
  const clamp = (v) => Math.min(def.max, Math.max(def.min, v));
  const sync = () => {
    number.value = `${Number(value.toFixed(2))}%`;
    range.value = value;
    const pct = ((value - def.min) / (def.max - def.min || 1)) * 100;
    range.style.setProperty('--calculator-fd-fill', `${pct}%`);
  };
  number.addEventListener('change', () => {
    const v = toNumber(number.value);
    value = Number.isNaN(v) ? def.value : clamp(v);
    sync();
  });
  number.addEventListener('input', () => {
    const v = toNumber(number.value);
    if (!Number.isNaN(v)) value = clamp(v);
  });
  range.addEventListener('input', () => {
    value = toNumber(range.value);
    sync();
  });
  head.append(label, number);
  const scale = createScale(def.min, def.max);
  const tickList = resolveTicks({
    min: def.min, max: def.max, authored: authoredTicks, format: 'percent', scale,
  });
  range.style.setProperty('--calculator-fd-dots', tickDots(tickList));
  const ticks = buildTicks('calculator-fd', tickList, (v) => {
    value = clamp(v);
    sync();
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  field.append(head, range, ticks);
  sync();
  return {
    node: field,
    read: () => value,
    set: (v) => {
      value = clamp(v);
      sync();
    },
  };
}

function tenureField(def, id) {
  const fieldset = el('fieldset', 'calculator-fd-field calculator-fd-field-tenure');
  fieldset.append(el('legend', 'calculator-fd-label', def.label));
  const wrap = el('div', 'calculator-fd-tenure');
  const limits = { years: def.maxYears, months: 11, days: 30 };
  const inputs = {};
  ['years', 'months', 'days'].forEach((key) => {
    const part = el('div', `calculator-fd-tenure-part calculator-fd-tenure-${key}`);
    const input = el('input', 'calculator-fd-number');
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = 0;
    input.max = limits[key];
    input.step = 1;
    input.id = `${id}-${key}`;
    input.value = Math.min(limits[key], Math.max(0, Math.round(def[key] || 0)));
    const label = el('label', 'calculator-fd-tenure-label', key[0].toUpperCase() + key.slice(1));
    label.htmlFor = input.id;
    input.addEventListener('change', () => {
      const v = Math.round(toNumber(input.value));
      input.value = Number.isNaN(v) ? 0 : Math.min(limits[key], Math.max(0, v));
    });
    part.append(input, label);
    wrap.append(part);
    inputs[key] = input;
  });
  fieldset.append(wrap);
  const read = () => Object.fromEntries(Object.entries(inputs).map(([k, input]) => {
    const v = Math.round(toNumber(input.value));
    return [k, Number.isNaN(v) ? 0 : Math.min(limits[k], Math.max(0, v))];
  }));
  const set = (d) => {
    // Normalise e.g. 15M into 1Y 3M
    const months = (d.years || 0) * 12 + (d.months || 0);
    inputs.years.value = Math.min(limits.years, Math.floor(months / 12));
    inputs.months.value = months % 12;
    inputs.days.value = Math.min(limits.days, d.days || 0);
  };
  return { node: fieldset, read, set };
}

/** Date `years` / `months` / `days` after `from` (same arithmetic as the Maturity Date result). */
export function addTenure(from, { years = 0, months = 0, days = 0 }) {
  const date = new Date(from.getTime());
  date.setFullYear(from.getFullYear() + years, from.getMonth() + months, from.getDate() + days);
  return date;
}

/** Years / months / days from `from` to `to` (inverse of addTenure, at day precision). */
export function tenureBetween(from, to) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  if (end <= start) return { years: 0, months: 0, days: 0 };
  let months = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
  while (months > 0 && addTenure(start, { months }) > end) months -= 1;
  const anchor = addTenure(start, { months });
  const days = Math.round((end - anchor) / 864e5);
  return { years: Math.floor(months / 12), months: months % 12, days };
}

const isoDate = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()]
  .map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');

/** Optional FD maturity date (native date picker), shown after an OR next to the tenure. */
function maturityDateField(def, label, id) {
  const field = el('div', 'calculator-fd-field calculator-fd-field-date');
  const lab = el('label', 'calculator-fd-label', label);
  const input = el('input', 'calculator-fd-number calculator-fd-date');
  input.type = 'date';
  input.id = `${id}-maturity-date`;
  lab.htmlFor = input.id;
  const today = new Date();
  input.min = isoDate(addTenure(today, { days: 1 }));
  input.max = isoDate(addTenure(today, { years: def.maxYears }));
  field.append(lab, input);
  return {
    node: field,
    input,
    /** Picked date as a tenure from today, or null when empty / invalid. */
    read: () => {
      const [y, m, d] = (input.value || '').split('-').map(Number);
      if (!y || !m || !d) return null;
      return tenureBetween(new Date(), new Date(y, m - 1, d));
    },
    set: (date) => {
      input.value = isoDate(date);
    },
  };
}

/** Slabs shown for customer `index`: its own tagged slabs, else the untagged ones. */
function slabsFor(config, index) {
  const name = (config.customers || [])[index];
  const own = config.slabs.filter((s) => s.customer && sameLabel(s.customer, name));
  return own.length ? own : config.slabs.filter((s) => !s.customer);
}

/** Rate of a slab for a non-senior customer: its column, else the first rate. */
function rateFor(slab, index) {
  if (slab.customer || !index) return slab.general;
  const value = slab.rates ? slab.rates[index] : Number.NaN;
  return value === undefined || Number.isNaN(value) ? slab.general : value;
}

function slabCards(config, fmtRate) {
  const wrap = el('div', 'calculator-fd-slabs');
  wrap.append(el('p', 'calculator-fd-label', config.slabsLabel));
  const list = el('div', 'calculator-fd-slab-list');
  const cards = config.slabs.map((slab) => {
    const card = el('button', 'calculator-fd-slab');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');
    if (slab.highest) {
      card.classList.add('calculator-fd-slab-highest');
      card.append(el('span', 'calculator-fd-slab-badge', 'Highest'));
    }
    const rate = el('span', 'calculator-fd-slab-rate');
    card.append(rate, el('span', 'calculator-fd-slab-tenure', `For Tenure of ${slab.label}`));
    list.append(card);
    return { card, rate, slab };
  });
  wrap.append(list);
  const render = (index, senior, active) => {
    const visible = slabsFor(config, index);
    cards.forEach(({ card, rate, slab }) => {
      const value = senior ? (slab.senior ?? slab.general + config.premium) : rateFor(slab, index);
      rate.textContent = fmtRate(value);
      card.setAttribute('aria-pressed', String(slab === active));
      card.hidden = !visible.includes(slab);
    });
  };
  return { node: wrap, cards, render };
}

/* ---------- decorate ---------- */

/**
 * @param {Element} block
 */
export default function decorate(block) {
  instanceCount += 1;
  const id = `calculator-fd-${instanceCount}`;
  const config = readConfig(block);
  block.dataset.type = config.type || (config.kind === 'savings' ? 'savings-account' : 'fixed-deposit');
  block.classList.add(`calculator-fd-${config.kind}`);

  const currency = new Intl.NumberFormat(config.locale, {
    style: 'currency', currency: config.currency, maximumFractionDigits: 0,
  });
  const grouped = new Intl.NumberFormat(config.locale, { maximumFractionDigits: 0 });
  const fmt = {
    currency,
    grouped,
    short: (v) => {
      if (v >= 1e7) return `${Number((v / 1e7).toFixed(2))}Cr`;
      if (v >= 1e5) return `${Number((v / 1e5).toFixed(2))}L`;
      if (v >= 1e3) return `${Number((v / 1e3).toFixed(2))}K`;
      return `${v}`;
    },
  };
  const fmtRate = (v) => `${v.toFixed(2)}%`;

  const form = el('form', 'calculator-fd-form');
  form.addEventListener('submit', (e) => e.preventDefault());

  const customer = config.customers && config.customers.length > 1
    ? radioGroup(`${id}-customer`, 'Customer type', config.customers, false) : null;
  if (customer) form.append(customer.node);

  const { amountWords, amountTicks } = config;
  const amount = amountField(config.amount, config.presets, id, fmt, amountWords, amountTicks);
  form.append(amount.node);

  const payout = config.payouts && config.payouts.length > 1
    ? radioGroup(`${id}-payout`, config.payoutLabel, config.payouts, true) : null;
  if (payout) form.append(payout.node);

  // Rate slabs drive the rate (as on the source): the slider is only shown
  // without slabs (savings, a single "Rate | all" row, or no Rate rows at all).
  // The field is still built off-DOM because it holds the applied rate.
  // (config.slabs no longer holds the "all" slab here, see readConfig)
  const showRate = !config.slabs.length;
  const rate = rateField(config.rate, id, config.rateTicks);
  if (showRate) form.append(rate.node);
  block.classList.toggle('calculator-fd-no-rate-field', !showRate);

  // Rate slabs and tenure share one panel: pick a slab OR enter a tenure
  const slabs = config.slabs.length ? slabCards(config, fmtRate) : null;
  const tenure = tenureField(config.tenure, id);
  // optional maturity date: tenure OR date side by side (only with a "Maturity date" row)
  const dateField = config.maturityDate
    ? maturityDateField(config.tenure, config.maturityDate.label, id) : null;
  let tenureNode = tenure.node;
  if (dateField) {
    tenureNode = el('div', 'calculator-fd-schedule');
    const orDate = el('p', 'calculator-fd-or calculator-fd-or-date', 'OR');
    orDate.setAttribute('aria-hidden', 'true');
    tenureNode.append(tenure.node, orDate, dateField.node);
  }
  if (slabs) {
    const plan = el('div', 'calculator-fd-plan');
    const or = el('p', 'calculator-fd-or', 'OR');
    or.setAttribute('aria-hidden', 'true');
    plan.append(slabs.node, or, tenureNode);
    form.append(plan);
  } else {
    form.append(tenureNode);
  }

  /* results */
  const results = el('div', 'calculator-fd-results');
  results.setAttribute('aria-live', 'polite');
  const primary = el('div', 'calculator-fd-result calculator-fd-result-primary');
  const primaryValue = el('p', 'calculator-fd-result-value');
  primary.append(el('p', 'calculator-fd-result-label', config.results.maturity), primaryValue);
  const list = el('dl', 'calculator-fd-result-list');
  const values = {};
  const items = {};
  ['principal', 'interest', 'payout', 'rate', 'yield', 'date', 'duration'].forEach((key) => {
    const item = el('div', `calculator-fd-result calculator-fd-result-${key}`);
    const dd = el('dd', 'calculator-fd-result-value');
    item.append(el('dt', 'calculator-fd-result-label', config.results[key]), dd);
    list.append(item);
    values[key] = dd;
    items[key] = item;
  });
  if (config.kind === 'savings') items.yield.hidden = true;
  results.append(primary, list);

  if (config.notes) {
    const notes = el('ul', 'calculator-fd-notes');
    config.notes.forEach((note) => notes.append(el('li', '', note)));
    results.append(notes);
  }
  if (config.ctas.length) {
    const cta = el('p', 'calculator-fd-cta');
    config.ctas.forEach((a) => {
      a.classList.add('button');
      cta.append(a);
    });
    results.append(cta);
  }

  /* state + update */
  let activeSlab = null;
  const selectedCustomer = () => (customer ? customer.selected() : 0);
  const isSenior = () => !!customer && isSeniorLabel(config.customers[customer.selected()]);
  // customers with their own rates (columns other than Senior, or tagged slabs)
  const multiRate = !!customer && (config.slabs.some((s) => s.customer)
    || config.customers.some((c, i) => i > 0 && !isSeniorLabel(c)));
  const slabRate = (slab) => (isSenior() ? slab.general : rateFor(slab, selectedCustomer()));
  const appliedRate = () => {
    const base = rate.read();
    if (!isSenior()) return base;
    if (activeSlab && activeSlab.senior !== undefined) return activeSlab.senior;
    return base + config.premium;
  };
  const matchSlab = (customerChanged = false) => {
    if (!slabs) return;
    const { totalDays } = tenureOf(tenure.read());
    const own = slabsFor(config, selectedCustomer());
    const slab = own.find((s) => totalDays >= s.min && totalDays <= s.max);
    activeSlab = slab || null;
    if (slab) rate.set(slabRate(slab));
    // other customer, tenure outside its slabs: use its highest (or first) slab rate
    else if (customerChanged && own.length) {
      rate.set(slabRate(own.find((s) => s.highest) || own[0]));
    }
  };

  const dateFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  const update = () => {
    const d = tenure.read();
    const { t } = tenureOf(d);
    const r = appliedRate();
    const p = amount.read();
    const payoutLabel = payout ? config.payouts[payout.selected()] : '';
    const mode = payoutKey(payoutLabel);
    const out = config.kind === 'savings'
      ? calculateSavings({ amount: p, rate: r, t })
      : calculateFd({
        amount: p, rate: r, t, payout: mode,
      });

    primaryValue.textContent = currency.format(out.maturity);
    values.principal.textContent = currency.format(p);
    values.interest.textContent = currency.format(out.interest);
    values.rate.textContent = `${fmtRate(r)} p.a.`;
    values.yield.textContent = `${fmtRate(out.yield)} p.a.`;
    items.payout.hidden = mode === 'maturity';
    values.payout.textContent = `${currency.format(out.perPeriod)} / ${mode === 'monthly' ? 'month' : 'quarter'}`;

    const date = new Date();
    date.setFullYear(
      date.getFullYear() + d.years,
      date.getMonth() + d.months,
      date.getDate() + d.days,
    );
    values.date.textContent = dateFmt.format(date);
    // tenure → date picker (left alone while the visitor is clearing it)
    if (dateField && !(dateField.input === document.activeElement && !dateField.input.value)) {
      dateField.set(date);
    }
    const parts = [];
    if (d.years) parts.push(plural(d.years, 'Year'));
    if (d.months) parts.push(plural(d.months, 'Month'));
    if (d.days) parts.push(plural(d.days, 'Day'));
    values.duration.textContent = parts.join(' ') || '0 Days';

    const tooShort = tenureOf(d).totalDays < config.tenure.minDays;
    tenure.node.classList.toggle('calculator-fd-field-invalid', tooShort);
    if (slabs) slabs.render(selectedCustomer(), isSenior(), activeSlab);
  };

  // date picker → tenure from today, then the matching slab
  const fromDate = () => {
    const picked = dateField.read();
    if (!picked) return;
    tenure.set(picked);
    matchSlab();
  };
  form.addEventListener('input', (e) => {
    if (dateField && e.target === dateField.input) fromDate();
    else if (tenure.node.contains(e.target)) matchSlab();
    else if (rate.node.contains(e.target)) activeSlab = null;
    else if (multiRate && customer.node.contains(e.target)) matchSlab(true);
    update();
  });
  form.addEventListener('change', (e) => {
    if (dateField && e.target === dateField.input) fromDate();
    else if (tenure.node.contains(e.target)) matchSlab();
    update();
  });
  if (slabs) {
    slabs.cards.forEach(({ card, slab }) => card.addEventListener('click', () => {
      activeSlab = slab;
      rate.set(slabRate(slab));
      if (slab.upper) tenure.set(slab.upper);
      update();
    }));
  }

  matchSlab();
  update();

  /* assemble */
  const children = [];
  if (config.title) {
    const header = el('div', 'calculator-fd-header');
    header.append(config.title);
    children.push(header);
  }
  const body = el('div', 'calculator-fd-body');
  body.append(form, results);
  children.push(body);
  if (config.disclaimer.length) {
    const disclaimer = el('div', 'calculator-fd-disclaimer');
    config.disclaimer.forEach((cell) => disclaimer.append(...cell.childNodes));
    children.push(disclaimer);
  }
  block.replaceChildren(...children);
}
