import { getContentRoot } from '../../scripts/scripts.js';

// desktop bar from 1200px (source: 1254px); below that the hamburger + drawer layout
const isDesktop = window.matchMedia('(width >= 1200px)');

// nav.plain.html section order: update banner, brand, megamenu nav, dropdown nav, tools
const SECTION_NAMES = ['banner', 'brand', 'sections', 'secondary', 'tools'];

let panelCount = 0;
const nextId = (prefix) => {
  panelCount += 1;
  return `${prefix}-${panelCount}`;
};

/**
 * Brings the nav authored in Document Authoring back to the structure this block reads:
 * - DA wraps a list item's leading inline content (label link, text, icon) in a <p> when the
 *   item also holds a nested list or quote; unwrap that leading <p>. Later <p>s inside an item
 *   (e.g. megamenu "View all" links) are authored on purpose and kept.
 * - DA turns images into <picture>; the block reads plain <img>, so keep only the <img>.
 * Both are no-ops for nav markup that is already in this shape.
 * @param {Document} doc
 */
function normalizeNav(doc) {
  doc.querySelectorAll('picture').forEach((picture) => {
    const img = picture.querySelector('img');
    if (img) picture.replaceWith(img);
  });
  doc.querySelectorAll('li').forEach((li) => {
    const first = [...li.childNodes]
      .find((n) => n.nodeType !== Node.TEXT_NODE || n.textContent.trim());
    if (first?.nodeType === Node.ELEMENT_NODE && first.tagName === 'P') {
      first.replaceWith(...first.childNodes);
    }
  });
}

/**
 * Fetches the nav fragment. Metadata-independent dual fetch:
 * /content (local aem up) first, then the site root (DA / EDS production).
 * Parsed with DOMParser so no image starts loading before paths are resolved.
 * @returns {Promise<Document|null>}
 */
async function fetchNav() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
  normalizeNav(doc);
  // image paths in the fragment are relative to the fragment, not to the page
  const base = new URL(resp.url, window.location.href);
  doc.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/\/)/.test(src)) img.setAttribute('src', new URL(src, base).href);
    img.setAttribute('loading', 'lazy');
  });
  return doc;
}

