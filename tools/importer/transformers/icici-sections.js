/* eslint-disable */
/* global WebImporter */

/**
 * Transformer: ICICI Bank sections (content-driven).
 *
 * Section boundaries and styles are derived purely from the DOM:
 *  - page-level tab containers (.tabs.panelcontainer that is not a .discover-product widget, e.g.
 *    the "Get started / Explore all / Manage card" strip under the hero) are unwrapped first: their
 *    panels' components become normal top-level components in source order, and every section made
 *    from a panel gets a "Page Tab | <label>" row in its Section Metadata (label = text of the tab
 *    button whose aria-controls is the panel id). decorateTabSections() in scripts/scripts.js groups
 *    consecutive sections with the same Page Tab label into one tab panel and renders the tab bar;
 *  - every top-level content component is one section. Components are the element children of the
 *    layout wrappers (.aem-Grid, .cmp-container, .container.responsivegrid) that are not layout
 *    wrappers themselves, with or without .aem-GridColumn (e.g. a .faq-widget in a plain .cmp-container);
 *  - a heading-only .text-rte component does not open a section: it joins the next component's
 *    section, so a heading stays with the block it introduces. Exception: when that component is a
 *    white card, the heading is its own component on the source and sits on the grey page background
 *    above the card, so it becomes its own section (no style) directly before the card section;
 *  - a component holding a tab widget (.tabs__list + .tab__content, or the NRI profile tabs
 *    .NRI_tabs__list + .tab_content) is split into a heading section
 *    plus one "tabs" section per tab panel. The label of each tab button is inserted as the first
 *    heading (<h3>) of its panel, which decorateTabSections() in scripts/scripts.js reads as the tab
 *    label. Eligibility tab widgets (.product-eligibility) are left alone: cards-checklist reads them;
 *  - styles: hero widget -> "orange", column-container / column-control component -> "white, split",
 *    tab panel -> "white, tabs" ("tabs" for tab widgets without a card, PLAIN_TABS), anything
 *    else -> "white". Components the source draws straight on
 *    the grey page background (their own tiles / cards are the surface, there is no white rounded
 *    card around them: NO_CARD) get no style, except the centred ones (isCentered(): icon-card grid
 *    with eyebrow + title, trust-marker statistics) which get "center"; a column container whose columns only hold such
 *    components is "split" without "white". Split sections also get the source column ratio
 *    ("cols-<n>-<m>", from the .col-<n> classes of the two columns of the 12-column grid).
 *    Conclusion components (.conclusion / .conclusion__wrap, a light-grey band) -> "light-grey".
 * No URL checks, no section order/count assumptions. If no component is found, falls back to the
 * selectors in payload.template.sections.
 *
 * beforeTransform: inserts <hr> breaks (marked with data-excat-section-*).
 * afterTransform: inserts Section Metadata at the end of each section.
 */

const SECTION_ATTR = 'data-excat-section-id';
const STYLE_ATTR = 'data-excat-section-style';
const FIRST_ATTR = 'data-excat-section-first';
const LAST_ATTR = 'data-excat-section-last';
const TAB_ATTR = 'data-excat-section-tab';
// Set on the components of a page-level tab panel (value: the tab label)
const PAGE_TAB_ATTR = 'data-excat-page-tab';

// Wrappers that only lay out components (never a component themselves)
const LAYOUT = '.aem-Grid, .cmp-container, .container.responsivegrid';
// Never content sections
const SKIP = 'header, footer, script, style, noscript, link, meta, template, hr, .experiencefragment, .anchoring-navigation';
const HEADINGS = 'h1, h2, h3, h4, h5, h6';

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function hasContent(el) {
  return el.textContent.trim() !== '' || !!el.querySelector('img, picture, video, iframe');
}

// Tab widgets drawn without a white card (verified with computed styles): their panels get
// "tabs" without "white" (see findTabPanels / buildSections)
const PLAIN_TABS = '.things-you-will-need';

/*
 * Components without a white card on the source (verified with computed styles): poster (app
 * download / brand statement), redirection tiles (orange / dark tiles are their own surface),
 * the card catalogue (white filter strip + white cards), the icon-card grid on the page background,
 * the deposit plan carousel (white plan cards) and rich-text components (.text-rte: headings and
 * intro lines written straight on the page background).
 */
