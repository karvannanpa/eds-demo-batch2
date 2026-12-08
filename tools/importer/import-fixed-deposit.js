/* eslint-disable */
/* global WebImporter */

import cardsChecklistParser from './parsers/cards-checklist.js';
import cardsRedirectParser from './parsers/cards-redirect.js';
import cardsLinksParser from './parsers/cards-links.js';
import promoPosterParser from './parsers/promo-poster.js';
import calculatorFdParser from './parsers/calculator-fd.js';
import faqListParser from './parsers/faq-list-icici.js';
import cardsCarouselParser from './parsers/cards-carousel.js';
import tableRatesParser, { preprocess as tableRatesPreprocess } from './parsers/table-rates.js';
import cleanupTransformer from './transformers/icici-cleanup.js';
import sectionsTransformer from './transformers/icici-sections.js';
import pageCorrectionsTransformer from './transformers/icici-page-corrections.js';

const PAGE_TEMPLATE = {
  "name": "fixed-deposit",
  "urls": [
    "https://www.icici.bank.in/customer-care",
    "https://www.icici.bank.in/find-atm-branch",
    "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-interest-rates",
    "https://www.icici.bank.in/servicecharges-and-fees"
  ],
  "representativeUrl": "https://www.icici.bank.in/customer-care",
  "description": "Service and information pages (customer care, ATM/branch finder, FD interest rates, service charges): breadcrumb + H1 title, white check-item and link-pill cards, rate tables, FAQ accordions, redirect tile and app poster on the grey page background.",
  "blocks": [
    {
      "name": "cards-checklist",
      "instances": [
        ".why-get-it-from-us .whygetitfromus__content:has(.orange-tick)"
      ]
    },
    {
      "name": "cards-redirect",
      "instances": [
        ".redirections .redirection"
      ]
    },
    {
      "name": "cards-links",
      "instances": [
        ".entry-points .grid",
        ".entry__point .grid"
      ]
    },
    {
      "name": "promo-poster",
      "instances": [
        ".poster .poster__wrap"
      ]
    },
    {
      "name": "calculator-fd",
      "instances": [
        ".fd-calculator-widget .fd-calc-gen"
      ]
    },
    {
      "name": "faq-list",
      "instances": [
        ".column-container .faq-widget .faq-section",
        ".faq-widget .faq-section"
      ]
    },
    {
      "name": "cards-carousel",
      "instances": [
        ".blogs-and-videos .tab__content-wrapper:not(.video__blog) .tab__content-carousel"
      ]
    },
    {
      "name": "table-rates",
      "instances": [
        ".interest-rates-table",
        ".text-rte .rte-content div.table > table"
      ]
    }
  ],
  "urlPattern": "/*",
  "sections": [
    {
      "id": "rc3-1",
      "name": "Page title",
      "selector": [
        "div.breadcrumb",
        "div.breadcrumb + div.text-rte"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".breadcrumb .breadcrumb__list",
        "div.breadcrumb + div.text-rte .rte-content"
      ]
    },
    {
      "id": "rc3-2",
      "name": "Connect with us 24/7 from anywhere",
      "selector": [
        "div.why-get-it-from-us:has(#connect-with-us-247-from-anywhere)",
        "div.why-get-it-from-us:not(.cmp-spacing)"
      ],
      "style": "white",
      "blocks": [
        "cards-checklist"
      ],
      "defaultContent": [
        "#connect-with-us-247-from-anywhere .cmp__heading"
      ]
    },
    {
      "id": "rc3-3",
      "name": "Safety advisory",
      "selector": [
        "div.text-rte.cmp-spacing-24"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        "div.text-rte.cmp-spacing-24 .rte-content"
      ]
    },
    {
      "id": "rc3-4",
      "name": "Bank easy with WhatsApp",
      "selector": [
        "div.redirections",
        "#bank-easy-with-whatsapp"
      ],
      "style": null,
      "blocks": [
        "cards-redirect"
      ],
      "defaultContent": []
    },
    {
      "id": "rc4",
      "name": "Fraud reporting",
      "selector": [
        "div.why-get-it-from-us:has(#fraud-reporting)",
        "div.why-get-it-from-us.cmp-spacing"
      ],
      "style": "white",
      "blocks": [
        "cards-checklist"
      ],
      "defaultContent": [
        "#fraud-reporting .cmp__heading"
      ]
    },
    {
      "id": "rc6",
      "name": "Transaction confirmation numbers",
      "selector": [
        "div.conclusion.cmp-spacing",
        ".conclusion .conclusion__wrap"
      ],
      "style": "light-grey",
      "blocks": [],
      "defaultContent": [
        ".conclusion__wrap .conclusion-heading",
        ".conclusion__wrap .conclusion-text"
      ]
    },
    {
      "id": "rc7",
      "name": "Quick links",
      "selector": [
        "div.entry-points",
        "#quick-links"
      ],
      "style": "white",
      "blocks": [
        "cards-links"
      ],
      "defaultContent": [
        ".entry-points .cmp__heading"
      ]
    },
    {
      "id": "rc9",
      "name": "Seamless Mobile Banking",
      "selector": [
        "div.poster.cmp-spacing",
        "#seamless-mobile-banking"
      ],
      "style": null,
      "blocks": [
        "promo-poster"
      ],
      "defaultContent": []
    }
  ]
};

const parsers = {
  'cards-checklist': cardsChecklistParser,
  'cards-redirect': cardsRedirectParser,
  'cards-links': cardsLinksParser,
  'promo-poster': promoPosterParser,
  'calculator-fd': calculatorFdParser,
  'faq-list': faqListParser,
  'cards-carousel': cardsCarouselParser,
  'table-rates': tableRatesParser,
};
// Live-page steps of parsers, awaited in preprocess while the page scripts still run (before the
// importer re-creates the body): e.g. table-rates clicks every rate-slab tab and stores each
// redrawn table in a hidden holder its parser reads in transform.
const parserPreprocessors = [tableRatesPreprocess];

// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [pageCorrectionsTransformer];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: async (payload) => {
    for (const capture of parserPreprocessors) {
      try { await capture(payload.document); }
      catch (e) { console.error('Parser preprocess failed:', e); }
    }
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