/** Returns the text of an element's own text nodes (ignores child elements). */
function ownText(el) {
  return [...el.childNodes]
    .filter((n) => n.nodeType === Node.TEXT_NODE)
    .map((n) => n.textContent)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Removes an element's own text nodes (the label is re-rendered by the caller). */
function removeOwnText(el) {
  [...el.childNodes].forEach((n) => { if (n.nodeType === Node.TEXT_NODE) n.remove(); });
}

/** Wraps the bare text nodes of an element in a visually hidden span. */
function hideOwnText(el) {
  const text = ownText(el);
  if (!text) return;
  removeOwnText(el);
  const span = document.createElement('span');
  span.className = 'nav-sr-only';
  span.textContent = text;
  el.append(span);
}

function openInNewTab(link) {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

/** Strips the current site's origin + content root from a path for comparisons. */
function sitePath(href) {
  const url = new URL(href, window.location.href);
  const root = getContentRoot();
  let path = url.pathname;
  if (root && path.startsWith(root)) path = path.slice(root.length) || '/';
  return path;
}

/* ------------------------------------------------------------------ */
/* open / close                                                        */
/* ------------------------------------------------------------------ */

function setOpen(item, open) {
  const trigger = item.querySelector(':scope > .nav-trigger');
  if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function isOpen(item) {
  const trigger = item.querySelector(':scope > .nav-trigger');
  return !!trigger && trigger.getAttribute('aria-expanded') === 'true';
}

function closeAll(nav, except = null) {
  nav.querySelectorAll('.nav-trigger[aria-expanded="true"]').forEach((trigger) => {
    const item = trigger.parentElement;
    if (item !== except) setOpen(item, false);
  });
  const wrapper = nav.closest('.nav-wrapper');
  if (!except || !except.classList.contains('nav-item-megamenu')) {
    wrapper.classList.remove('nav-megamenu-open');
  }
  if (!except || !except.classList.contains('nav-tool-cta')) {
    wrapper.classList.remove('nav-sheet-open');
  }
}

/** Activates one category (sidebar tab) of a megamenu; null deactivates all. */
function activateCategory(categories, trigger) {
  categories.querySelectorAll('.nav-megamenu-category-trigger').forEach((t) => {
    t.setAttribute('aria-expanded', t === trigger ? 'true' : 'false');
  });
}

/** Keeps a small dropdown inside the viewport by right-aligning it when needed. */
function keepInViewport(item) {
  const panel = item.querySelector(':scope > .nav-dropdown');
  if (!panel) return;
  panel.classList.remove('nav-dropdown-align-right');
  if (panel.getBoundingClientRect().right > document.documentElement.clientWidth) {
    panel.classList.add('nav-dropdown-align-right');
  }
}

function openItem(nav, item) {
  closeAll(nav, item);
  setOpen(item, true);
  keepInViewport(item);
  const wrapper = nav.closest('.nav-wrapper');
  const categories = item.querySelector('.nav-megamenu-categories');
  if (isDesktop.matches) {
    // desktop: full-width megamenu with the first category tab active
    if (item.classList.contains('nav-item-megamenu')) wrapper.classList.add('nav-megamenu-open');
    const first = categories && categories.querySelector('.nav-megamenu-category-trigger');
    if (first) activateCategory(categories, first);
  } else {
    // drawer: accordion shows the category list; categories open as sub-panels on tap
    if (categories) activateCategory(categories, null);
    if (item.classList.contains('nav-tool-cta')) wrapper.classList.add('nav-sheet-open');
  }
}

function closeItem(nav, item) {
  setOpen(item, false);
  const wrapper = nav.closest('.nav-wrapper');
  if (item.classList.contains('nav-item-megamenu')) wrapper.classList.remove('nav-megamenu-open');
  if (item.classList.contains('nav-tool-cta')) wrapper.classList.remove('nav-sheet-open');
}

/** Sub-panel header used below desktop: back button, title, close button. */
function buildSubpanelHead(title) {
  const head = document.createElement('div');
  head.className = 'nav-subpanel-head';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'nav-subpanel-back';
  back.setAttribute('aria-label', 'Back');
  const text = document.createElement('p');
  text.className = 'nav-subpanel-title';
  text.textContent = title;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-subpanel-close';
  close.setAttribute('aria-label', 'Close');
  head.append(back, text, close);
  return head;
}

/**
 * Wires hover (desktop) + click/keyboard behaviour for an item that owns a panel.
 * @param {Element} nav the nav element
 * @param {Element} item the <li> holding trigger + panel
 * @param {boolean} triggerNavigates true when the trigger is a link (click follows it)
 */
function wirePanel(nav, item, triggerNavigates) {
  const trigger = item.querySelector(':scope > .nav-trigger');
  item.addEventListener('mouseenter', () => {
    if (isDesktop.matches) openItem(nav, item);
  });
  item.addEventListener('mouseleave', () => {
    if (isDesktop.matches) closeItem(nav, item);
  });
  trigger.addEventListener('click', (e) => {
    // link triggers navigate on desktop (panel is hover-driven); below desktop they toggle
    if (triggerNavigates && isDesktop.matches) return;
    e.preventDefault();
    if (isOpen(item)) closeItem(nav, item);
    else openItem(nav, item);
  });
  trigger.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowDown' || (e.code === 'Space' && triggerNavigates)) {
      e.preventDefault();
      openItem(nav, item);
      const firstLink = item.querySelector('.nav-popup-body a, .nav-popup-body button');
      if (firstLink) firstLink.focus();
    }
  });
}

/* ------------------------------------------------------------------ */
/* builders                                                            */
/* ------------------------------------------------------------------ */

/** Builds a list of links, keeping the authored <a> elements. */
function buildLinkList(ul, className) {
  const list = document.createElement('ul');
  list.className = className;
  [...ul.children].forEach((li) => {
    const item = document.createElement('li');
    item.append(...li.childNodes);
    list.append(item);
  });
  return list;
}

/** Builds the promo card of a megamenu category from an authored <blockquote>. */
function buildPromo(quote) {
  const promo = document.createElement('div');
  promo.className = 'nav-megamenu-promo';
  const text = document.createElement('div');
  text.className = 'nav-megamenu-promo-text';
  let picture = null;
  [...quote.children].forEach((child) => {
    const img = child.querySelector('img');
    const link = child.querySelector('a');
    if (img) {
      picture = document.createElement('div');
      picture.className = 'nav-megamenu-promo-image';
      picture.append(img);
    } else if (/^H[1-6]$/.test(child.tagName)) {
      const heading = document.createElement('p');
      heading.className = 'nav-megamenu-promo-title';
      heading.textContent = child.textContent;
      text.append(heading);
    } else if (link) {
      link.className = 'nav-megamenu-promo-cta';
      text.append(link);
    } else {
      child.className = 'nav-megamenu-promo-copy';
      text.append(child);
    }
  });
  promo.append(text);
  if (picture) promo.append(picture);
  return promo;
}

