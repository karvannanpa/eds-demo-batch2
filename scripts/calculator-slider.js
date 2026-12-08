/*
 * Shared slider details for the calculator blocks (calculator-loan-emi, calculator-edu-loan,
 * calculator-fd): tick labels under the track, the slider scale, amounts in words and value
 * formats. Pure helpers plus one DOM builder (ticks); class names come from the calling block,
 * so every selector stays block-scoped. Also imported by the import parsers (no DOM at load).
 */

const UNITS = {
  k: 1e3, l: 1e5, lac: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7,
};

/** "10,00,000" / "₹ 5L" / "1Cr" / "10k" / "8.5%" / "5 Years" → number, or NaN. */
export function parseAmount(value) {
  const str = String(value ?? '').replace(/,/g, '');
  const match = str.match(/(-?\d*\.?\d+)\s*(k|lakhs?|lac|l|crores?|cr)?\b/i);
  if (!match) return Number.NaN;
  const n = Number.parseFloat(match[1]);
  return n * (UNITS[(match[2] || '').toLowerCase()] || 1);
}

/** Short Indian amount, as on the source ticks: 10000 → "10k", 2500000 → "25L", 1e7 → "1Cr". */
export function shortAmount(value) {
  const trim = (n) => `${Number(n.toFixed(2))}`;
  if (value >= 1e7) return `${trim(value / 1e7)}Cr`;
  if (value >= 1e5) return `${trim(value / 1e5)}L`;
  if (value >= 1e3) return `${trim(value / 1e3)}k`;
  return `${trim(value)}`;
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen',
  'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** 0..999 → words, source style: 999 → "Nine Hundred and Ninety Nine". */
function hundredsInWords(n) {
  const rest = n % 100;
  let tens = '';
  if (rest >= 20) tens = [TENS[Math.floor(rest / 10)], ONES[rest % 10]].filter(Boolean).join(' ');
  else if (rest) tens = ONES[rest];
  if (n < 100) return tens;
  const hundreds = `${ONES[Math.floor(n / 100)]} Hundred`;
  return tens ? `${hundreds} and ${tens}` : hundreds;
}

/**
 * Amount in words, Indian system (as under the source value boxes): 2000000 → "Twenty Lakh",
 * 12345678 → "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred and Seventy Eight",
 * 5000000000 → "Five Hundred Crore".
 */
export function amountInWords(value) {
  let n = Math.floor(Math.max(0, Number(value) || 0));
  if (!n) return 'Zero';
  const parts = [];
  const crore = Math.floor(n / 1e7);
  if (crore) parts.push(`${amountInWords(crore)} Crore`);
  n %= 1e7;
  [[1e5, 'Lakh'], [1e3, 'Thousand']].forEach(([unit, word]) => {
    const count = Math.floor(n / unit);
    if (count) parts.push(`${hundredsInWords(count)} ${word}`);
    n %= unit;
  });
  if (n) parts.push(hundredsInWords(n));
  return parts.join(' ');
}

/** Tick label of a derived tick: "25L", "8%", "5Y", "12M". */
export function tickLabel(value, format, unit) {
  const v = Number(value.toFixed(4));
  if (format === 'currency') return shortAmount(v);
  if (format === 'percent') return `${v}%`;
  if (format === 'tenure' || format === 'years') return `${v}${unit === 'months' ? 'M' : 'Y'}`;
  return `${v}`;
}

/** Nearest "nice" step (1, 2, 2.5, 5 x 10^n; whole numbers only for whole-number sliders). */
function niceStep(raw, whole) {
  const exp = 10 ** Math.floor(Math.log10(raw));
  const factors = whole && exp < 10 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const f = raw / exp;
  const best = factors.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a));
  return Math.max(whole ? 1 : 0, best * exp);
}

/**
 * Regular ticks for a min / max range, the way the source spaces them: the minimum, the
 * multiples of a nice step (about five intervals) and the maximum; multiples closer than half
 * a step to the ends are dropped. 50000..5000000 → 50k, 10L, 20L, 30L, 40L, 50L.
 */
export function niceTicks(min, max, { whole = false } = {}) {
  if (!(max > min)) return [min];
  const step = niceStep((max - min) / 5, whole);
  const values = [min];
  const eps = step * 1e-9;
  for (let v = (Math.floor(min / step) + 1) * step; v < max - step / 2 - eps; v += step) {
    if (v - min > step / 2 + eps) values.push(Number(v.toFixed(6)));
  }
  values.push(max);
  return values;
}

/**
 * Authored tick cells → [{ label, value, pos }]. A cell is a label ("25L", "8%") with an optional
 * position on the track in percent: "1Cr (70%)" or "1Cr @ 70%". Cells that are not numbers are
 * ignored.
 */
export function parseTickCells(values) {
  return values.map((raw) => {
    const text = String(raw || '').trim();
    if (!text) return null;
    const at = text.match(/^(.*?)\s*(?:\(\s*(\d+(?:\.\d+)?)\s*%\s*\)|@\s*(\d+(?:\.\d+)?)\s*%)$/);
    const label = (at ? at[1] : text).trim();
    const value = parseAmount(label);
    if (!label || Number.isNaN(value)) return null;
    const posText = at ? (at[2] ?? at[3]) : null;
    return { label, value, pos: posText === null ? null : Number.parseFloat(posText) / 100 };
  }).filter(Boolean);
}

/** "Loan amount ticks" → "Loan amount"; null when the label is not a ticks row. */
export function ticksRowField(label) {
  const m = String(label || '').trim().match(/^(.*?)\s*ticks?$/i);
  return m ? m[1].trim() : null;
}

