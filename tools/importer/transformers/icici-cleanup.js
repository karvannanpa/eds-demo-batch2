/* eslint-disable */
/* global WebImporter */

/**
 * Transformer: ICICI Bank cleanup.
 * Removes non-authorable chrome (header, footer, anchor nav, cookie banners), tracking pixels,
 * popups / modals / lead forms, hidden or duplicated copies (card overlays, mobile-only copies,
 * sr-only icon text, marquee clones), junk UI and empty AEM spacer components.
 * All selectors come from the captured DOM (migration-work/cleaned.html and the live pages).
 *
 * Ordering: beforeTransform runs before block discovery and the parsers, so it keeps the markup the
 * parsers read (hero breadcrumb, eligibility / steps tab buttons and hidden panels). Leftover tab
 * strips of widgets no parser handled are turned into <h3> labels in afterTransform.
 */

// Page chrome and global widgets
const CHROME_SELECTORS = [
  'header',
  'footer',
  '.cmp-experiencefragment--header',
  '.cmp-experiencefragment--footer',
  '.skip-to-main-content-widget',
  '.anchoring-navigation', // sticky in-page anchor nav
];

// Hero components keep their breadcrumb: hero-split reads it as its optional breadcrumb link
const HERO_SELECTOR = '.hero-banner, .nri-banner, .hero-widget';

// Tracking pixels and third-party frames (recaptcha, tag manager)
const TRACKING_SELECTORS = [
  'iframe',
  'img[src*="bat.bing.com"]',
  'img[src*="facebook.com/tr"]',
  'img[width="1"][height="1"]',
  'a[href*="google.com/recaptcha"]',
];

// Cookie banners, popups, modals and lead forms
const POPUP_SELECTORS = [
  '.cmp-experiencefragment--cookie-policy',
  '.cookie-policy',
  '.cookie-consent-policy-container',
  '.cookie-modal',
  '.request-callback-modal', // hero "Request callback" lead form (~800 KB)
  '.popup-dialog-modal',
  '.disclaimer-modal-dialog',
  '.login__modal',
  '.success-modal',
  '.exit-intent-popup', // exit-intent modal
  '#positive-affirmation-nudge', // fixed "Your dream home awaits you!" nudge popup
  '.exit-intent-v2',
  '.compare-panel', // card compare drawer ("add more / COMPARE / Close panel")
  '.interstitial-banner-popup',
  '.nominee-update-form', // card nominee lead form modal
  '.product-journey',
  'dialog',
  '.nudge-box', // floating "Need a corporate account? / Open Current Account" nudge with an "X" close link
];

// Interactive-only UI bits that carry no authorable content
const UI_SELECTORS = [
  '.hero-widget__read-less',
  '.hero-widget__read-more',
  '.hero-widget__description.hidemessage',
  'button.close-icon',
  'button.modal-close',
  '.swipe-button-prev', // slider prev/next controls ("goto previous card")
  '.swipe-button-next',
  '.swiper-button-prev',
  '.swiper-button-next',
  '.swiper-pagination',
  '.swipe-button-pause', // carousel "Pause"
  '.marquee-controls',
  'ul.marquee__items[aria-hidden="true"]', // cloned marquee copy for the infinite scroll
  '.card-overlay__wrap', // card "more" overlay: duplicate heading + feature list
  '.icon__wrap', // "Save / Compare / Redirect Link" icon buttons ("Best for" .tag-lable is outside)
  '.icon__list', // loose save / compare icon buttons
  '.tc-container', // card save toggle
  'button.more-overlay', // opens the card overlay removed above
  '.social-media-share', // "Share"
  '.hero-cards--search', // "Search for ..."
  // Landing pages: mobile-only segment switcher ("Something else? For NRI / For Business", inside
  // .hide-desk-tab); the same links are in the header navigation
  '.something-else',
  // Article filter widget: API-driven chips, load more and empty-state UI
  '.blog-video-article-filter .article-filter-tabs',
  '.load-more-wrapper',
  '.no-results-found',
  '.recommended-dynamic-template',
];