const NO_CARD = '.poster, .redirections, .tab-card-list-widget, .financial-products-grid, .discover-product-deposits, .text-rte'
  // Landing pages: the photo hero (the photo is the block's own background) and the get-support
  // strip (the block draws its own light-pink card)
  + ', .hero-banner-v5, .getsupport, .get-support-widget'
  // nri-banking country poster ("We are present globally"): drawn on the page background like .poster
  + ', .poster-component-country-variation'
  // iPlay video hub: page heading (eyebrow, H1, subline), the curated featured-video carousel
  // (configured video IDs in data-videosdetails; its slides are the white surface) and the video
  // library (white filter strip + white video cards). Feed-only video carousels without
  // data-videosdetails (nriedge "Spotlight") keep their previous style.
  + ', .page-heading-section, .blog-video-article-carousel:has([data-videosdetails])'
  + ', .blog-video-article-filter:has(.video-filter)'
  // nri-banking profile tabs ("Select your NRI Banking Profile"): heading, pill buttons and the
  // white tiles of each panel sit straight on the page background
  + `, ${PLAIN_TABS}`;

/*
 * Components whose heading and content are centred on the source get "center": the trust-marker
 * statistics, and an icon-card grid introduced by an eyebrow + title (landing pages: "WHAT DO YOU
 * NEED TODAY?" / "Every financial need, one trusted bank"; at least two headings in its heading
 * strip). A grid with a single left-aligned title (product pages) stays a no-card component.
 */
function isCentered(el) {
  if (el.matches('.trust-marker')) return true;
  if (!el.matches('.financial-products-grid')) return false;
  const strip = el.querySelector('.financial-products__heading');
  return !!strip && [...strip.querySelectorAll(HEADINGS)].filter((h) => clean(h.textContent)).length >= 2;
}

/*
 * Conclusion components (.conclusion with its .conclusion__wrap card, e.g. customer-care
 * "Transaction confirmation numbers") draw a light-grey (#e9edf1) rounded band instead of a white
 * card: "light-grey".
 */
function isLightGreyBand(el) {
  return el.matches('.conclusion') || !!el.querySelector(':scope > .container .conclusion__wrap, .conclusion > .conclusion__wrap');
}

// Tab widgets: AEM tabs (.tabs__list + .tab__content) and the NRI profile tabs
// (.NRI_tabs__list + .tab_content, .NRI_tab_btn buttons paired with panels by aria-controls)
const TAB_LIST = '.tabs__list, .NRI_tabs__list';
const TAB_CONTENT = '.tab__content, .tab_content';

/** The two columns of a column container: [{ el, span }] (span from .col-<n>, 0 if unknown). */
function splitColumns(el) {
  const grid = el.matches('.column-control') ? el : el.querySelector('.column-control');
  if (!grid) return [];
  return [...grid.children]
    .filter((col) => [...col.classList].some((c) => /^col-\d+$/.test(c)) && hasContent(col))
    .map((col) => {
      const span = [...col.classList].map((c) => c.match(/^col-(\d+)$/)).find(Boolean);
      return { el: col, span: span ? Number(span[1]) : 0 };
    });
}

/** Base style of a top-level component, derived from its classes / children. */
function detectStyle(el) {
  if (el.matches('.hero-banner, .nri-banner')
    || el.querySelector('.hero-widget, .nri-landing-banner, .hero-widget-wrapper')) return 'orange';
  if (el.matches('.column-container, .column-control')) {
    const columns = splitColumns(el);
    const ratio = columns.length === 2 && columns[0].span + columns[1].span === 12
      ? `, cols-${columns[0].span}-${columns[1].span}` : '';
    // Every column holds only no-card components: the columns sit on the page background
    const plain = columns.length > 0 && columns.every(({ el: col }) => {
      const parts = [...col.querySelectorAll('.cmp-container > *, .aem-Grid > *')]
        .filter((c) => !c.matches(LAYOUT) && hasContent(c));
      return parts.length > 0 && parts.every((c) => c.matches(NO_CARD));
    });
    return `${plain ? '' : 'white, '}split${ratio}`;
  }
  if (isCentered(el)) return 'center';
  if (isLightGreyBand(el)) return 'light-grey';
  if (el.matches(NO_CARD)) return '';
  return 'white';
}

/**
 * The tab button of a panel: the button whose aria-controls is the panel id, else the one whose id
 * is "<panel id minus -tabpanel>-tab", else the button at the panel's position.
 */
function buttonFor(panel, index, buttons) {
  let button = null;
  if (panel.id) {
    button = buttons.find((b) => b.getAttribute('aria-controls') === panel.id) || null;
    if (!button && panel.id.endsWith('-tabpanel')) {
      const id = panel.id.replace(/-tabpanel$/, '-tab');
      button = buttons.find((b) => b.id === id) || null;
    }
  }
  return button || buttons[index] || null;
}

