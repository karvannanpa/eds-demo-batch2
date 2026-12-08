import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Cards (video library): filterable grid of video cards.
 * Rows: [image, body] per video. Body: "Category | Subcategory" paragraph and a
 * heading with the title link. Optional settings rows (first cell is the key):
 *   Search    | <placeholder>
 *   No results | <message shown when nothing matches>
 *   Load more | <button label>
 *
 * The block builds: search over titles, All / Favourites (localStorage, shared
 * with cards-video-carousel), a two-level product type dropdown built from the
 * category lines (a bottom sheet on mobile), Clear All, and progressive reveal
 * of 9 cards at a time with a load-more button. Option "auto-load" also reveals
 * the next cards when the end of the grid scrolls into view.
 *
 * Built for 200+ rows: rows are parsed into plain data once; card DOM (and the
 * optimised picture) is created only when a card is first shown, then reused.
 */

const PAGE_SIZE = 9;
const FAVOURITES_KEY = 'icici-video-favourites';
const FAVOURITES_EVENT = 'icici-video-favourites-change';
const SETTINGS = {
  search: /^search$/i,
  noResults: /^no results?$/i,
  loadMore: /^load more$/i,
};
const DESKTOP = '(width >= 900px)';

let instanceCount = 0;

const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');
const normalise = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const keyOf = (category, subcategory) => `${category}\u0000${subcategory || ''}`;

const videoId = (href) => {
  try {
    return new URL(href, window.location.href).pathname.replace(/\/$/, '');
  } catch {
    return href;
  }
};

function readFavourites() {
  try {
    const list = JSON.parse(window.localStorage.getItem(FAVOURITES_KEY) || '[]');
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

function writeFavourites(set) {
  try {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify([...set]));
  } catch {
    // storage full or disabled: the heart still toggles for this page view
  }
  window.dispatchEvent(new CustomEvent(FAVOURITES_EVENT));
}

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

/* ---------- parsing ---------- */

function parseRows(block) {
  const settings = {};
  const items = [];
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const first = cells[0];
    if (!first) return;
    const key = Object.keys(SETTINGS).find((k) => SETTINGS[k].test(text(first)));
    if (key && cells.length >= 2 && !first.querySelector('img')) {
      [, settings[key]] = cells;
      return;
    }
    const imageCell = cells.find((c) => c.querySelector('img') && !text(c)) || null;
    const body = cells.find((c) => c !== imageCell) || null;
    if (!body) return;
    const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
    const link = (heading && heading.querySelector('a[href]')) || body.querySelector('a[href]');
    const title = text(heading) || text(link);
    if (!title) return;
    // category line: first plain paragraph above the heading
    const paragraphs = [...body.children];
    const headingIndex = heading ? paragraphs.findIndex((c) => c.contains(heading)) : -1;
    const categoryEl = paragraphs.find((p, i) => p.tagName === 'P' && !p.querySelector('a')
      && text(p) && (headingIndex < 0 || i < headingIndex));
    const [category = '', subcategory = ''] = text(categoryEl).split('|').map((s) => s.trim());
    items.push({
      title,
      search: normalise(title),
      href: link ? link.href : '',
      id: link ? videoId(link.href) : normalise(title),
      category,
      subcategory,
      key: keyOf(category, subcategory),
      imageCell,
      body,
      heading,
      categoryEl,
      card: null,
    });
  });
  return { settings, items };
}

/** Category → ordered subcategories, in authored order. */
function categoryTree(items) {
  const tree = new Map();
  items.forEach(({ category, subcategory }) => {
    if (!category) return;
    if (!tree.has(category)) tree.set(category, []);
    const subs = tree.get(category);
    if (subcategory && !subs.includes(subcategory)) subs.push(subcategory);
  });
  return tree;
}

/* ---------- card ---------- */