/** Builds one category (sidebar tab + its link columns and promo card). */
function buildCategory(li) {
  const category = document.createElement('li');
  category.className = 'nav-megamenu-category';
  const label = li.querySelector(':scope > a');
  const lists = li.querySelectorAll(':scope > ul');
  if (!lists.length) {
    // a plain link in the sidebar (e.g. "Explore … Banking")
    label.className = 'nav-megamenu-category-link';
    category.append(label);
    return category;
  }
  const trigger = document.createElement('a');
  trigger.href = '#';
  trigger.className = 'nav-megamenu-category-trigger';
  trigger.setAttribute('role', 'button');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.textContent = label.textContent;
  const content = document.createElement('div');
  content.className = 'nav-megamenu-category-content';
  content.id = nextId('nav-category');
  trigger.setAttribute('aria-controls', content.id);

  const primary = document.createElement('div');
  primary.className = 'nav-megamenu-col nav-megamenu-col-primary';
  primary.append(buildLinkList(lists[0], 'nav-megamenu-links'));
  li.querySelectorAll(':scope > p').forEach((p) => {
    const link = p.querySelector('a');
    if (link) {
      link.className = 'nav-megamenu-view-all';
      primary.append(link);
    }
  });
  content.append(primary);
  if (lists[1]) {
    const secondary = document.createElement('div');
    secondary.className = 'nav-megamenu-col nav-megamenu-col-secondary';
    secondary.append(buildLinkList(lists[1], 'nav-megamenu-links nav-megamenu-links-secondary'));
    content.append(secondary);
  }
  const quote = li.querySelector(':scope > blockquote');
  if (quote) content.append(buildPromo(quote));
  content.prepend(buildSubpanelHead(trigger.textContent));
  category.append(trigger, content);
  return category;
}

/** Builds a full-width megamenu for a top-level <li> (link + nested category list). */
function buildMegamenu(nav, li) {
  const item = document.createElement('li');
  item.className = 'nav-item nav-item-megamenu';
  const link = li.querySelector(':scope > a');
  link.classList.add('nav-trigger');
  link.setAttribute('aria-haspopup', 'true');
  link.setAttribute('aria-expanded', 'false');
  // accordion chevron (shown below desktop)
  const chevron = document.createElement('span');
  chevron.className = 'nav-chevron';
  link.append(chevron);

  const panel = document.createElement('div');
  panel.className = 'nav-megamenu';
  panel.id = nextId('nav-megamenu');
  link.setAttribute('aria-controls', panel.id);

  const inner = document.createElement('div');
  inner.className = 'nav-megamenu-inner nav-popup-body';
  const title = document.createElement('a');
  title.className = 'nav-megamenu-title';
  title.href = link.href;
  title.textContent = link.textContent.trim();
  const titleRow = document.createElement('div');
  titleRow.className = 'nav-megamenu-title-row';
  titleRow.append(title);

  const body = document.createElement('div');
  body.className = 'nav-megamenu-body';
  const categories = document.createElement('ul');
  categories.className = 'nav-megamenu-categories';
  const sub = li.querySelector(':scope > ul');
  if (sub) [...sub.children].forEach((cat) => categories.append(buildCategory(cat)));
  categories.addEventListener('click', (e) => {
    const trigger = e.target.closest('.nav-megamenu-category-trigger');
    if (!trigger) return;
    e.preventDefault();
    activateCategory(categories, trigger);
  });
  body.append(categories);
  inner.append(titleRow, body);

  const closeRow = document.createElement('div');
  closeRow.className = 'nav-megamenu-close-row';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-megamenu-close';
  close.setAttribute('aria-label', 'Close');
  close.addEventListener('click', () => closeItem(nav, item));
  closeRow.append(close);

  panel.append(inner, closeRow);
  item.append(link, panel);
  wirePanel(nav, item, true);
  return item;
}

/**
 * Builds the panel content of a small dropdown from one or more authored lists.
 * <strong> items become titles, <li> with a nested list become columns,
 * <em> groups become option buttons, other plain text items become controls.
 */
