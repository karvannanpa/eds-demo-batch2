import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Cards (product): product cards with card art (or a coloured title band), badge,
 * "Best for" pill, tagline, feature bullets and CTAs, in a scroll-snap carousel.
 * Option "catalogue": a filterable grid; a third cell per row lists the card's
 * categories (comma separated) and the block builds the filter chips from them.
 */

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

const isLinkOnly = (p) => {
  const links = [...p.querySelectorAll('a[href]')];
  return links.length > 0 && links.map(text).join(' ') === text(p);
};

const isImageCell = (cell) => !!cell.querySelector('img') && !text(cell);

function optimizeImages(root) {
  root.querySelectorAll('img').forEach((img) => {
    // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
    let picture = img.closest('picture');
    if (!picture) {
      picture = document.createElement('picture');
      img.replaceWith(picture);
      picture.append(img);
    }
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    picture.replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });
}

/** Classifies the body cell children with semantic classes. */
function decorateBody(body, catalogue) {
  let title = null;
  let actions = null;
  [...body.children].forEach((el) => {
    if (/^H[1-3]$/.test(el.tagName) && !title) {
      title = el;
      el.classList.add('cards-product-title');
      return;
    }
    if (/^H[4-6]$/.test(el.tagName)) {
      el.classList.add('cards-product-tagline');
      return;
    }
    if (el.tagName === 'UL' || el.tagName === 'OL') {
      el.classList.add('cards-product-features');
      return;
    }
    if (el.tagName !== 'P') return;
    if (!text(el) && !el.querySelector('img')) {
      el.remove();
      return;
    }
    if (isLinkOnly(el)) {
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'cards-product-actions';
        el.before(actions);
      }
      const primary = el.querySelector('strong a, a.button.primary, a.button:not(.secondary)');
      el.classList.add('cards-product-cta', primary ? 'cards-product-cta-primary' : 'cards-product-cta-secondary');
      actions.append(el);
      return;
    }
    if (!title) {
      el.classList.add('cards-product-badge');
    } else if (catalogue) {
      el.classList.add('cards-product-tagline');
    } else if (!body.querySelector('.cards-product-label, .cards-product-tagline, .cards-product-features')) {
      el.classList.add('cards-product-label');
    } else {
      el.classList.add('cards-product-text');
    }
  });
  return title;
}

function buildCarouselNav(block, track) {
  const nav = document.createElement('div');
  nav.className = 'cards-product-nav';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'cards-product-prev';
  prev.setAttribute('aria-label', 'Previous cards');
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'cards-product-next';
  next.setAttribute('aria-label', 'Next cards');
  nav.append(prev, next);

  const step = () => {
    const card = track.firstElementChild;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
  };
  const update = () => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
    nav.hidden = max <= 1;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  let timer;
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(update, 80);
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(update).observe(track);
  update();
  block.append(nav);
}

function buildFilters(block, cards) {
  const categories = [];
  cards.forEach((card) => {
    (card.dataset.categories || '').split('|').filter(Boolean).forEach((c) => {
      if (!categories.includes(c)) categories.push(c);
    });
  });
  if (!categories.length) return;

  const filters = document.createElement('div');
  filters.className = 'cards-product-filters';
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Filter cards by category');

  const chips = ['All', ...categories].map((label, i) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'cards-product-filter';
    chip.textContent = label;
    chip.dataset.category = i === 0 ? '' : label;
    filters.append(chip);
    return chip;
  });
  const select = (chip) => {
    const { category } = chip.dataset;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    cards.forEach((card) => {
      card.hidden = !!category && !card.dataset.categories.split('|').includes(category);
    });
  };
  chips.forEach((chip) => chip.addEventListener('click', () => select(chip)));
  select(chips[0]);
  block.prepend(filters);
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  const catalogue = block.classList.contains('catalogue');
  const list = document.createElement('ul');
  list.className = 'cards-product-list';
  let viewAll = null;
  let bandCount = 0;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length >= 2 && /^view all$/i.test(text(cells[0]))) {
      viewAll = document.createElement('div');
      viewAll.className = 'cards-product-view-all';
      viewAll.append(...cells[1].childNodes);
      return;
    }
    if (!text(row) && !row.querySelector('img')) return;

    const card = document.createElement('li');
    card.className = 'cards-product-card';
    let categoryCell = null;
    if (catalogue && cells.length >= 3) categoryCell = cells.pop();
    else if (catalogue && cells.length === 2 && !isImageCell(cells[0])
      && !cells[1].querySelector('h1, h2, h3, a')) categoryCell = cells.pop();
    if (categoryCell) {
      card.dataset.categories = text(categoryCell).split(/\s*[,;|]\s*/)
        .filter((c) => c && !/^all$/i.test(c)).join('|');
    }

    const image = cells.find(isImageCell);
    // Body = the first non-image cell with content (the image cell may be authored empty)
    const body = cells.find((c) => c !== image && (text(c) || c.children.length))
      || document.createElement('div');
    if (image) {
      image.className = 'cards-product-image';
      card.append(image);
    }
    body.className = 'cards-product-body';
    const title = decorateBody(body, catalogue);
    if (!image && title && !catalogue) {
      // No card art: the title sits in a coloured header band
      const band = document.createElement('div');
      band.className = 'cards-product-band';
      band.append(title);
      card.append(band);
      // colour cycle: orange, maroon, navy, orange (index among banded cards)
      card.classList.add('cards-product-card-banded', `cards-product-band-${(bandCount % 4) + 1}`);
      bandCount += 1;
    }
    card.append(body);
    list.append(card);
  });

  optimizeImages(list);
  // the card art also paints its own blurred glow underneath (source "__shadow" strip)
  list.querySelectorAll('.cards-product-image img').forEach((img) => {
    const src = img.currentSrc || img.src;
    if (src) img.closest('.cards-product-image').style.setProperty('--cards-product-art', `url("${src}")`);
  });
  block.replaceChildren(list);
  if (viewAll) block.append(viewAll);

  const cards = [...list.children];
  if (catalogue) buildFilters(block, cards);
  else if (cards.length > 1) buildCarouselNav(block, list);
}