/**
 * Page-level tab containers hold whole page components in their panels. Replace each one with the
 * contents of its panels (all panels, hidden ones too, in source order) and drop the button strip.
 * The element children of each panel are marked with the panel's tab label (PAGE_TAB_ATTR), so
 * every section built from them gets "Page Tab | <label>" metadata.
 * Nested .discover-product tab widgets are components and stay untouched.
 */
function unwrapPageTabs(root) {
  const wrappers = [...root.querySelectorAll('.tabs.panelcontainer:not(.discover-product)')]
    .filter((el) => !el.parentElement.closest('.tabs.panelcontainer:not(.discover-product)'));
  wrappers.forEach((wrapper) => {
    // The wrapper's own strip and panels come first in document order (nested widgets sit inside panels)
    const list = wrapper.querySelector('.tabs__list');
    const content = wrapper.querySelector('.tab__content');
    if (!content) return;
    const panels = [...content.children].filter((p) => p.tagName === 'DIV');
    const holdsComponents = panels.some((p) => p.querySelector('.aem-GridColumn, .column-container, [class*="cmp-spacing"]'));
    if (!holdsComponents) return;
    const buttons = list ? [...list.querySelectorAll('button, [role="tab"]')] : [];
    // Tab labels only make sense with at least two panels that have content
    const labelled = buttons.length > 1 && panels.filter(hasContent).length > 1;
    panels.forEach((panel, i) => {
      const button = labelled ? buttonFor(panel, i, buttons) : null;
      const label = button ? clean(button.textContent) : '';
      if (!label) return;
      [...panel.children].forEach((child) => child.setAttribute(PAGE_TAB_ATTR, label));
    });
    if (list) list.remove();
    const nodes = panels.flatMap((p) => [...p.childNodes]);
    wrapper.replaceWith(...nodes);
  });
}

/** Page-level tab label of a component ('' outside page-level tabs). */
function pageTabOf(el) {
  const marked = el.closest(`[${PAGE_TAB_ATTR}]`);
  return marked ? marked.getAttribute(PAGE_TAB_ATTR) : '';
}

/**
 * Tab widget inside a component: returns { list, tabs: [{ panel, label }] } or null.
 * Panels are the children of .tab__content; labels come from the button whose aria-controls is the
 * panel id (or whose id is "<panel-id minus -tabpanel>-tab"), falling back to button order.
 * Split layouts (e.g. FAQs + blogs/videos tabs) are not treated as tab sections.
 */
function findTabPanels(component) {
  if (detectStyle(component) !== 'white' && !component.matches(PLAIN_TABS)) return null;
  const content = component.querySelector(TAB_CONTENT);
  const list = component.querySelector(TAB_LIST);
  if (!content || !list) return null;
  // Tabs owned by a parser stay intact: eligibility tabs (cards-checklist pairs buttons and panels by
  // aria-controls), filter tabs of a card catalogue (cards-product collects the category labels) and
  // any strip inside an element already claimed as a block (data-excat-block, set before this hook).
  if (list.closest('.product-eligibility, .tab-card-list-widget, [data-excat-block]')) return null;
  const allPanels = [...content.children].filter((p) => p.tagName === 'DIV');
  const buttons = [...list.querySelectorAll('button')];
  if (allPanels.length < 2) {
    // One tab is no tab set: drop the stray label strip
    list.remove();
    return null;
  }
  // Panels rendered empty (their content only loads on click, e.g. calculator tabs) are UI
  // shells: with fewer than two panels left there is no tab set to author, so the widget stays
  // one section and the shells plus the button strip are dropped.
  const panels = allPanels.filter(hasContent);
  if (panels.length < 2) {
    allPanels.filter((p) => !panels.includes(p)).forEach((p) => p.remove());
    list.remove();
    return null;
  }
  const tabs = panels.map((panel) => {
    const button = buttonFor(panel, allPanels.indexOf(panel), buttons);
    const label = button ? clean(button.textContent) : '';
    return { panel, label };
  });
  return { list, tabs };
}

/** Top-level content components in document order. */
function findComponents(root) {
  const start = root.querySelector('.root') || root;
  const out = [];
  const walk = (parent) => {
    [...parent.children].forEach((child) => {
      if (child.matches(SKIP) || child.closest('header, footer')) return;
      if (child.matches(LAYOUT)) {
        walk(child);
        return;
      }
      if (hasContent(child)) out.push(child);
    });
  };
  walk(start);
  return out;
}

/** A .text-rte component whose only content is one heading. */
function isHeadingOnly(el) {
  if (!el.matches('.text-rte') || el.querySelector('img, picture, video, iframe, table')) return false;
  const headings = el.querySelectorAll(HEADINGS);
  return headings.length === 1 && clean(headings[0].textContent) !== ''
    && clean(headings[0].textContent) === clean(el.textContent);
}