// Classes that hide an element on mobile, i.e. mark the desktop copy of a .show-only-mobile element
const DESKTOP_COPY = '.mobile-hide, .mobile-tab-hide, .hide-mobile-tab-xs';

const TECH_SELECTORS = ['script', 'style', 'noscript', 'link', 'meta'];

// AEM grid components that are frequently rendered empty (spacers)
const SPACER_SELECTORS = [
  '.container.responsivegrid.aem-GridColumn',
  '.customHTML',
  '.text-rte',
];

const TRACKING_ATTR = /^(data-cta-|data-cmp-|data-sly-|on[a-z]+$)/;

function hasContent(el) {
  return clean(el.textContent) !== '' || !!el.querySelector('img, picture, video, iframe, table');
}

function isEmpty(el) {
  if (el.textContent.replace(/ /g, ' ').trim() !== '') return false;
  return !el.querySelector('img, picture, video, iframe, input, select, textarea');
}

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Option labels often carry a mobile duplicate merged into the same text node:
 * "5 Years5Y" -> "5 Years", "12 Months12M" -> "12 Months", "MonthlyMonthly" -> "Monthly".
 */
function dedupeOptionLabel(text) {
  const half = text.length / 2;
  if (text.length > 1 && text.length % 2 === 0 && text.slice(0, half) === text.slice(half)) {
    return text.slice(0, half).trim();
  }
  const m = text.match(/^(\d+)\s*([A-Za-z]+)\s*(\d+)([A-Za-z])$/);
  if (m && m[1] === m[3] && m[2][0].toUpperCase() === m[4].toUpperCase()) return `${m[1]} ${m[2]}`;
  return text;
}

/**
 * Calculator widgets that no parser mapped (they are still plain DOM after the parsers ran)
 * become clean default content: each range slider gives one paragraph with its label (the tick
 * marks, raw slider value and text input are UI state), and each radio/checkbox option list gives
 * one paragraph listing the option labels ("5 Years | 8 Years | Custom"), without the
 * mobile-only duplicate labels. Mapped calculators are block tables by now and are skipped.
 */
function normalizeUnmappedCalculators(root, document) {
  const outsideBlocks = (el) => !el.closest('table');

  [...root.querySelectorAll('.range__slider')].filter(outsideBlocks).forEach((slider) => {
    const titleEl = slider.querySelector('.range__slider_range-title');
    const input = slider.querySelector('input[type="range"], input[aria-label]');
    const label = clean(titleEl && titleEl.textContent) || clean(input && input.getAttribute('aria-label'));
    if (!label) {
      slider.remove();
      return;
    }
    const p = document.createElement('p');
    p.textContent = label;
    slider.replaceWith(p);
  });

  [...root.querySelectorAll('ul, ol')].filter(outsideBlocks).forEach((list) => {
    const items = [...list.children].filter((li) => li.tagName === 'LI');
    // Option lists only: some item holds a radio button directly, nothing nested
    if (!items.length || list.querySelector('ul, ol, h1, h2, h3, h4, h5, h6, img')) return;
    if (!items.some((li) => li.querySelector(':scope > input[type="radio"]'))) return;
    const labels = items.map((li) => {
      li.querySelectorAll('.show-only-mobile').forEach((el) => el.remove());
      const label = li.querySelector('label');
      return dedupeOptionLabel(clean((label || li.querySelector('button') || li).textContent));
    }).filter(Boolean);
    if (!labels.length) {
      list.remove();
      return;
    }
    const p = document.createElement('p');
    p.textContent = labels.join(' | ');
    list.replaceWith(p);
  });
}

/**
 * Section headings: AEM ".cmp__heading" wrappers sometimes hold a <p> instead of a heading
 * (e.g. "Take a word from our customers"); outside blocks, a single short paragraph there
 * becomes an <h2>. Bold wrappers that span a whole heading are unwrapped.
 */
