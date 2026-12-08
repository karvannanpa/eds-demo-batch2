// footer.plain.html section order: brand + country sites + back to top, link groups,
// feature band (apps, social, notices), legal links + copyright
const SECTION_NAMES = ['top', 'links', 'features', 'bottom'];

const SOCIAL_HOSTS = /(^|\.)(facebook|linkedin|twitter|x|instagram|youtube)\.com$/;
const APP_STORE_HOSTS = /^(apps\.apple\.com|play\.google\.com)$/;

// desktop layout from 900px; between 900px and 1200px only the first row of link columns shows
const isDesktop = window.matchMedia('(width >= 900px)');
const FIRST_ROW_COLUMNS = 4;

/**
 * Fetches the footer fragment. Metadata-independent dual fetch:
 * /content (local aem up) first, then the site root (DA / EDS production).
 * Parsed with DOMParser so no image starts loading before paths are resolved.
 * @returns {Promise<Document|null>}
 */
async function fetchFooter() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
  // image paths in the fragment are relative to the fragment, not to the page
  const base = new URL(resp.url, window.location.href);
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/\/)/.test(src)) img.setAttribute('src', new URL(src, base).href);
    img.setAttribute('loading', 'lazy');
  });
  return doc;
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function hostOf(link) {
  try {
    return new URL(link.href, window.location.href).host;
  } catch (e) {
    return '';
  }
}

/** Other sites and file downloads open in a new tab. */
function decorateLinkTargets(root) {
  root.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href');
    if (/^(tel:|mailto:|#)/.test(href)) return;
    const external = hostOf(a) !== window.location.host;
    if (external || /\.pdf($|\?)/i.test(href)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
  });
}

/* ------------------------------------------------------------------ */
/* top band: brand, country websites dropdown, back to top            */
/* ------------------------------------------------------------------ */

function lockScroll(lock) {
  document.body.style.overflow = lock ? 'hidden' : '';
}

/**
 * Country sites selector: a dropdown below the trigger on desktop,
 * a bottom sheet with title, close button and overlay below 900px.
 */
function buildDropdown(label, title, list) {
  const wrapper = el('div', 'footer-locale');
  const labelText = label ? label.textContent.trim() : '';
  if (label) wrapper.append(el('p', 'footer-locale-label', labelText));

  const panelId = 'footer-locale-panel';
  list.className = 'footer-locale-list';
  const panel = el('div', 'footer-locale-panel');
  panel.id = panelId;
  panel.hidden = true;
  const close = el('button', 'footer-locale-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close');
  panel.append(close);
  if (title) {
    title.className = 'footer-locale-title';
    panel.append(title);
  }
  panel.append(list);
  const overlay = el('div', 'footer-locale-overlay');
  overlay.hidden = true;

  const trigger = el('button', 'footer-locale-trigger');
  trigger.type = 'button';
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', panelId);
  if (labelText) trigger.setAttribute('aria-label', labelText);
  // the current site is the entry that links to this site's home page
  const current = [...list.querySelectorAll('a')].find((a) => hostOf(a) === window.location.host)
    || list.querySelector('a');
  const currentImg = current && current.querySelector('img');
  if (currentImg) {
    const flag = currentImg.cloneNode(true);
    flag.alt = '';
    flag.removeAttribute('loading');
    trigger.append(flag);
  }
  trigger.append(el('span', 'footer-locale-chevron'));

  const isOpen = () => trigger.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
    overlay.hidden = !open;
    // the bottom sheet (below desktop) locks the page behind it
    lockScroll(open && !isDesktop.matches);
  };
  trigger.addEventListener('click', () => setOpen(!isOpen()));
  close.addEventListener('click', () => {
    setOpen(false);
    trigger.focus();
  });
  overlay.addEventListener('click', () => setOpen(false));
  document.addEventListener('click', (e) => {
    if (isOpen() && !wrapper.contains(e.target)) setOpen(false);
  });
  wrapper.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      trigger.focus();
    }
  });
  isDesktop.addEventListener('change', () => { if (isOpen()) setOpen(false); });

  wrapper.append(el('div', 'footer-locale-select', trigger, panel), overlay);
  return wrapper;
}

function buildBackToTop(p) {
  const button = el('button', 'footer-back-to-top', el('span', 'footer-back-to-top-label', p.textContent.trim()));
  button.type = 'button';
  button.append(el('span', 'footer-back-to-top-icon'));
  button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  return button;
}

function decorateTop(section) {
  const children = [...section.children];
  const list = children.find((c) => c.tagName === 'UL');
  const brand = children.find((c) => c.tagName === 'P' && c.querySelector('a img'));
  const listIndex = children.indexOf(list);
  const before = list ? children.slice(0, listIndex).reverse() : [];
  const label = before.find((c) => c.tagName === 'P' && !c.querySelector('a'));
  const title = before.find((c) => /^H[1-6]$/.test(c.tagName));
  const action = children.slice(listIndex + 1).find((c) => c.tagName === 'P' && !c.querySelector('a'));

  section.textContent = '';
  if (brand) {
    brand.className = 'footer-brand';
    section.append(brand);
  }
  const tools = el('div', 'footer-top-tools');
  if (list) tools.append(buildDropdown(label, title, list));
  if (action) tools.append(buildBackToTop(action));
  section.append(tools);
}