function buildDropdownContent(lists) {
  const content = document.createElement('div');
  content.className = 'nav-dropdown-content nav-popup-body';
  lists.forEach((ul) => {
    const group = document.createElement('ul');
    group.className = 'nav-dropdown-group';
    const hasColumns = [...ul.children].some((li) => li.querySelector(':scope > ul'));
    if (hasColumns) group.classList.add('nav-dropdown-columns');
    [...ul.children].forEach((li) => {
      const entry = document.createElement('li');
      const strong = li.querySelector(':scope > strong');
      const nested = li.querySelector(':scope > ul');
      const options = li.querySelectorAll(':scope > em');
      if (nested) {
        entry.className = 'nav-dropdown-column';
        if (strong) {
          const head = document.createElement('p');
          head.className = 'nav-dropdown-title';
          head.append(...strong.childNodes);
          entry.append(head);
        }
        entry.append(buildLinkList(nested, 'nav-dropdown-links'));
      } else if (strong) {
        entry.className = 'nav-dropdown-title';
        entry.append(...strong.childNodes);
      } else if (options.length) {
        entry.className = 'nav-dropdown-options';
        const label = document.createElement('span');
        label.textContent = ownText(li);
        const buttons = document.createElement('span');
        buttons.className = 'nav-dropdown-option-group';
        options.forEach((em, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'nav-dropdown-option';
          btn.textContent = em.textContent;
          btn.setAttribute('aria-pressed', i === Math.floor(options.length / 2) ? 'true' : 'false');
          btn.dataset.scale = String(100 + (i - Math.floor(options.length / 2)) * 10);
          buttons.append(btn);
        });
        buttons.addEventListener('click', (e) => {
          const btn = e.target.closest('.nav-dropdown-option');
          if (!btn) return;
          buttons.querySelectorAll('.nav-dropdown-option').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
          const main = document.querySelector('main');
          if (main) main.style.zoom = btn.dataset.scale === '100' ? '' : `${btn.dataset.scale}%`;
        });
        entry.append(label, buttons);
      } else if (li.querySelector('a')) {
        entry.className = 'nav-dropdown-link';
        entry.append(...li.childNodes);
      } else {
        // plain text control: a switch when it shares its group with other controls,
        // otherwise an action button
        const label = ownText(li);
        const btn = document.createElement('button');
        btn.type = 'button';
        if (ul.children.length > 1) {
          entry.className = 'nav-dropdown-toggle';
          btn.className = 'nav-dropdown-switch';
          btn.setAttribute('role', 'switch');
          btn.setAttribute('aria-checked', 'false');
          btn.setAttribute('aria-label', label);
          btn.addEventListener('click', () => {
            const on = btn.getAttribute('aria-checked') !== 'true';
            btn.setAttribute('aria-checked', on ? 'true' : 'false');
            document.body.classList.toggle('high-contrast', on);
          });
          const text = document.createElement('span');
          text.textContent = label;
          entry.append(text, btn);
        } else {
          entry.className = 'nav-dropdown-action';
          btn.className = 'nav-dropdown-action-button';
          btn.textContent = label;
          entry.append(btn);
        }
      }
      group.append(entry);
    });
    content.append(group);
  });
  return content;
}

/** Builds a dropdown item: trigger button (label + optional icon) and panel. */
function buildDropdown(nav, li, itemClass, tag = 'li') {
  const item = document.createElement(tag);
  item.className = itemClass;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'nav-trigger';
  trigger.setAttribute('aria-haspopup', 'true');
  trigger.setAttribute('aria-expanded', 'false');
  const icon = li.querySelector(':scope > img');
  const label = ownText(li);
  if (icon) {
    trigger.append(icon);
    const span = document.createElement('span');
    span.className = 'nav-sr-only';
    span.textContent = label;
    trigger.append(span);
    item.classList.add('nav-tool-icon-trigger');
  } else {
    const span = document.createElement('span');
    span.textContent = label;
    trigger.append(span);
  }
  const panel = document.createElement('div');
  panel.className = 'nav-dropdown';
  panel.id = nextId('nav-dropdown');
  trigger.setAttribute('aria-controls', panel.id);
  const content = buildDropdownContent([...li.querySelectorAll(':scope > ul')]);
  const firstTitle = content.querySelector('.nav-dropdown-title');
  const headTitle = icon && firstTitle ? firstTitle.textContent.trim() : label;
  panel.append(buildSubpanelHead(headTitle), content);
  item.append(trigger, panel);
  wirePanel(nav, item, false);
  return item;
}

