/*
 * Calculator (loan EMI): tabbed loan calculator (EMI, optional Eligibility).
 * Authored rows supply tabs, labels, defaults/ranges, CTA and disclaimer;
 * the block builds the inputs and computes the results in the browser.
 */

import {
  amountInWords, buildTicks, createScale, parseTickCells, resolveTicks, tickDots, ticksRowField,
  wordsSetting,
} from '../../scripts/calculator-slider.js';

const DEFAULT_FOIR = 50; // % of monthly income that may go to EMIs (eligibility tab)

/** Calculator definitions: inputs (match order = test order) and results. */
const CALCULATORS = {
  emi: {
    match: /emi/i,
    label: 'EMI',
    heading: 'Calculate Your Monthly EMI',
    inputs: {
      tenure: {
        match: /tenure|duration|years|months|period/i,
        label: 'Loan Tenure (Years)',
        value: 5,
        min: 1,
        max: 30,
        step: 1,
        format: 'tenure',
      },
      amount: {
        match: /amount|principal/i,
        label: 'Loan Amount',
        value: 2000000,
        min: 2000000,
        max: 100000000,
        step: 1000,
        format: 'currency',
      },
      rate: {
        match: /rate|roi|interest/i,
        label: 'Interest Rate (% p.a.)',
        value: 8,
        min: 7,
        max: 18,
        step: 0.01,
        format: 'percent',
      },
    },
    inputOrder: ['amount', 'rate', 'tenure'],
    results: {
      payable: { match: /payable|total amount/i, label: 'Total Payable' },
      interest: { match: /interest/i, label: 'Total Interest' },
      emi: { match: /emi|monthly/i, label: 'Monthly EMI' },
    },
    resultOrder: ['emi', 'interest', 'payable'],
  },
  eligibility: {
    match: /eligib/i,
    label: 'Eligibility',
    heading: 'Check your Loan Eligibility',
    inputs: {
      foir: {
        match: /foir|obligation ratio/i,
        label: 'FOIR (%)',
        value: DEFAULT_FOIR,
        min: 1,
        max: 100,
        step: 1,
        format: 'percent',
        setting: true,
      },
      income: {
        match: /income|salary/i,
        label: 'Monthly Income',
        value: 100000,
        min: 25000,
        max: 5000000,
        step: 1000,
        format: 'currency',
      },
      existing: {
        match: /existing|other|obligation|emi/i,
        label: 'Existing EMIs',
        value: 20000,
        min: 0,
        max: 5000000,
        step: 1000,
        format: 'currency',
      },
      tenure: {
        match: /tenure|duration|years|months|period/i,
        label: 'Loan Tenure (Years)',
        value: 10,
        min: 1,
        max: 30,
        step: 1,
        format: 'tenure',
      },
      rate: {
        match: /rate|roi|interest/i,
        label: 'Interest Rate (% p.a.)',
        value: 8,
        min: 1,
        max: 20,
        step: 0.05,
        format: 'percent',
      },
    },
    inputOrder: ['income', 'existing', 'rate', 'tenure'],
    results: {
      eligible: { match: /eligib|loan amount/i, label: 'Total Eligible Amount' },
      emi: { match: /emi|monthly/i, label: 'Total EMI' },
    },
    resultOrder: ['eligible', 'emi'],
  },
};

let instanceCount = 0;

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

/** Parses "10,00,000", "₹ 9.5 %", "15 years" → number, or NaN. */
function toNumber(value) {
  const cleaned = String(value).replace(/[^\d.-]/g, '');
  return cleaned ? Number.parseFloat(cleaned) : Number.NaN;
}

const findKey = (label, defs) => Object.keys(defs).find((key) => defs[key].match.test(label));