function optimizeImage(cell) {
  const img = cell.querySelector('img');
  if (!img) return null;
  let picture = img.closest('picture');
  // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
  if (!picture) {
    picture = document.createElement('picture');
    picture.append(img);
  }
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) {
    img.loading = 'lazy';
    return picture;
  }
  return createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
}

function buildCard(item, favourites) {
  const li = el('li', 'cards-video-library-card');
  if (item.imageCell) {
    const image = el('div', 'cards-video-library-card-image');
    const picture = optimizeImage(item.imageCell);
    if (picture) {
      if (item.href) {
        // thumbnail opens the same video; one tab stop per card
        const a = el('a');
        a.href = item.href;
        a.tabIndex = -1;
        a.setAttribute('aria-hidden', 'true');
        a.append(picture);
        image.append(a);
      } else {
        image.append(picture);
      }
    }
    li.append(image);
  }

  const { body } = item;
  body.className = 'cards-video-library-card-body';
  [...body.querySelectorAll(':scope > p')].forEach((p) => {
    if (!text(p) && !p.querySelector('img')) p.remove();
  });
  if (item.categoryEl) {
    item.categoryEl.className = 'cards-video-library-category';
    if (item.subcategory) {
      // "Personal | Activations" → two spans, as the source
      item.categoryEl.replaceChildren(
        el('span', 'cards-video-library-category-main', item.category),
        ' | ',
        el('span', 'cards-video-library-category-sub', item.subcategory),
      );
    }
  }
  if (item.heading) item.heading.classList.add('cards-video-library-title');

  const actions = el('div', 'cards-video-library-actions');
  const heart = el('button', 'cards-video-library-favourite');
  heart.type = 'button';
  heart.dataset.video = item.id;
  heart.setAttribute('aria-label', `Save to favourites: ${item.title}`);
  heart.setAttribute('aria-pressed', String(favourites.has(item.id)));
  actions.append(heart);
  body.append(actions);
  li.append(body);
  return li;
}

/* ---------- decorate ---------- */

/**
 * @param {Element} block
 */