/* ------------------------------------------------------------------ */
/* link groups: heading + list (or heading + contact copy)             */
/* ------------------------------------------------------------------ */

/** Below desktop each link list collapses behind a toggle; one group open at a time. */
function buildAccordion(section, group, heading, list, index) {
  const panelId = `footer-group-panel-${index}`;
  list.id = panelId;
  const toggle = el('button', 'footer-group-toggle', el('span', '', heading.textContent.trim()), el('span', 'footer-group-chevron'));
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', panelId);
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    section.querySelectorAll('.footer-group-toggle[aria-expanded="true"]').forEach((other) => {
      other.setAttribute('aria-expanded', 'false');
      other.closest('.footer-group').classList.remove('is-open');
    });
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    group.classList.toggle('is-open', open);
  });
  heading.after(toggle);
}

/** Small desktop: columns after the first row hide behind a "view more" toggle. */
function buildMoreToggle(section, label) {
  const button = el('button', 'footer-more-toggle', el('span', '', label.textContent.trim()), el('span', 'footer-more-chevron'));
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    section.classList.toggle('footer-links-expanded', open);
  });
  return el('div', 'footer-more', button);
}

function decorateLinks(section) {
  const groups = [];
  let moreLabel = null;
  [...section.children].forEach((child) => {
    if (/^H[1-6]$/.test(child.tagName)) {
      groups.push({ heading: child, content: [] });
    } else if (groups.length) {
      groups[groups.length - 1].content.push(child);
    } else if (child.tagName === 'P' && !moreLabel) {
      // a paragraph before the first heading labels the "view more" toggle
      moreLabel = child;
    }
  });

  section.textContent = '';
  let contactColumn = null;
  let columnCount = 0;
  const addColumn = (column) => {
    if (columnCount >= FIRST_ROW_COLUMNS) column.classList.add('footer-column-more');
    columnCount += 1;
    section.append(column);
  };
  groups.forEach(({ heading, content }, i) => {
    heading.classList.add('footer-heading');
    if (heading.querySelector('a')) heading.classList.add('footer-heading-link');
    const group = el('div', 'footer-group', heading, ...content);
    const list = content.find((c) => c.tagName === 'UL');
    if (list) {
      contactColumn = null;
      group.classList.add('footer-group-list');
      buildAccordion(section, group, heading, list, i);
      addColumn(el('div', 'footer-column', group));
      return;
    }
    // consecutive groups without a link list (contact details) share one column
    group.classList.add('footer-group-contact');
    content.forEach((c) => {
      if (c.querySelector('a img')) c.classList.add('footer-contact-link');
      else c.classList.add('footer-contact-note');
    });
    if (!contactColumn) {
      contactColumn = el('div', 'footer-column footer-column-contact');
      addColumn(contactColumn);
    }
    contactColumn.append(group);
  });
  if (moreLabel && columnCount > FIRST_ROW_COLUMNS) {
    section.append(buildMoreToggle(section, moreLabel));
  }
}

/* ------------------------------------------------------------------ */
/* feature band: title paragraph + list (app badges, social, marks)   */
/* ------------------------------------------------------------------ */

function listKind(list) {
  const links = [...list.querySelectorAll('a')];
  if (!links.length) return 'marks';
  if (links.every((a) => SOCIAL_HOSTS.test(hostOf(a)))) return 'social';
  if (links.every((a) => APP_STORE_HOSTS.test(hostOf(a)))) return 'apps';
  return 'links';
}

function decorateFeatures(section) {
  const features = [];
  [...section.children].forEach((child) => {
    if (child.tagName === 'P' || !features.length) features.push([]);
    features[features.length - 1].push(child);
  });
  section.textContent = '';
  features.forEach((items) => {
    const feature = el('div', 'footer-feature', ...items);
    items.forEach((item) => {
      if (item.tagName === 'P') item.classList.add('footer-feature-title');
      if (item.tagName === 'UL') {
        const kind = listKind(item);
        item.classList.add('footer-feature-list', `footer-feature-${kind}`);
        feature.classList.add(`footer-feature-has-${kind}`);
      }
    });
    section.append(feature);
  });
}

/* ------------------------------------------------------------------ */
/* bottom bar: legal links + copyright                                */
/* ------------------------------------------------------------------ */

function decorateBottom(section) {
  [...section.children].forEach((child) => {
    if (child.tagName === 'UL') child.classList.add('footer-legal-links');
    else if (child.tagName === 'P') child.classList.add('footer-copyright');
  });
}

const DECORATORS = {
  top: decorateTop,
  links: decorateLinks,
  features: decorateFeatures,
  bottom: decorateBottom,
};

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const doc = await fetchFooter();
  if (!doc) return;

  block.textContent = '';
  [...doc.body.children].filter((c) => c.tagName === 'DIV').forEach((section, i) => {
    const name = SECTION_NAMES[i] || `section-${i + 1}`;
    section.className = `footer-${name}`;
    if (DECORATORS[name]) DECORATORS[name](section);
    block.append(section);
  });
  decorateLinkTargets(block);
}