/** Standard EMI: P*r*(1+r)^n / ((1+r)^n - 1), r = monthly rate, n = months. */
export function calculateEmi({ amount, rate, months }) {
  const principal = Math.max(0, amount);
  const n = Math.max(1, Math.round(months));
  const r = Math.max(0, rate) / 12 / 100;
  const emi = r === 0 ? principal / n : (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const totalPayable = emi * n;
  return { emi, totalInterest: totalPayable - principal, totalPayable };
}

/**
 * Eligibility: affordable EMI = income x FOIR - existing EMIs;
 * eligible amount = present value of that EMI over the tenure.
 */
export function calculateEligibility({
  income, existing, rate, months, foir = DEFAULT_FOIR,
}) {
  const n = Math.max(1, Math.round(months));
  const r = Math.max(0, rate) / 12 / 100;
  const emi = Math.max(0, Math.max(0, income) * (foir / 100) - Math.max(0, existing));
  const eligible = r === 0 ? emi * n : (emi * ((1 + r) ** n - 1)) / (r * (1 + r) ** n);
  return { emi, eligible };
}

function newTab(type, label) {
  const def = CALCULATORS[type];
  return {
    type,
    label: label || def.label,
    icon: null,
    heading: null,
    inputs: Object.fromEntries(Object.entries(def.inputs).map(([k, v]) => [k, { ...v }])),
    results: Object.fromEntries(Object.entries(def.results).map(([k, v]) => [k, { ...v }])),
    cta: null,
    ctas: [], // further links of the CTA row (loan-type tabs: Details + Apply now)
    disclaimer: null,
    // Loan-type tabs (any label, e.g. "Tab | Personal") and quick rows
    // label is not EMI/Eligibility: kept only if it has a Rate or Tenure presets row
    candidate: false,
    rate: null, // "Rate | 10.85": shown (editable) in the results panel instead of a slider
    presets: null, // "Tenure presets | 12M | 2Y | 5Y | Custom"
    notes: null, // "Notes | Minimal documentation | No collateral required"
  };
}

/** "12M", "12 Months", "2Y", "5 Year" → months; "Custom" → custom; anything else → null. */
function parsePreset(label) {
  if (/^custom/i.test(label)) return { label, custom: true };
  const match = label.match(/(\d+(?:\.\d+)?)\s*(m|mo|month|months|y|yr|yrs|year|years)?\b/i);
  if (!match) return null;
  const n = Number.parseFloat(match[1]);
  const unit = (match[2] || 'y').toLowerCase();
  return { label, months: unit.startsWith('m') ? n : n * 12 };
}

/**
 * Quick rows: Tenure presets (any tab), Rate and Notes (EMI-type tabs only).
 * Returns true when handled.
 */
function applyQuickRow(tab, label, cells) {
  const values = cells.slice(1).map(text).filter(Boolean);
  if (/^(tenure|duration|loan tenure)\s+presets?$|^presets?$/i.test(label)) {
    const presets = values.map(parsePreset).filter(Boolean);
    if (!presets.length) return false;
    tab.presets = presets;
    return true;
  }
  if (tab.type !== 'emi') return false;
  if (/^rate$/i.test(label)) {
    const rate = toNumber(values[0]);
    if (Number.isNaN(rate)) return false;
    tab.rate = rate;
    return true;
  }
  if (/^(notes?|features?|highlights?)$/i.test(label)) {
    tab.notes = values;
    return true;
  }
  return false;
}

function applyInputRow(input, defaults, label, numbers) {
  input.label = label;
  ['value', 'min', 'max', 'step'].forEach((prop, i) => {
    if (numbers[i] !== undefined && !Number.isNaN(numbers[i])) input[prop] = numbers[i];
  });
  if (input.format === 'tenure') input.unit = /month/i.test(label) ? 'months' : 'years';
  if (input.min > input.max) [input.min, input.max] = [input.max, input.min];
  if (!(input.step > 0)) input.step = defaults.step;
  input.value = Math.min(input.max, Math.max(input.min, input.value));
}

/**
 * Reads the authored rows into a config object. Unknown or missing rows fall back to defaults.
 * Supported rows (all optional):
 *  - heading row: block title (before any Tab row) or panel heading (after a Tab row)
 *  - calculator key row, e.g. "home-loan"
 *  - "Tab | EMI" / "Tab | Eligibility": starts a tab; following rows belong to it
 *  - input rows: Label | default | min | max | step
 *  - results labels: one cell with a paragraph/list item per label
 *  - CTA row: a link on its own
 *  - disclaimer: any remaining text row
 *  - "currency | INR", "locale | en-IN", "Amount in words | no"
 *  - "<input label> ticks | 20L | 1Cr | ... | 10Cr": tick labels ("1Cr (70%)" places one)
 *  - "Tenure presets | 5 Years | 8 Years | Custom" (any tab)
 */
function readConfig(block) {
  const config = {
    currency: 'INR',
    locale: 'en-IN',
    title: null,
    type: '',
    tabs: [],
    tabbed: false,
    words: true, // amount in words under the currency value boxes ("Amount in words | no" hides it)
  };
  let current = null; // tab receiving rows; null = skip (unsupported tab)
  const pending = newTab('emi'); // rows before the first Tab row
  let skipping = false;
  const target = () => current || pending;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const rowText = text(row);
    if (!rowText) return;
    const label = text(cells[0]);

    if (cells.length >= 2 && /^tabs?$/i.test(label)) {
      const name = text(cells[1]);
      const knownType = Object.keys(CALCULATORS).find((key) => CALCULATORS[key].match.test(name));
      config.tabbed = true;
      if (!knownType && !name) {
        skipping = true;
        current = null;
        return;
      }
      // Any other label (e.g. "Personal", "Home") is a loan-type EMI tab when it gets a
      // Rate or Tenure presets row; otherwise it is dropped with its rows (e.g. Affordability).
      const type = knownType || 'emi';
      skipping = false;
      current = newTab(type, name);
      current.candidate = !knownType;
      const icon = cells[1].querySelector('img');
      if (icon) current.icon = icon;
      if (!config.tabs.length) {
        // Rows authored before the first Tab row belong to the first tab
        // (inputs/results only when that tab is the EMI calculator).
        if (type === 'emi') Object.assign(current, { inputs: pending.inputs, results: pending.results });
        current.cta = pending.cta;
        current.disclaimer = pending.disclaimer;
      }
      config.tabs.push(current);
      return;
    }
    if (skipping) return;

    if (cells.length >= 2) {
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
      const tab = target();
      // "<input label> ticks | 20L | 1Cr | ... | 10Cr": tick labels of that slider
      const tickField = ticksRowField(label);
      const tickKey = tickField && findKey(tickField, CALCULATORS[tab.type].inputs);
      if (tickKey) {
        tab.inputs[tickKey].ticks = parseTickCells(cells.slice(1).map(text));
        return;
      }
      if (applyQuickRow(tab, label, cells)) return;
      const def = CALCULATORS[tab.type];
      const numbers = cells.slice(1).map((c) => toNumber(text(c)));
      const inputKey = findKey(label, def.inputs);
      if (inputKey && numbers.some((n) => !Number.isNaN(n))) {
        applyInputRow(tab.inputs[inputKey], def.inputs[inputKey], label, numbers);
        return;
      }
      const resultKey = findKey(label, def.results);
      if (resultKey && text(cells[1])) {
        tab.results[resultKey].label = text(cells[1]);
        return;
      }
    }

    const cell = cells[0] || row;
    const links = [...row.querySelectorAll('a[href]')];
    const tab = target();

    // CTA: a row holding only link(s)
    // several links (one paragraph each) join without spaces: compare without whitespace
    const squash = (str) => str.replace(/\s+/g, '');
    const onlyLinks = links.length > 1
      ? squash(links.map(text).join('')) === squash(rowText)
      : links.length && links.map(text).join(' ') === rowText;
    if (onlyLinks && !tab.cta) {
      [tab.cta, ...tab.ctas] = links;
      return;
    }

    const heading = cell.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading) {
      if (!config.tabs.length && !config.title) config.title = heading;
      else if (!tab.heading) tab.heading = heading;
      return;
    }

    // Results labels: several short paragraphs / list items in one cell
    const items = [...cell.querySelectorAll(':scope > p, li')].map(text).filter(Boolean);
    if (items.length >= 2 && items.every((t) => t.length < 60)) {
      const def = CALCULATORS[tab.type];
      items.forEach((item, i) => {
        const key = findKey(item, def.results) || def.resultOrder[i];
        if (key) tab.results[key].label = item.replace(/\s*:\s*$/, '');
      });
      return;
    }

    // Calculator key, e.g. "home-loan"
    if (!config.type && !config.tabs.length && /^[a-z0-9-]+$/i.test(rowText) && rowText.length < 40) {
      config.type = rowText.toLowerCase();
      return;
    }

    if (!tab.disclaimer) tab.disclaimer = cell;
  });

  // Loan-type tabs without a Rate / Tenure presets row are unsupported calculators: drop them
  config.tabs = config.tabs.filter((tab) => !tab.candidate || tab.rate !== null || tab.presets);
  if (!config.tabs.length) config.tabs.push(pending);
  return config;
}