export default function decorate(block) {
  instanceCount += 1;
  const id = `cards-video-library-${instanceCount}`;
  const { settings, items } = parseRows(block);
  const tree = categoryTree(items);
  let favourites = readFavourites();

  /* state */
  const state = {
    query: '',
    favouritesOnly: false,
    selected: new Set(), // keyOf(category, subcategory)
    shown: PAGE_SIZE,
  };
  let matches = items;

  /* ---- filter card ---- */
  const filter = el('div', 'cards-video-library-filter');
  const head = el('div', 'cards-video-library-filter-head');
  const heading = el('p', 'cards-video-library-filter-title', 'Filter');
  const clear = el('button', 'cards-video-library-clear', 'Clear All');
  clear.type = 'button';
  head.append(heading, clear);

  const tools = el('div', 'cards-video-library-tools');
  const searchWrap = el('div', 'cards-video-library-search');
  const searchLabel = el('label', 'cards-video-library-sr-only', 'Search videos');
  const search = el('input', 'cards-video-library-search-input');
  search.type = 'search';
  search.id = `${id}-search`;
  search.autocomplete = 'off';
  search.placeholder = text(settings.search) || 'Searching for a specific video?';
  searchLabel.htmlFor = search.id;
  searchWrap.append(searchLabel, search);

  const openSheet = el('button', 'cards-video-library-open-filters');
  openSheet.type = 'button';
  openSheet.setAttribute('aria-label', 'Filters');
  openSheet.setAttribute('aria-haspopup', 'dialog');

  /* panel: video type + product type (inline on desktop, in a sheet on mobile) */
  const panel = el('div', 'cards-video-library-panel');

  const typeGroup = el('div', 'cards-video-library-group');
  typeGroup.setAttribute('role', 'group');
  const typeLabel = el('p', 'cards-video-library-group-label', 'By Video Type');
  typeLabel.id = `${id}-type-label`;
  typeGroup.setAttribute('aria-labelledby', typeLabel.id);
  const typeList = el('div', 'cards-video-library-types');
  const allButton = el('button', 'cards-video-library-type', 'All');
  const favButton = el('button', 'cards-video-library-type', 'Favourites');
  [allButton, favButton].forEach((b) => {
    b.type = 'button';
    typeList.append(b);
  });
  typeGroup.append(typeLabel, typeList);
  panel.append(typeGroup);

  const productGroup = el('div', 'cards-video-library-group cards-video-library-product');
  const productLabel = el('p', 'cards-video-library-group-label', 'By Product Type');
  productLabel.id = `${id}-product-label`;
  const dropdown = el('button', 'cards-video-library-dropdown');
  dropdown.type = 'button';
  dropdown.setAttribute('aria-expanded', 'false');
  dropdown.setAttribute('aria-controls', `${id}-menu`);
  const placeholder = 'Select a Product Type';
  const dropdownText = el('span', 'cards-video-library-dropdown-text', placeholder);
  dropdownText.id = `${id}-product-value`;
  dropdown.setAttribute('aria-labelledby', `${productLabel.id} ${dropdownText.id}`);
  dropdown.append(dropdownText);
  const menu = el('div', 'cards-video-library-menu');
  menu.id = `${id}-menu`;
  menu.hidden = true;

  const menuList = el('ul', 'cards-video-library-menu-list');
  const parentBoxes = [];
  const childBoxes = [];
  let n = 0;
  tree.forEach((subs, category) => {
    n += 1;
    const li = el('li', 'cards-video-library-menu-group');
    const row = el('div', 'cards-video-library-menu-parent');
    const box = el('input', 'cards-video-library-checkbox');
    box.type = 'checkbox';
    box.id = `${id}-cat-${n}`;
    box.dataset.category = category;
    const label = el('label', '', category);
    label.htmlFor = box.id;
    row.append(box, label);
    li.append(row);
    parentBoxes.push(box);
    if (subs.length) {
      const toggle = el('button', 'cards-video-library-menu-toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', `Show ${category} product types`);
      toggle.setAttribute('aria-controls', `${box.id}-subs`);
      row.prepend(toggle);
      const sub = el('ul', 'cards-video-library-menu-subs');
      sub.id = `${box.id}-subs`;
      subs.forEach((subcategory, i) => {
        const subLi = el('li');
        const subBox = el('input', 'cards-video-library-checkbox');
        subBox.type = 'checkbox';
        subBox.id = `${box.id}-${i + 1}`;
        subBox.dataset.category = category;
        subBox.dataset.subcategory = subcategory;
        const subLabel = el('label', '', subcategory);
        subLabel.htmlFor = subBox.id;
        subLi.append(subBox, subLabel);
        sub.append(subLi);
        childBoxes.push(subBox);
      });
      li.append(sub);
      toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        sub.hidden = !open;
      });
    }
    menuList.append(li);
  });
  menu.append(menuList);
  productGroup.append(productLabel, dropdown, menu);
  if (tree.size) panel.append(productGroup);

  const sheetHead = el('div', 'cards-video-library-sheet-head');
  const sheetTitle = el('h2', 'cards-video-library-sheet-title', 'Filter');
  sheetTitle.id = `${id}-sheet-title`;
  const sheetClose = el('button', 'cards-video-library-sheet-close');
  sheetClose.type = 'button';
  sheetClose.setAttribute('aria-label', 'Close filters');
  sheetHead.append(sheetClose, sheetTitle);
  const sheetSubmit = el('button', 'cards-video-library-sheet-submit', 'Show results');
  sheetSubmit.type = 'button';
  const sheet = el('dialog', 'cards-video-library-sheet');
  sheet.setAttribute('aria-labelledby', sheetTitle.id);
  const sheetBody = el('div', 'cards-video-library-sheet-body');
  sheet.append(sheetHead, sheetBody, sheetSubmit);

  tools.append(searchWrap, openSheet, panel);
  filter.append(head, tools, sheet);

  /* ---- results ---- */
  const status = el('p', 'cards-video-library-sr-only');
  status.setAttribute('role', 'status');
  const grid = el('ul', 'cards-video-library-grid');
  grid.id = `${id}-grid`;
  const empty = el('div', 'cards-video-library-empty');
  const { noResults } = settings;
  if (noResults && text(noResults)) empty.append(...noResults.childNodes);
  else empty.append(el('p', '', 'No videos found.'));
  empty.hidden = true;
  const more = el('div', 'cards-video-library-more');
  const moreButton = el('button', 'cards-video-library-more-button', text(settings.loadMore) || 'Load more');
  moreButton.type = 'button';
  moreButton.setAttribute('aria-controls', grid.id);
  more.append(moreButton);

  block.replaceChildren(filter, status, grid, empty, more);

  /* ---- filtering + rendering ---- */
  const cardFor = (item) => {
    if (!item.card) item.card = buildCard(item, favourites);
    return item.card;
  };

  const renderCards = (from) => {
    const slice = matches.slice(from, state.shown);
    const fragment = document.createDocumentFragment();
    slice.forEach((item) => fragment.append(cardFor(item)));
    if (from === 0) grid.replaceChildren(fragment);
    else grid.append(fragment);
    const visible = Math.min(state.shown, matches.length);
    more.hidden = visible >= matches.length;
    empty.hidden = matches.length > 0;
    grid.hidden = matches.length === 0;
    status.textContent = matches.length
      ? `Showing ${visible} of ${matches.length} videos`
      : text(empty);
    return slice;
  };

  const apply = () => {
    const words = normalise(state.query).split(/\s+/).filter(Boolean);
    matches = items.filter((item) => {
      if (state.favouritesOnly && !favourites.has(item.id)) return false;
      if (state.selected.size && !state.selected.has(item.key)
        && !state.selected.has(keyOf(item.category))) return false;
      return words.every((w) => item.search.includes(w));
    });
    state.shown = PAGE_SIZE;
    renderCards(0);
  };

  const renderTypes = () => {
    allButton.setAttribute('aria-pressed', String(!state.favouritesOnly));
    favButton.setAttribute('aria-pressed', String(state.favouritesOnly));
  };

  /** Syncs parent checkboxes (checked / mixed) and the dropdown summary. */
  const renderProducts = () => {
    parentBoxes.forEach((box) => {
      const subs = childBoxes.filter((c) => c.dataset.category === box.dataset.category);
      if (!subs.length) return;
      const checked = subs.filter((c) => c.checked).length;
      box.checked = checked === subs.length;
      box.indeterminate = checked > 0 && checked < subs.length;
    });
    const labels = [];
    parentBoxes.forEach((box) => {
      const subs = childBoxes.filter((c) => c.dataset.category === box.dataset.category);
      if (box.checked) labels.push(box.dataset.category);
      else subs.filter((c) => c.checked).forEach((c) => labels.push(c.dataset.subcategory));
    });
    dropdownText.textContent = labels.length ? labels.join(', ') : placeholder;
    dropdown.classList.toggle('cards-video-library-dropdown-selected', labels.length > 0);
  };

  const readProducts = () => {
    state.selected.clear();
    childBoxes.forEach((c) => {
      if (c.checked) state.selected.add(keyOf(c.dataset.category, c.dataset.subcategory));
    });
    // whole category: also matches its items without a subcategory line
    parentBoxes.forEach((box) => {
      if (box.checked) state.selected.add(keyOf(box.dataset.category));
    });
  };

  menu.addEventListener('change', (e) => {
    const box = e.target;
    if (!box.matches('input[type="checkbox"]')) return;
    if (!box.dataset.subcategory) {
      childBoxes.filter((c) => c.dataset.category === box.dataset.category)
        .forEach((c) => { c.checked = box.checked; });
    }
    renderProducts();
    readProducts();
    apply();
  });

  const setMenu = (open) => {
    menu.hidden = !open;
    dropdown.setAttribute('aria-expanded', String(open));
  };
  dropdown.addEventListener('click', () => setMenu(menu.hidden));
  productGroup.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden && window.matchMedia(DESKTOP).matches) {
      e.stopPropagation();
      setMenu(false);
      dropdown.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !productGroup.contains(e.target) && window.matchMedia(DESKTOP).matches) {
      setMenu(false);
    }
  });

  let searchTimer;
  search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = search.value;
      apply();
    }, 150);
  });

  allButton.addEventListener('click', () => {
    state.favouritesOnly = false;
    renderTypes();
    apply();
  });
  favButton.addEventListener('click', () => {
    favourites = readFavourites();
    state.favouritesOnly = true;
    renderTypes();
    apply();
  });

  clear.addEventListener('click', () => {
    clearTimeout(searchTimer);
    search.value = '';
    state.query = '';
    state.favouritesOnly = false;
    [...parentBoxes, ...childBoxes].forEach((box) => {
      box.checked = false;
      box.indeterminate = false;
    });
    state.selected.clear();
    renderTypes();
    renderProducts();
    apply();
  });

  const loadMore = (moveFocus) => {
    if (state.shown >= matches.length) return;
    const from = state.shown;
    state.shown += PAGE_SIZE;
    const added = renderCards(from);
    // keyboard users continue from the first new card
    if (moveFocus && added[0]) {
      added[0].card.querySelector('a[href]:not([tabindex="-1"])')?.focus();
    }
  };
  moreButton.addEventListener('click', () => loadMore(true));

  if (block.classList.contains('auto-load') && 'IntersectionObserver' in window) {
    const sentinel = el('div', 'cards-video-library-sentinel');
    sentinel.setAttribute('aria-hidden', 'true');
    more.before(sentinel);
    // fires each time the sentinel scrolls into view; the new cards push it out
    // again (scroll anchoring is off for the load-more area, see CSS)
    new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && !grid.hidden) loadMore(false);
    }, { rootMargin: '200px 0px' }).observe(sentinel);
  }

  /* favourites: hearts (event delegation), other blocks, other tabs */
  grid.addEventListener('click', (e) => {
    const heart = e.target.closest('.cards-video-library-favourite');
    if (!heart) return;
    favourites = readFavourites();
    if (favourites.has(heart.dataset.video)) favourites.delete(heart.dataset.video);
    else favourites.add(heart.dataset.video);
    // the card stays until the next filter change, so focus is not lost
    writeFavourites(favourites);
  });
  const syncFavourites = () => {
    favourites = readFavourites();
    items.forEach((item) => {
      item.card?.querySelector('.cards-video-library-favourite')
        ?.setAttribute('aria-pressed', String(favourites.has(item.id)));
    });
  };
  window.addEventListener(FAVOURITES_EVENT, syncFavourites);
  window.addEventListener('storage', (e) => {
    if (e.key === FAVOURITES_KEY) syncFavourites();
  });

  /* mobile: the panel moves into a bottom sheet (native modal dialog) */
  const desktop = window.matchMedia(DESKTOP);
  const closeSheet = () => {
    if (sheet.open) sheet.close();
  };
  sheet.addEventListener('close', () => {
    tools.append(panel);
    setMenu(false);
    openSheet.focus();
  });
  openSheet.addEventListener('click', () => {
    sheetBody.append(panel);
    setMenu(true);
    sheet.showModal();
  });
  sheetClose.addEventListener('click', closeSheet);
  sheetSubmit.addEventListener('click', closeSheet);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) closeSheet(); // backdrop
  });
  desktop.addEventListener('change', closeSheet);

  renderTypes();
  renderProducts();
  apply();
}