function normalizeHeadings(root, document) {
  root.querySelectorAll('.cmp__heading').forEach((wrap) => {
    if (wrap.closest('table') || wrap.querySelector('h1, h2, h3, h4, h5, h6')) return;
    const paras = [...wrap.querySelectorAll('p')];
    if (paras.length !== 1) return;
    const text = clean(paras[0].textContent);
    if (!text || text.length > 120 || text !== clean(wrap.textContent)) return;
    const h2 = document.createElement('h2');
    h2.textContent = text;
    paras[0].replaceWith(h2);
  });
  root.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    if (h.closest('table')) return;
    const only = h.children.length === 1 ? h.children[0] : null;
    if (only && only.matches('b, strong') && clean(only.textContent) === clean(h.textContent)) {
      only.replaceWith(...only.childNodes);
    }
  });
}

/*
 * Small rich-text titles: the rich-text editor sets the visual size with a class on a span inside
 * the heading. In a .text-rte component, an <h2> whose whole text is in .h4 / .h5 / .h6 spans
 * renders as a 20px sub-title (find-atm-branch "ICICI Bank network", fd-interest-rates
 * "Important Notes on FD Interest Rates"); .h3 spans (nriedge "Spotlight") and plain <h2>s are the
 * 40px section headings. Such small titles become <h3>, the span markup is kept.
 */
const SMALL_TITLE = '.h4, .h5, .h6';

function demoteSmallRteTitles(root, document) {
  root.querySelectorAll('.text-rte h2').forEach((h) => {
    if (!clean(h.textContent) || !h.querySelector(SMALL_TITLE) || h.querySelector('.h1, .h2, .h3')) return;
    const rest = h.cloneNode(true);
    rest.querySelectorAll(SMALL_TITLE).forEach((span) => span.remove());
    if (clean(rest.textContent)) return;
    const h3 = document.createElement('h3');
    [...h.attributes].forEach(({ name, value }) => h3.setAttribute(name, value));
    h3.append(...h.childNodes);
    h.replaceWith(h3);
  });
}

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

/** Keep only the page root: every body child outside .root (pixels, recaptcha frames, portals) goes. */
function keepOnlyRoot(element) {
  if (!element.querySelector('.root')) return;
  [...element.children].forEach((child) => {
    if (!child.matches('.root') && !child.querySelector('.root')) child.remove();
  });
}

/** Breadcrumb components outside a hero (heroes keep theirs for the hero-split parser). */
function removeStandaloneBreadcrumbs(root) {
  root.querySelectorAll('.breadcrumb').forEach((el) => {
    if (!el.closest(HERO_SELECTOR)) el.remove();
  });
}

/**
 * Hidden Videos tab of a Blogs/Videos widget: drop the panel and the button that controls it, so
 * the strip keeps only the "Blogs" label.
 */
function removeVideoTabs(root) {
  root.querySelectorAll('.tab__content-wrapper.is-hidden.video__blog').forEach((panel) => {
    const widget = panel.closest('.blogs-and-videos') || panel.parentElement;
    if (widget && panel.id) {
      widget.querySelectorAll('[role="tab"], .tabs__list button').forEach((btn) => {
        if (btn.getAttribute('aria-controls') === panel.id) btn.remove();
      });
    }
    const labelledBy = panel.getAttribute('aria-labelledby');
    if (widget && labelledBy) {
      widget.querySelectorAll('[role="tab"], .tabs__list button').forEach((btn) => {
        if (btn.id === labelledBy) btn.remove();
      });
    }
    panel.remove();
  });
}

/**
 * A tab strip with a single button is no tab set (e.g. imobile "iMobile"): drop it. The Blogs/Videos
 * strip is kept: its "Blogs" label is the split-card heading pill.
 */
function removeSingleTabStrips(root) {
  root.querySelectorAll('.tabs__list').forEach((list) => {
    if (list.closest('.blogs-and-videos')) return;
    if (list.querySelectorAll('button, [role="tab"]').length === 1) list.remove();
  });
}