function createField(key, def, id, fmt) {
  const field = document.createElement('div');
  field.className = `calculator-loan-emi-field calculator-loan-emi-field-${key}`;

  const label = document.createElement('label');
  label.className = 'calculator-loan-emi-label';
  label.htmlFor = `${id}-${key}`;
  label.textContent = def.label;

  const controls = document.createElement('div');
  controls.className = 'calculator-loan-emi-controls';

  const number = document.createElement('input');
  number.type = 'text';
  number.inputMode = 'decimal';
  number.autocomplete = 'off';
  number.id = `${id}-${key}`;
  number.className = 'calculator-loan-emi-number';

  // Authored ticks with a position ("1Cr (70%)") make the track uneven: the range input then runs
  // over 0..1000 track positions; otherwise it holds the values themselves (min..max, as before).
  const scale = createScale(def.min, def.max, def.ticks || []);
  const mapped = scale.piecewise;
  const clamp = (v) => Math.min(def.max, Math.max(def.min, v));
  const toRange = (v) => (mapped ? Math.round(scale.toPos(v) * 1000) : v);
  const snap = (v) => clamp(Math.round(v / def.step) * def.step);
  const fromRange = (r) => (mapped ? snap(scale.fromPos(r / 1000)) : r);

  const range = document.createElement('input');
  range.type = 'range';
  range.className = 'calculator-loan-emi-range';
  range.min = mapped ? 0 : def.min;
  range.max = mapped ? 1000 : def.max;
  range.step = mapped ? 1 : def.step;
  range.value = toRange(def.value);
  range.setAttribute('aria-label', def.label);

  // Value box text as on the source: Indian grouping, "8%", "5 Years" / "12 Months"
  const unitWord = (v) => {
    if (def.unit === 'months') return v === 1 ? 'Month' : 'Months';
    return v === 1 ? 'Year' : 'Years';
  };
  const show = (v) => {
    if (def.format === 'currency') number.value = fmt.grouped.format(v);
    else if (def.format === 'percent') number.value = `${Number(v.toFixed(2))}%`;
    else if (def.format === 'tenure') number.value = `${v} ${unitWord(v)}`;
    else number.value = String(v);
  };
  show(def.value);

  number.addEventListener('input', () => {
    const v = toNumber(number.value);
    if (!Number.isNaN(v)) range.value = toRange(v);
  });
  number.addEventListener('change', () => {
    const v = toNumber(number.value);
    const clamped = Number.isNaN(v) ? def.value : clamp(v);
    range.value = toRange(clamped);
    show(clamped);
  });
  range.addEventListener('input', () => show(fromRange(toNumber(range.value))));

  // Read the number box (not the range) so typed values off the slider step stay exact.
  const read = () => {
    const v = toNumber(number.value);
    return Number.isNaN(v) ? fromRange(toNumber(range.value)) : clamp(v);
  };

  // Tick labels under the track (clickable, source .line-container .point)
  const tickList = resolveTicks({
    min: def.min,
    max: def.max,
    authored: def.ticks,
    format: def.format,
    unit: def.unit,
    whole: Number.isInteger(def.step) && Number.isInteger(def.min),
    scale,
  });
  range.style.setProperty('--calculator-loan-emi-dots', tickDots(tickList));
  const ticks = buildTicks('calculator-loan-emi', tickList, (v) => {
    number.value = String(v);
    number.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // Amount in words under currency value boxes (source #rangesliderval-span::after)
  let words = null;
  if (def.format === 'currency' && fmt.words) {
    words = document.createElement('p');
    words.className = 'calculator-loan-emi-words';
    words.id = `${id}-${key}-words`;
    number.setAttribute('aria-describedby', words.id);
  }

  // Styling hooks: orange track fill up to the thumb (--calculator-loan-emi-fill),
  // and a locked state when the authored range has a single value (min = max).
  if (!(def.max > def.min)) field.classList.add('calculator-loan-emi-field-locked');
  const refresh = () => {
    const value = read();
    range.style.setProperty('--calculator-loan-emi-fill', `${scale.toPos(value) * 100}%`);
    // while typing, the words follow the typed amount (clamped once the box is left)
    const typed = toNumber(number.value);
    if (words) words.textContent = amountInWords(Number.isNaN(typed) ? value : typed);
  };
  field.addEventListener('input', refresh);
  field.addEventListener('change', refresh);
  refresh();

  controls.append(number, range, ticks);
  if (words) controls.append(words);
  field.append(label, controls);
  return { field, read };
}

/**
 * Tenure preset buttons (e.g. 12 Months / 2 Year / 5 Year / Custom). "Custom" reveals the
 * regular tenure field (slider + number box, from the tab's tenure row or the defaults).
 */
function createPresets(tab, id, fmt) {
  const def = tab.inputs.tenure;
  const fieldset = document.createElement('fieldset');
  fieldset.className = 'calculator-loan-emi-field calculator-loan-emi-presets';
  const legend = document.createElement('legend');
  legend.className = 'calculator-loan-emi-label';
  // "Duration (Years)" → "Duration": the unit belongs to the presets (source .tabs--duration-text)
  legend.textContent = def.label.replace(/\s*\((years?|months?)\)\s*$/i, '') || def.label;
  const list = document.createElement('div');
  list.className = 'calculator-loan-emi-preset-list';
  fieldset.append(legend, list);

  let custom = null;
  if (tab.presets.some((p) => p.custom)) {
    custom = createField('tenure', def, id, fmt);
    custom.field.classList.add('calculator-loan-emi-preset-custom');
    custom.field.hidden = true;
  }

  let active = tab.presets.find((p) => !p.custom) || tab.presets[0];
  const buttons = tab.presets.map((preset) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calculator-loan-emi-preset';
    if (preset.custom) {
      button.classList.add('calculator-loan-emi-preset-toggle');
      button.textContent = preset.label;
    } else {
      // full label from 600px, short one below ("5 Years" / "5Y", "12 Months" / "12M")
      const short = preset.months % 12 || /month/i.test(preset.label)
        ? `${preset.months}M` : `${preset.months / 12}Y`;
      const long = document.createElement('span');
      long.className = 'calculator-loan-emi-preset-long';
      long.textContent = preset.label;
      const brief = document.createElement('span');
      brief.className = 'calculator-loan-emi-preset-short';
      brief.textContent = short;
      button.setAttribute('aria-label', preset.label);
      button.append(long, brief);
    }
    button.addEventListener('click', () => {
      active = preset;
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(tab.presets[i] === active)));
      if (custom) custom.field.hidden = !active.custom;
      fieldset.dispatchEvent(new Event('change', { bubbles: true }));
    });
    button.setAttribute('aria-pressed', String(preset === active));
    list.append(button);
    return button;
  });
  if (custom) {
    custom.field.hidden = !active.custom;
    fieldset.append(custom.field);
  }

  const months = () => {
    if (active.custom && custom) {
      const v = custom.read();
      return def.unit === 'months' ? v : v * 12;
    }
    return active.months || 12;
  };
  return { node: fieldset, months, read: months };
}

