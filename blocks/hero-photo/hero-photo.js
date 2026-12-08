import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Returns the authored image of a cell as a <picture>.
 * EDS only wraps images that are direct children of a div, so a bare
 * <img> inside a <p> is wrapped in a new <picture> here.
 * @param {Element} cell
 * @returns {Element|null}
 */
function extractPicture(cell) {
  const picture = cell.querySelector('picture');
  if (picture) return picture;
  const img = cell.querySelector('img');
  if (!img) return null;
  const pic = document.createElement('picture');
  pic.append(img);
  return pic;
}

/** Optimizes same-origin raster images only (external and SVG images are kept as authored). */
function optimizePicture(picture) {
  const img = picture.querySelector('img');
  if (!img) return picture;
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) {
    img.loading = 'eager';
    return picture;
  }
  const optimized = createOptimizedPicture(img.src, img.alt, true, [
    { media: '(min-width: 900px)', width: '2000' },
    { media: '(min-width: 600px)', width: '1200' },
    { width: '750' },
  ]);
  picture.replaceWith(optimized);
  return optimized;
}

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

/**
 * Builds the search form from a "Search | <url> | <placeholder>" row.
 * The query parameter is the URL's first empty parameter (e.g. "/search?query="), else "q".
 * @returns {Element|null}
 */
function buildSearch(cells) {
  const target = cells[1];
  const href = target.querySelector('a[href]')?.getAttribute('href') || text(target);
  if (!href) return null;
  let url;
  try {
    url = new URL(href, window.location.href);
  } catch {
    return null;
  }
  const emptyParam = [...url.searchParams.entries()].find(([, v]) => v === '');
  const name = emptyParam ? emptyParam[0] : 'q';
  url.searchParams.delete(name);

  const form = document.createElement('form');
  form.className = 'hero-photo-search';
  form.setAttribute('role', 'search');
  form.method = 'get';
  form.action = `${url.origin}${url.pathname}`;
  // keep any fixed parameters of the authored URL
  url.searchParams.forEach((value, key) => {
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = key;
    hidden.value = value;
    form.append(hidden);
  });

  const placeholder = text(cells[2]);
  const input = document.createElement('input');
  input.type = 'search';
  input.name = name;
  input.className = 'hero-photo-search-input';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', placeholder || text(cells[0]));
  if (placeholder) input.placeholder = placeholder;

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'hero-photo-search-submit';
  submit.setAttribute('aria-label', text(cells[0]));

  form.append(submit, input);
  return form;
}

/**
 * Builds the quick-link chips: one paragraph (or list item) per link, icon image + link.
 * @returns {Element|null}
 */
function buildChips(cell) {
  const items = [...cell.querySelectorAll(':scope > p, li')].filter((el) => el.querySelector('a[href]'));
  const sources = items.length ? items : [...cell.querySelectorAll('a[href]')];
  if (!sources.length) return null;

  const ul = document.createElement('ul');
  ul.className = 'hero-photo-chips';
  sources.forEach((source) => {
    const link = source.matches('a') ? source : source.querySelector('a[href]');
    const li = document.createElement('li');
    li.className = 'hero-photo-chip';
    const a = document.createElement('a');
    a.className = 'hero-photo-chip-link';
    a.href = link.href;
    if (link.title) a.title = link.title;
    if (link.target) a.target = link.target;

    const img = source.querySelector('img') || link.querySelector('img');
    if (img) {
      const icon = document.createElement('span');
      icon.className = 'hero-photo-chip-icon';
      img.alt = '';
      icon.append(img);
      a.append(icon);
    }
    const label = document.createElement('span');
    label.className = 'hero-photo-chip-label';
    label.textContent = text(link);
    a.append(label);
    li.append(a);
    ul.append(li);
  });
  return ul;
}

/**
 * Desktop pin (styles in hero-photo.css, >= 1200px only): the text column stays pinned while
 * the next section slides over it and fades out once 40% of that section is visible (or its
 * top has passed the viewport top), back in when scrolling up - source hero scrollContent.
 * Off under prefers-reduced-motion. The pin is only enabled while the text column fits the
 * hero's min-height, so its negative bottom margin can never shorten the hero.
 * @param {Element} block
 * @param {Element} inner
 */
function setupPin(block, inner) {
  const next = block.closest('.section')?.nextElementSibling;
  if (!next || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  new ResizeObserver(() => {
    const minHeight = parseFloat(getComputedStyle(block).minHeight) || 0;
    block.classList.toggle('hero-photo-pin', inner.offsetHeight <= minHeight + 1);
  }).observe(inner);

  const threshold = Array.from({ length: 21 }, (_, i) => i / 20);
  new IntersectionObserver(([entry]) => {
    const out = entry.intersectionRatio >= 0.4 || entry.boundingClientRect.top <= 0;
    block.classList.toggle('hero-photo-out', out);
  }, { threshold }).observe(next);
}

/**
 * Hero (photo): full-bleed background photo with headline, text and CTA over it,
 * an optional search form and an optional row of icon quick-link chips.
 * Rows (any order): [image], [content: H1, text, CTAs], [quick links],
 * ["Search" | url | placeholder].
 * @param {Element} block
 */
export default function decorate(block) {
  let picture = null;
  let content = null;
  let chips = null;
  let search = null;

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const first = cells[0] || row;
    if (cells.length >= 2 && /^search$/i.test(text(first))) {
      if (!search) search = buildSearch(cells);
      return;
    }
    const hasText = text(row).length > 0;
    const hasImage = !!row.querySelector('picture, img');
    if (!picture && hasImage && !hasText) {
      picture = extractPicture(first);
      return;
    }
    if (!content && first.querySelector('h1, h2, h3')) {
      content = first;
      return;
    }
    // quick links: every entry is a link (usually with an icon)
    const linkParas = [...first.querySelectorAll(':scope > p, li')];
    const allLinks = linkParas.length > 0 && linkParas.every((p) => p.querySelector('a[href]')
      && text(p) === text(p.querySelector('a[href]')));
    if (!chips && allLinks && (hasImage || !content)) {
      chips = buildChips(first);
      return;
    }
    if (!content && hasText) content = first;
  });

  const inner = document.createElement('div');
  inner.className = 'hero-photo-inner';

  const contentCol = document.createElement('div');
  contentCol.className = 'hero-photo-content';
  if (content) {
    contentCol.append(...content.childNodes);
    // group CTA paragraphs into one row
    const group = contentCol.querySelector(':scope > .button-group');
    if (group) {
      group.classList.add('hero-photo-actions');
    } else {
      const ctas = [...contentCol.querySelectorAll(':scope > p')]
        .filter((p) => p.classList.contains('button-wrapper') || p.classList.contains('button-container')
          || p.querySelector(':scope > strong > a, :scope > em > a'));
      if (ctas.length) {
        const actions = document.createElement('div');
        actions.className = 'hero-photo-actions';
        ctas[0].before(actions);
        actions.append(...ctas);
      }
    }
  }
  inner.append(contentCol);

  if (search || chips) {
    const bottom = document.createElement('div');
    bottom.className = 'hero-photo-bottom';
    if (search) bottom.append(search);
    if (chips) bottom.append(chips);
    inner.append(bottom);
  }

  const children = [];
  if (picture) {
    const media = document.createElement('div');
    media.className = 'hero-photo-media';
    media.append(optimizePicture(picture));
    children.push(media);
  } else {
    block.classList.add('hero-photo-no-image');
  }
  children.push(inner);
  block.replaceChildren(...children);
  setupPin(block, inner);
}