/** Mobile-only copies are dropped when the same parent holds the desktop copy. */
function removeMobileDuplicates(root) {
  root.querySelectorAll('.show-only-mobile').forEach((el) => {
    const parent = el.parentElement;
    if (!parent) return;
    const classes = [...el.classList].filter((c) => c !== 'show-only-mobile');
    const text = clean(el.textContent);
    const desktop = [...parent.querySelectorAll(DESKTOP_COPY)].some((d) => !el.contains(d)
      && (classes.some((c) => d.classList.contains(c)) || (text && clean(d.textContent) === text)));
    const forId = el.matches('label') && el.getAttribute('for');
    const desktopLabel = forId && [...parent.querySelectorAll('label')]
      .some((l) => l !== el && l.getAttribute('for') === forId && !l.classList.contains('show-only-mobile'));
    if (desktop || desktopLabel) el.remove();
  });
}

/**
 * Screen-reader-only icon text ("save", "compare", "Previous slide") is dropped. Where it is the only
 * text of a link (no image with alt text either), it is that link's name: keep it as plain link text.
 */
function removeSrOnly(root) {
  root.querySelectorAll('.sr-only').forEach((el) => {
    const link = el.closest('a');
    if (link) {
      const rest = clean(link.textContent.replace(el.textContent, ''));
      const altImg = [...link.querySelectorAll('img')].some((img) => clean(img.getAttribute('alt')));
      if (!rest && !altImg && clean(el.textContent)) {
        el.replaceWith(...el.childNodes);
        return;
      }
    }
    el.remove();
  });
}

/** Empty leftovers: "Valid till" lines without a date, "#" links without text, empty headings. */
function removeEmptyLeftovers(root) {
  root.querySelectorAll('.card__heading-valid').forEach((el) => {
    if (/^valid\s+till\s*:?\s*$/i.test(clean(el.textContent))) el.remove();
  });
  root.querySelectorAll('a[href="#"]').forEach((a) => {
    if (!clean(a.textContent) && !a.querySelector('img, picture, svg')) a.remove();
  });
  root.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    if (!clean(h.textContent) && !h.querySelector('img, picture')) h.remove();
  });
}

/*
 * Branch / ATM locator (static page by user decision; the locator itself is the external map app on
 * maps.icicibank.com, the page only links to it):
 *  - the locator component is a rich-text component (.text-rte) holding a link to the map app;
 *  - in it, relative locator-app paths ("/mobile?category=branch&...") point at the map app;
 *  - a paragraph that only holds one link to the map app is the locator CTA: it becomes a bold
 *    primary CTA (<p><strong><a>) to the app, without the ITM tracking parameter.
 * Content-driven (component class + link target), never on the page URL. Other components keep
 * their links untouched.
 */
const LOCATOR_ORIGIN = 'https://maps.icicibank.com';