function createResult(key, def, primary) {
  const item = document.createElement('div');
  item.className = `calculator-loan-emi-result calculator-loan-emi-result-${key}`;
  if (primary) item.classList.add('calculator-loan-emi-result-primary');
  const label = document.createElement(primary ? 'p' : 'dt');
  label.className = 'calculator-loan-emi-result-label';
  label.textContent = def.label;
  const value = document.createElement(primary ? 'p' : 'dd');
  value.className = 'calculator-loan-emi-result-value';
  item.append(label, value);
  return { item, value };
}

function buildPanel(tab, id, fmt, index = 0) {
  const def = CALCULATORS[tab.type];
  const panel = document.createElement('div');
  panel.className = `calculator-loan-emi-panel calculator-loan-emi-panel-${tab.type}`;

  if (tab.heading) {
    tab.heading.classList.add('calculator-loan-emi-panel-heading');
    panel.append(tab.heading);
  }

  const form = document.createElement('form');
  form.className = 'calculator-loan-emi-form';
  form.addEventListener('submit', (e) => e.preventDefault());
  const readers = {};
  // loan-type layout: a Rate row, or a loan-type tab ("Tab | Personal") with presets; Tenure
  // presets in an EMI / Eligibility calculator replace its tenure slider and keep its layout
  const quick = tab.type === 'emi' && (tab.rate !== null || (tab.candidate && !!tab.presets));
  // loan-type tabs are all EMI calculators: keep their field ids unique
  const fieldId = tab.candidate ? `${id}-${tab.type}-${index}` : `${id}-${tab.type}`;
  let presetGroup = null;
  def.inputOrder.forEach((key) => {
    if (quick && key === 'rate' && tab.rate !== null) return; // rate is shown in the results panel
    if (key === 'tenure' && tab.presets) {
      presetGroup = createPresets(tab, fieldId, fmt);
      form.append(presetGroup.node);
      readers.tenure = presetGroup.read;
      return;
    }
    const { field, read } = createField(key, tab.inputs[key], fieldId, fmt);
    form.append(field);
    readers[key] = read;
  });
  if (quick) panel.classList.add('calculator-loan-emi-panel-quick');
  const settings = Object.fromEntries(Object.entries(tab.inputs)
    .filter(([, input]) => input.setting)
    .map(([key, input]) => [key, input.value]));

  const results = document.createElement('div');
  results.className = 'calculator-loan-emi-results';
  results.setAttribute('aria-live', 'polite');
  const values = {};
  const [primaryKey, ...restKeys] = def.resultOrder;
  const primary = createResult(primaryKey, tab.results[primaryKey], true);
  values[primaryKey] = primary.value;
  const list = document.createElement('dl');
  list.className = 'calculator-loan-emi-result-list';
  restKeys.forEach((key) => {
    const { item, value } = createResult(key, tab.results[key], false);
    values[key] = value;
    list.append(item);
  });
  let rateInput = null;
  if (quick && tab.rate !== null) {
    // "Interest rate @ [10.85] %": authored rate, editable in place (source behaviour)
    const rateLine = document.createElement('p');
    rateLine.className = 'calculator-loan-emi-rate';
    rateInput = document.createElement('input');
    rateInput.type = 'text';
    rateInput.inputMode = 'decimal';
    rateInput.autocomplete = 'off';
    rateInput.className = 'calculator-loan-emi-rate-input';
    rateInput.id = `${fieldId}-rate`;
    rateInput.value = String(tab.rate);
    rateInput.size = 5;
    const rateLabel = document.createElement('label');
    rateLabel.className = 'calculator-loan-emi-rate-label';
    rateLabel.htmlFor = rateInput.id;
    rateLabel.textContent = 'Interest rate';
    const at = document.createElement('span');
    at.setAttribute('aria-hidden', 'true');
    at.textContent = '@';
    const pct = document.createElement('span');
    pct.textContent = '%';
    rateLine.append(rateLabel, at, rateInput, pct);
    // the rate reads as text ("@ 9 %"): the box is as wide as its value
    const fit = () => { rateInput.style.width = `${Math.max(1, rateInput.value.length) + 0.5}ch`; };
    rateInput.addEventListener('input', fit);
    rateInput.addEventListener('change', () => {
      const v = toNumber(rateInput.value);
      rateInput.value = Number.isNaN(v) || v < 0 ? String(tab.rate) : String(v);
      fit();
    });
    fit();
    readers.rate = () => {
      const v = toNumber(rateInput.value);
      return Number.isNaN(v) || v < 0 ? tab.rate : v;
    };
    results.prepend(rateLine);
  }
  results.append(primary.item, list);

  // loan-type tabs: the disclaimer sits in the results panel, under the totals (source banner)
  if (quick && tab.disclaimer) {
    const disclaimer = document.createElement('div');
    disclaimer.className = 'calculator-loan-emi-disclaimer';
    disclaimer.append(...tab.disclaimer.childNodes);
    results.append(disclaimer);
    tab.disclaimer = null;
  }

  if (quick && tab.notes && tab.notes.length) {
    const notes = document.createElement('ul');
    notes.className = 'calculator-loan-emi-notes';
    tab.notes.forEach((note) => {
      const li = document.createElement('li');
      li.textContent = note;
      notes.append(li);
    });
    results.append(notes);
  }

  if (tab.cta) {
    const cta = document.createElement('p');
    cta.className = 'calculator-loan-emi-cta';
    tab.cta.classList.add('button');
    cta.append(tab.cta);
    tab.ctas.forEach((link) => {
      link.classList.add('button');
      cta.append(link);
    });
    if (tab.ctas.length) cta.classList.add('calculator-loan-emi-cta-multi');
    results.append(cta);
  }

  const months = () => {
    if (presetGroup) return presetGroup.months();
    const v = readers.tenure();
    return tab.inputs.tenure.unit === 'months' ? v : v * 12;
  };
  const update = () => {
    if (tab.type === 'eligibility') {
      const out = calculateEligibility({
        income: readers.income(),
        existing: readers.existing(),
        rate: readers.rate(),
        months: months(),
        foir: settings.foir,
      });
      values.eligible.textContent = fmt.currency.format(out.eligible);
      values.emi.textContent = fmt.currency.format(out.emi);
      return;
    }
    const out = calculateEmi({ amount: readers.amount(), rate: readers.rate(), months: months() });
    values.emi.textContent = fmt.currency.format(out.emi);
    values.interest.textContent = fmt.currency.format(out.totalInterest);
    values.payable.textContent = fmt.currency.format(out.totalPayable);
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  if (rateInput) {
    rateInput.addEventListener('input', update);
    rateInput.addEventListener('change', update);
  }

  const body = document.createElement('div');
  body.className = 'calculator-loan-emi-body';
  body.append(form, results);
  panel.append(body);

  if (tab.disclaimer) {
    const disclaimer = document.createElement('div');
    disclaimer.className = 'calculator-loan-emi-disclaimer';
    disclaimer.append(...tab.disclaimer.childNodes);
    panel.append(disclaimer);
  }
  update();
  return panel;
}

function buildTabs(tabs, panels, id) {
  const tablist = document.createElement('div');
  tablist.className = 'calculator-loan-emi-tabs';
  tablist.setAttribute('role', 'tablist');
  const buttons = tabs.map((tab, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'calculator-loan-emi-tab';
    button.id = `${id}-tab-${i}`;
    button.textContent = tab.label;
    if (tab.icon) {
      tab.icon.alt = '';
      tab.icon.className = 'calculator-loan-emi-tab-icon';
      button.prepend(tab.icon);
    }
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', `${id}-panel-${i}`);
    panels[i].id = `${id}-panel-${i}`;
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', button.id);
    tablist.append(button);
    return button;
  });

  const select = (index, focus) => {
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
    if (focus) buttons[index].focus();
  };
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  tablist.addEventListener('keydown', (e) => {
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;
    const moves = {
      ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: buttons.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select((moves[e.key] + buttons.length) % buttons.length, true);
  });
  select(0);
  return tablist;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  instanceCount += 1;
  const id = `calculator-loan-emi-${instanceCount}`;
  const config = readConfig(block);
  if (config.type) block.dataset.type = config.type;

  const currency = new Intl.NumberFormat(config.locale, {
    style: 'currency', currency: config.currency, maximumFractionDigits: 0,
  });
  const grouped = new Intl.NumberFormat(config.locale, { maximumFractionDigits: 2 });
  const fmt = { currency, grouped, words: config.words };

  // Loan-type tabs (Rate / Tenure presets rows): source card layout with the title,
  // tabs and inputs on the left and the results panel beside them. A heading authored
  // straight above the block (same column) becomes the block title.
  const quick = config.tabs.some((tab) => tab.type === 'emi'
    && (tab.rate !== null || (tab.candidate && !!tab.presets)));
  if (quick) {
    block.classList.add('calculator-loan-emi-quick');
    const prev = block.parentElement?.previousElementSibling;
    const heading = prev?.classList.contains('default-content-wrapper') && prev.lastElementChild;
    if (!config.title && heading && /^H[1-6]$/.test(heading.tagName)) {
      config.title = heading;
      if (prev.children.length === 1) prev.remove(); // the wrapper held only the heading
    }
  }

  const children = [];
  if (config.title) {
    const header = document.createElement('div');
    header.className = 'calculator-loan-emi-header';
    header.append(config.title);
    children.push(header);
  }
  const panels = config.tabs.map((tab, i) => buildPanel(tab, id, fmt, i));
  if (panels.length > 1) {
    block.classList.add('calculator-loan-emi-tabbed');
    children.push(buildTabs(config.tabs, panels, id));
  }
  children.push(...panels);
  block.replaceChildren(...children);
}