/** Builds a utility tool (text item, icon link or dropdown) from an authored <li>. */
function buildTool(nav, li) {
  if (li.querySelector(':scope > ul')) {
    const isLocale = li.querySelectorAll(':scope > ul img').length > 1;
    const hasIcon = !!li.querySelector(':scope > img');
    // a text-only dropdown (e.g. Login) is the bar's call to action and sits outside the icon list
    const item = buildDropdown(nav, li, 'nav-tool nav-tool-dropdown', isLocale || hasIcon ? 'li' : 'div');
    if (isLocale) {
      item.classList.remove('nav-tool-icon-trigger');
      item.classList.add('nav-tool-locale');
      // the list title (e.g. "International site") labels the drawer row below desktop
      const title = item.querySelector('.nav-dropdown-title');
      if (title) {
        const rowLabel = document.createElement('span');
        rowLabel.className = 'nav-tool-row-label';
        rowLabel.textContent = title.textContent.trim();
        item.prepend(rowLabel);
      }
      // other country sites open in a new tab
      item.querySelectorAll('.nav-dropdown a[href]').forEach((a) => {
        if (new URL(a.href).host !== window.location.host) openInNewTab(a);
      });
    } else if (!hasIcon) item.classList.add('nav-tool-cta');
    return item;
  }
  const item = document.createElement('li');
  item.className = 'nav-tool';
  const link = li.querySelector(':scope > a');
  if (link && !ownText(li)) {
    // icon link: the label becomes screen-reader text
    item.classList.add('nav-tool-icon-link');
    hideOwnText(link);
    item.append(link);
    return item;
  }
  // text item (e.g. phone number); an inline link is the tap target below desktop
  item.classList.add('nav-tool-text');
  const icon = li.querySelector(':scope > img');
  if (icon) {
    const badge = document.createElement('span');
    badge.className = 'nav-tool-badge';
    badge.append(icon);
    item.append(badge);
  }
  const text = document.createElement('span');
  text.className = 'nav-tool-label';
  text.textContent = ownText(li);
  item.append(text);
  if (link) {
    link.classList.add('nav-tool-tap-link');
    item.append(link);
  }
  return item;
}