function normalizeLocatorLinks(root, document) {
  const locators = [...root.querySelectorAll('.text-rte')]
    .filter((el) => el.querySelector(`a[href^="${LOCATOR_ORIGIN}/"]`))
    .filter((el, i, all) => !all.some((other) => other !== el && other.contains(el)));
  locators.forEach((locator) => {
    locator.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (/^\/mobile(?:[?#]|$)/.test(href)) a.setAttribute('href', `${LOCATOR_ORIGIN}${href}`);
    });
  });
  locators.flatMap((locator) => [...locator.querySelectorAll('p')]).forEach((p) => {
    const links = p.querySelectorAll('a[href]');
    if (links.length !== 1 || p.closest('table')) return;
    const a = links[0];
    let url;
    try { url = new URL(a.getAttribute('href')); } catch (e) { return; }
    if (url.origin !== LOCATOR_ORIGIN || !clean(a.textContent) || clean(p.textContent) !== clean(a.textContent)) return;
    url.searchParams.delete('ITM');
    a.setAttribute('href', url.href.replace(/\?$/, ''));
    if (a.closest('strong, b')) return;
    const strong = document.createElement('strong');
    a.replaceWith(strong);
    strong.append(a);
  });
}

/**
 * Tab strips that survived the parsers belong to widgets no block maps (or to blocks that took
 * only the panel content). Each button becomes an <h3> label placed before the panel it controls
 * (paired by aria-controls, then by "-tab"/"-tabpanel" ids, then by order), so labels stop merging
 * into one paragraph and every panel follows its own label. When a block inside the widget already
 * carries the labels as "Tab | label" rows, the strip is only removed. Single-label strips (the
 * Blogs pill) stay as they are.
 */
function flattenLeftoverTabs(root, document) {
  const isTabTable = (t) => [...t.rows].some((r) => r.cells[0] && /^tab$/i.test(clean(r.cells[0].textContent)));
  root.querySelectorAll('.tabs__list').forEach((list) => {
    if (list.closest('table')) return;
    const buttons = [...list.querySelectorAll('button, [role="tab"]')];
    if (buttons.length < 2) return;
    const widget = list.closest('.tabs-small, .tabs__wrapper, .tabs__wrapper__small, .tabs') || list.parentElement;
    const content = widget.querySelector('.tab__content');
    const panels = content ? [...content.children].filter((p) => p.tagName === 'DIV') : [];
    if ([...widget.querySelectorAll('table')].some(isTabTable) || !panels.length) {
      list.remove();
      return;
    }
    const byId = (id) => (id ? panels.find((p) => p.id === id) : null);
    const used = new Set();
    buttons.forEach((btn, i) => {
      const label = clean(btn.textContent);
      const id = btn.getAttribute('aria-controls');
      const panel = byId(id)
        || (btn.id && btn.id.endsWith('-tab') ? byId(btn.id.replace(/-tab$/, '-tabpanel')) : null)
        || panels[i];
      if (!panel || used.has(panel)) return;
      used.add(panel);
      if (!label || !hasContent(panel)) return;
      const h3 = document.createElement('h3');
      h3.textContent = label;
      panel.before(h3);
    });
    panels.filter((p) => !hasContent(p)).forEach((p) => p.remove());
    list.remove();
  });
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // First: nothing outside the page root, no frames, no tracking pixels
    keepOnlyRoot(element);
    removeAll(element, TRACKING_SELECTORS);

    removeAll(element, CHROME_SELECTORS);
    removeStandaloneBreadcrumbs(element);
    removeAll(element, POPUP_SELECTORS);
    removeAll(element, UI_SELECTORS);
    removeAll(element, TECH_SELECTORS);

    // Hidden / duplicated content
    removeVideoTabs(element);
    removeSingleTabStrips(element);
    removeMobileDuplicates(element);
    removeSrOnly(element);
    // After the other removals, so headings / links emptied by them go too
    removeEmptyLeftovers(element);
    normalizeLocatorLinks(element, element.ownerDocument || document);
    demoteSmallRteTitles(element, element.ownerDocument || document);

    // Empty spacers: remove deepest first so nested empty wrappers collapse
    SPACER_SELECTORS.forEach((sel) => {
      [...element.querySelectorAll(sel)].reverse().forEach((el) => {
        if (isEmpty(el)) el.remove();
      });
    });
  }

  if (hookName === 'afterTransform') {
    const doc = element.ownerDocument || document;
    flattenLeftoverTabs(element, doc);
    // Hero breadcrumbs no parser consumed
    element.querySelectorAll('.breadcrumb').forEach((el) => { if (!el.closest('table')) el.remove(); });
    normalizeUnmappedCalculators(element, doc);
    normalizeHeadings(element, doc);

    // Strip tracking / AEM runtime attributes (keep data-excat-* markers)
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (TRACKING_ATTR.test(name)) el.removeAttribute(name);
      });
    });
    removeAll(element, ['iframe', 'script', 'noscript', 'style', 'link']);
  }
}
