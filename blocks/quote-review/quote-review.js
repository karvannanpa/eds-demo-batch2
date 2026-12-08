const RATING_RE = /^(\d+(?:[.,]\d+)?)\s*(?:\/\s*5|stars?|★)?$/i;

/**
 * Splits an attribution cell into avatar initial, reviewer name and rating.
 * Accepts separate paragraphs ("D" / "Dr Priya" / "4.2") or one line ("Dr Priya 4.2").
 * @param {Element} cell
 */
function parseAttribution(cell) {
  const parts = [...cell.querySelectorAll('p, li')]
    .map((el) => el.textContent.trim())
    .filter(Boolean);
  if (!parts.length) {
    parts.push(...cell.textContent.split(/\n+/).map((t) => t.trim()).filter(Boolean));
  }

  let initial = '';
  let rating = '';
  const names = [];
  parts.forEach((part) => {
    if (!rating && RATING_RE.test(part)) {
      [, rating] = part.match(RATING_RE);
    } else if (!initial && part.length === 1) {
      initial = part;
    } else {
      // trailing rating on the name line
      const m = part.match(/^(.*?)\s+(\d(?:[.,]\d+)?)$/);
      if (m && !rating) {
        names.push(m[1]);
        [, , rating] = m;
      } else {
        names.push(part);
      }
    }
  });
  const name = names.join(' ');
  if (!initial && name) initial = name.charAt(0);
  return { initial: initial.toUpperCase(), name, rating: rating.replace(',', '.') };
}

function buildReview(quoteCell, attributionCell) {
  const figure = document.createElement('figure');
  figure.className = 'quote-review-item';

  const { initial, name, rating } = attributionCell
    ? parseAttribution(attributionCell)
    : { initial: '', name: '', rating: '' };

  if (initial || name || rating) {
    const header = document.createElement('figcaption');
    header.className = 'quote-review-header';
    if (initial) {
      const avatar = document.createElement('span');
      avatar.className = 'quote-review-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = initial;
      header.append(avatar);
    }
    if (name) {
      const nameEl = document.createElement('span');
      nameEl.className = 'quote-review-name';
      nameEl.textContent = name;
      header.append(nameEl);
    }
    if (rating) {
      const ratingEl = document.createElement('span');
      ratingEl.className = 'quote-review-rating';
      ratingEl.setAttribute('aria-label', `Rated ${rating} out of 5`);
      const value = document.createElement('span');
      value.className = 'quote-review-rating-value';
      value.setAttribute('aria-hidden', 'true');
      value.textContent = rating;
      const star = document.createElement('span');
      star.className = 'quote-review-star';
      star.setAttribute('aria-hidden', 'true');
      ratingEl.append(value, star);
      header.append(ratingEl);
    }
    figure.append(header);
  }

  const quote = document.createElement('blockquote');
  quote.className = 'quote-review-quote';
  if (quoteCell) quote.append(...quoteCell.childNodes);
  figure.append(quote);
  return figure;
}

/** The attribution cell is the short one (initial, name, rating); the quote is the long one. */
function orderCells(a, b) {
  return a.textContent.trim().length >= b.textContent.trim().length ? [a, b] : [b, a];
}

/**
 * Quote (review): customer review card with initial avatar, name, rating and quote.
 * Rows: [quote], [attribution]  (one review per block)
 *   or: [quote | attribution] per row (several reviews per block).
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children].filter((row) => row.textContent.trim());
  const reviews = [];

  if (rows.some((row) => row.children.length >= 2)) {
    rows.forEach((row) => {
      const cells = [...row.children].filter((c) => c.textContent.trim());
      if (cells.length >= 2) {
        const [quote, attribution] = orderCells(cells[0], cells[1]);
        reviews.push(buildReview(quote, attribution));
      } else if (cells.length === 1) {
        reviews.push(buildReview(cells[0], null));
      }
    });
  } else {
    const cells = rows.map((row) => row.querySelector(':scope > div') || row);
    for (let i = 0; i < cells.length; i += 2) {
      reviews.push(buildReview(cells[i], cells[i + 1] || null));
    }
  }

  if (reviews.length > 1) block.classList.add('quote-review-multiple');
  block.replaceChildren(...reviews);
}