/**
 * Slider scale through the knots (min at 0, ticks with a position, max at 1): linear between
 * knots, so "10K | 25L | 50L | 75L | 1Cr (70%) | 500Cr" puts 10K..1Cr on the first 70% of the
 * track and 1Cr..500Cr on the rest (FD amount on the source). Without positioned ticks it is
 * linear from min to max. toPos(value) → 0..1, fromPos(0..1) → value.
 */
export function createScale(min, max, ticks = []) {
  const knots = [{ value: min, pos: 0 }];
  ticks.filter((t) => t.pos !== null && t.value > min && t.value < max)
    .sort((a, b) => a.value - b.value)
    .forEach((t) => {
      const last = knots[knots.length - 1];
      if (t.pos > last.pos && t.pos < 1) knots.push({ value: t.value, pos: t.pos });
    });
  knots.push({ value: max, pos: 1 });
  const piecewise = knots.length > 2;
  const segment = (key, x) => {
    const i = Math.max(0, knots.findIndex((k, j) => j > 0 && x <= k[key]) - 1);
    return [knots[i], knots[Math.min(i + 1, knots.length - 1)]];
  };
  const toPos = (value) => {
    if (!(max > min)) return 1;
    const v = Math.min(max, Math.max(min, value));
    const [a, b] = segment('value', v);
    if (b.value === a.value) return a.pos;
    return a.pos + ((v - a.value) / (b.value - a.value)) * (b.pos - a.pos);
  };
  const fromPos = (pos) => {
    const p = Math.min(1, Math.max(0, pos));
    const [a, b] = segment('pos', p);
    if (b.pos === a.pos) return a.value;
    return a.value + ((p - a.pos) / (b.pos - a.pos)) * (b.value - a.value);
  };
  return { piecewise, toPos, fromPos };
}

/**
 * Ticks to show: the authored ones (inside min..max), else regular ticks derived from min / max.
 * Each tick gets its track position from the scale.
 */
export function resolveTicks({
  min, max, authored, format, unit, whole, scale,
}) {
  const list = authored && authored.length
    ? authored.filter((t) => t.value >= min && t.value <= max)
    : niceTicks(min, max, { whole })
      .map((value) => ({ label: tickLabel(value, format, unit), value }));
  return list.map((t) => ({ ...t, pos: scale.toPos(t.value) }));
}

/**
 * Tick labels under the track (source .line-container .point): one button per tick (mouse only,
 * the slider itself is the keyboard control) that sets the slider to that value.
 * @param {string} prefix block class prefix, e.g. "calculator-fd"
 */
export function buildTicks(prefix, ticks, onPick) {
  const wrap = document.createElement('div');
  wrap.className = `${prefix}-ticks`;
  wrap.setAttribute('aria-hidden', 'true');
  ticks.forEach((tick) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `${prefix}-tick`;
    button.tabIndex = -1;
    button.style.setProperty(`--${prefix}-tick`, String(Number(tick.pos.toFixed(5))));
    const label = document.createElement('span');
    label.className = `${prefix}-tick-label`;
    label.textContent = tick.label;
    button.append(label);
    button.addEventListener('click', () => onPick(tick.value));
    wrap.append(button);
  });
  return wrap;
}

/**
 * Import helper: cells of a "<field> ticks" row from source ticks [{ label, value, left }] (left in
 * percent of the track), or null when the block would derive the same ticks from min / max
 * (same labels at linear positions; `always` returns the cells anyway). A tick gets "(n%)" only
 * where the source scale bends: the tick furthest off the line through the pinned ones is pinned
 * until all fit within 1.5% of the track.
 */
export function tickRowCells(sourceTicks, {
  min, max, format, unit, whole, always = false,
}) {
  const ticks = sourceTicks.filter((t) => t && t.label && !Number.isNaN(t.value));
  if (!ticks.length || !(max > min)) return null;
  const pinned = [];
  const knotsFor = () => pinned.map((t) => ({ value: t.value, pos: t.left / 100 }));
  for (let guard = 0; guard < ticks.length; guard += 1) {
    const scale = createScale(min, max, knotsFor());
    let worst = null;
    let worstOff = 1.5;
    ticks.forEach((t) => {
      if (pinned.includes(t) || Number.isNaN(t.left) || t.left === null) return;
      const off = Math.abs(scale.toPos(t.value) * 100 - t.left);
      if (off > worstOff) [worst, worstOff] = [t, off];
    });
    if (!worst) break;
    pinned.push(worst);
  }
  const derived = niceTicks(min, max, { whole }).map((v) => tickLabel(v, format, unit));
  const same = derived.join('|') === ticks.map((t) => t.label).join('|');
  if (!pinned.length && same && !always) return null;
  return ticks.map((t) => (pinned.includes(t) ? `${t.label} (${Number(t.left.toFixed(2))}%)` : t.label));
}

/**
 * Tick dots for the track background (source .point::after: a 2.5px dot on the track, under the
 * thumb): one radial-gradient layer per tick at the thumb centre for that value, 2.75px above the
 * track's bottom edge. Set it as `--<prefix>-dots` on the range input; the block CSS layers it
 * over the fill gradient.
 */
export function tickDots(ticks) {
  return ticks.map((t) => `radial-gradient(circle 1.5px at calc(8px + (100% - 16px) * ${Number(t.pos.toFixed(5))}) calc(100% - 2.75px), var(--icici-ink) 1.2px, transparent 1.5px)`).join(', ');
}

/** "Amount in words | no" → false; yes / on / show / true / 1 → true; null when not that row. */
export function wordsSetting(label, value) {
  if (!/^amount\s+in\s+words$/i.test(String(label || '').trim())) return null;
  return /^(yes|true|on|show|1)$/i.test(String(value || '').trim());
}