/** Fallback: template section selectors (first matching selector wins). */
function findFromTemplate(root, template) {
  const sections = (template && template.sections) || [];
  const out = [];
  sections.forEach((section) => {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      let el = null;
      try { el = root.querySelector(sel); } catch (e) { el = null; }
      if (el) {
        out.push({ id: section.id, el, anchor: el, style: section.style || null });
        break;
      }
    }
  });
  return out;
}

/**
 * Build the ordered list of { id, el, anchor, style, tab } section entries.
 * `anchor` is where the section break goes (a leading heading-only component), `el` the component,
 * `tab` the page-level tab label ('' outside page-level tabs).
 */
function buildSections(root, template) {
  unwrapPageTabs(root);
  const components = findComponents(root);
  if (!components.length) return findFromTemplate(root, template);

  const entries = [];
  let lead = null;
  components.forEach((component, ci) => {
    // Keep a heading with the next component of the same page tab (a lead stays first if several
    // follow each other)
    const next = components[ci + 1];
    if (next && isHeadingOnly(component) && pageTabOf(next) === pageTabOf(component)) {
      if (!lead) lead = component;
      return;
    }
    const tab = pageTabOf(component);
    const style = detectStyle(component);
    let anchor = lead || component;
    if (lead && /\bwhite\b/.test(style)) {
      // The heading is its own component on the source, on the page background above the card
      entries.push({ id: `s${ci}-lead`, el: lead, anchor: lead, style: '', tab });
      anchor = component;
    }
    lead = null;
    const tabWidget = findTabPanels(component);
    // Section for the component itself (for tab widgets: the heading part)
    entries.push({ id: `s${ci}`, el: component, anchor, style, tab });
    if (!tabWidget) return;

    tabWidget.tabs.forEach(({ panel, label }, ti) => {
      if (label) {
        const h3 = document.createElement('h3');
        h3.textContent = label;
        panel.prepend(h3);
      }
      // "white, tabs" in a white card; "tabs" only for PLAIN_TABS (style '')
      const panelStyle = [style, 'tabs'].filter(Boolean).join(', ');
      entries.push({ id: `s${ci}-tab${ti}`, el: panel, anchor: panel, style: panelStyle, tab });
    });
    // Labels now live in the panels; drop the original button strip
    tabWidget.list.remove();
  });
  return entries;
}

export default function transform(hookName, element, payload) {
  const { template } = payload || {};

  if (hookName === 'beforeTransform') {
    const sections = buildSections(element, template);
    if (!sections.length) return;
    sections[sections.length - 1].el.setAttribute(LAST_ATTR, 'true');

    // Reverse walk so insertions never shift the elements still to process
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const { id, anchor, style, tab } = sections[i];
      if (i === 0 && !style && !tab) continue;
      const hr = document.createElement('hr');
      if (style || tab) hr.setAttribute(SECTION_ATTR, id);
      if (style) hr.setAttribute(STYLE_ATTR, style);
      if (tab) hr.setAttribute(TAB_ATTR, tab);
      if (i === 0) hr.setAttribute(FIRST_ATTR, 'true');
      anchor.before(hr);
    }
  }

  if (hookName === 'afterTransform') {
    element.querySelectorAll(`[${PAGE_TAB_ATTR}]`).forEach((el) => el.removeAttribute(PAGE_TAB_ATTR));
    const last = element.querySelector(`[${LAST_ATTR}]`);
    const breaks = [...element.querySelectorAll('hr')];
    for (let i = breaks.length - 1; i >= 0; i -= 1) {
      const hr = breaks[i];
      const style = hr.getAttribute(STYLE_ATTR);
      const tab = hr.getAttribute(TAB_ATTR);
      if (style || tab) {
        // "Page Tab": page-level tab label (see decoratePageTabs() in scripts/scripts.js)
        const cells = {};
        if (style) cells.style = style;
        if (tab) cells['Page Tab'] = tab;
        const meta = WebImporter.Blocks.createBlock(document, {
          name: 'Section Metadata',
          cells,
        });
        // Section ends right before the next break, or after the last section
        const next = breaks[i + 1];
        if (next) next.before(meta);
        else if (last) last.after(meta);
        else element.append(meta);
      }
      hr.removeAttribute(SECTION_ATTR);
      hr.removeAttribute(STYLE_ATTR);
      hr.removeAttribute(TAB_ATTR);
      if (hr.hasAttribute(FIRST_ATTR)) hr.remove();
    }
    if (last) last.removeAttribute(LAST_ATTR);
  }
}