/** Marks the top-level section that matches the current page as active. */
function markActiveSection(sections) {
  const items = [...sections.querySelectorAll(':scope .nav-item-megamenu')];
  if (!items.length) return;
  const here = sitePath(window.location.href);
  let best = null;
  let bestLen = -1;
  items.forEach((item) => {
    const path = sitePath(item.querySelector('.nav-trigger').href);
    const matches = path === '/' || here === path || here.startsWith(`${path}/`);
    if (matches && path.length > bestLen) {
      best = item;
      bestLen = path.length;
    }
  });
  (best || items[0]).classList.add('nav-item-active');
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const doc = await fetchNav();
  if (!doc) return;
  block.textContent = '';

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.setAttribute('aria-expanded', 'false');

  const wrapper = document.createElement('div');
  wrapper.className = 'nav-wrapper';

  // drawer: holds the menu below desktop; display: contents on desktop
  const drawer = document.createElement('div');
  drawer.className = 'nav-drawer';
  drawer.id = 'nav-drawer';
  const drawerHead = document.createElement('div');
  drawerHead.className = 'nav-drawer-head';
  const drawerClose = document.createElement('button');
  drawerClose.type = 'button';
  drawerClose.className = 'nav-drawer-close';
  drawerClose.setAttribute('aria-label', 'Close navigation');
  drawerHead.append(drawerClose);
  drawer.append(drawerHead);
  const drawerTools = document.createElement('ul');
  drawerTools.className = 'nav-drawer-tools';

  const sections = [...doc.body.children].filter((el) => el.tagName === 'DIV');
  const barItems = [];
  let toolsList = null;
  sections.forEach((section, i) => {
    const name = SECTION_NAMES[i] || `section-${i}`;
    const el = document.createElement('div');
    el.className = `nav-${name}`;
    if (name === 'banner') {
      el.append(...section.childNodes);
      wrapper.append(el);
      return;
    }
    if (name === 'brand') {
      const link = section.querySelector('a');
      if (link) {
        link.className = 'nav-brand-link';
        const img = link.querySelector('img');
        if (img) {
          img.removeAttribute('loading');
          img.setAttribute('fetchpriority', 'high');
        }
        hideOwnText(link);
        el.append(link);
      }
      // an extra brand image is the logo variant shown in the drawer
      const variant = [...section.querySelectorAll(':scope > p > img')].find((img) => !img.closest('a'));
      if (variant) {
        variant.className = 'nav-drawer-logo';
        drawerHead.prepend(variant);
      }
      nav.append(el);
      return;
    }
    const list = section.querySelector('ul');
    const ul = document.createElement('ul');
    ul.className = `nav-${name}-list`;
    const ctas = [];
    if (list) {
      [...list.children].forEach((li) => {
        if (name === 'sections') ul.append(buildMegamenu(nav, li));
        else if (name === 'secondary') ul.append(buildDropdown(nav, li, 'nav-item nav-item-dropdown'));
        else {
          const tool = buildTool(nav, li);
          if (tool.tagName === 'LI') ul.append(tool);
          else ctas.push(tool);
        }
      });
    }
    el.append(ul);
    if (name === 'sections') markActiveSection(el);
    if (name === 'sections' || name === 'secondary') drawer.append(el);
    else {
      toolsList = ul;
      barItems.push(el, ...ctas);
    }
  });

  // hamburger (shown below desktop)
  const hamburger = document.createElement('div');
  hamburger.className = 'nav-hamburger';
  hamburger.innerHTML = `<button type="button" aria-controls="nav-drawer" aria-expanded="false" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  const hamburgerButton = hamburger.querySelector('button');

  drawer.append(drawerTools);
  // the hamburger precedes the login CTA in the DOM (it is the first menu control);
  // CSS order keeps it visually last in the bar
  const [toolsEl, ...ctaEls] = barItems;
  nav.append(...(toolsEl ? [toolsEl] : []), hamburger, ...ctaEls, drawer);

  const bar = document.createElement('div');
  bar.className = 'nav-bar';
  bar.append(nav);
  wrapper.append(bar);

  // page overlay behind the open megamenu / drawer / login sheet
  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay';
  wrapper.append(overlay);

  const resetCategories = () => nav.querySelectorAll('.nav-megamenu-categories')
    .forEach((categories) => activateCategory(categories, null));

  const toggleDrawer = (open) => {
    nav.setAttribute('aria-expanded', open ? 'true' : 'false');
    hamburgerButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    hamburgerButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    wrapper.classList.toggle('nav-drawer-open', open);
    document.body.style.overflowY = open && !isDesktop.matches ? 'hidden' : '';
    closeAll(nav);
    resetCategories();
    if (open && !isDesktop.matches) {
      // the current section starts expanded, as on the source
      const active = nav.querySelector('.nav-item-active');
      if (active) openItem(nav, active);
    }
  };
  const closeEverything = () => {
    closeAll(nav);
    if (nav.getAttribute('aria-expanded') === 'true') toggleDrawer(false);
  };

  hamburgerButton.addEventListener('click', () => {
    toggleDrawer(nav.getAttribute('aria-expanded') !== 'true');
  });
  drawerClose.addEventListener('click', () => toggleDrawer(false));
  overlay.addEventListener('click', closeEverything);

  // sub-panel back / close buttons (below desktop)
  nav.addEventListener('click', (e) => {
    const back = e.target.closest('.nav-subpanel-back');
    const close = e.target.closest('.nav-subpanel-close');
    if (!back && !close) return;
    e.preventDefault();
    if (close) {
      closeEverything();
      return;
    }
    const categories = back.closest('.nav-megamenu-categories');
    if (categories) activateCategory(categories, null);
    else closeItem(nav, back.closest('.nav-item, .nav-tool'));
  });

  // utility dropdowns (accessibility, locale) live in the drawer below desktop
  const placeTools = () => {
    const movable = [...nav.querySelectorAll('.nav-tool-dropdown')].filter((t) => t.tagName === 'LI');
    const target = isDesktop.matches ? toolsList : drawerTools;
    if (target) movable.forEach((tool) => target.append(tool));
  };
  placeTools();

  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') closeEverything();
  });
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) && !overlay.contains(e.target)) closeAll(nav);
  });
  // viewport resize: reset menus, hamburger and tool placement when crossing the breakpoint
  isDesktop.addEventListener('change', () => {
    closeAll(nav);
    toggleDrawer(false);
    placeTools();
  });

  // file downloads open in a new tab
  nav.querySelectorAll('a[href$=".pdf"]').forEach(openInNewTab);

  block.append(wrapper);
}
