/* eslint-disable */
/* global WebImporter */

import heroPhotoParser from './parsers/hero-photo.js';
import cardsFeatureParser from './parsers/cards-feature-icici.js';
import cardsQuickActionsParser from './parsers/cards-quick-actions.js';
import cardsLinksParser from './parsers/cards-links.js';
import calculatorLoanEmiParser from './parsers/calculator-loan-emi.js';
import cardsProductParser from './parsers/cards-product.js';
import cardsStatsParser from './parsers/cards-stats.js';
import promoPosterParser from './parsers/promo-poster.js';
import calculatorFdParser from './parsers/calculator-fd.js';
import cardsRedirectParser from './parsers/cards-redirect.js';
import cleanupTransformer from './transformers/icici-cleanup.js';
import sectionsTransformer from './transformers/icici-sections.js';

const PAGE_TEMPLATE = {
  "name": "business-banking",
  "urls": [
    "https://www.icici.bank.in/",
    "https://www.icici.bank.in/business-banking",
    "https://www.icici.bank.in/nri-banking"
  ],
  "representativeUrl": "https://www.icici.bank.in/",
  "description": "To be named in naming step",
  "blocks": [
    {
      "name": "hero-photo",
      "instances": [
        ".hero-banner-v5 .hero-banner-new",
        ".hero-banner-v5 .hero-banner"
      ]
    },
    {
      "name": "cards-feature",
      "instances": [
        ".financial-products-grid .financial-products__cards",
        ".things-you-will-need .NRI_tab_content"
      ]
    },
    {
      "name": "cards-quick-actions",
      "instances": [
        ".getsupport .get__support",
        ".get-support-widget .get__support"
      ]
    },
    {
      "name": "cards-links",
      "instances": [
        ".column-container .entry-points .grid",
        ".entry__point .grid"
      ]
    },
    {
      "name": "calculator-loan-emi",
      "instances": [
        ".column-container .home-page-loan-calculator-v2",
        ".column-container .home-page-loan-calculator",
        ".column-container .get__loan"
      ]
    },
    {
      "name": "cards-product",
      "instances": [
        ".discover-product .card-suggestion-widget .card__list-items",
        ".card-suggestion-widget .card__list-items"
      ]
    },
    {
      "name": "cards-stats",
      "instances": [
        ".trust-marker .trust-and-key__statistics"
      ]
    },
    {
      "name": "promo-poster",
      "instances": [
        ".poster .poster__wrap",
        ".poster-component-country-variation .poster__country"
      ]
    },
    {
      "name": "calculator-fd",
      "instances": [
        ".fd-calculator-widget .fd-calc-gen"
      ]
    },
    {
      "name": "cards-redirect",
      "instances": [
        ".redirections .redirection"
      ]
    }
  ],
  "urlPattern": "/*",
  "sections": [
    {
      "id": "rc3-1",
      "name": "Hero banner",
      "selector": [
        ".hero-banner-v5.aem-GridColumn",
        ".hero-banner-v5"
      ],
      "style": null,
      "blocks": [
        "hero-photo"
      ],
      "defaultContent": []
    },
    {
      "id": "rc3-2",
      "name": "What do you need today",
      "selector": [
        ".financial-products-grid"
      ],
      "style": "center",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".financial-products-grid .financial-products__heading"
      ]
    },
    {
      "id": "rc3-3",
      "name": "Get support quick actions",
      "selector": [
        ".getsupport",
        ".get-support-widget"
      ],
      "style": null,
      "blocks": [
        "cards-quick-actions"
      ],
      "defaultContent": []
    },
    {
      "id": "rc3-4",
      "name": "Open an Account + Choose Your Loan",
      "selector": [
        ".column-container"
      ],
      "style": "white, split, cols-5-7",
      "blocks": [
        "cards-links",
        "calculator-loan-emi"
      ],
      "defaultContent": [
        ".column-container .entry__point > .cmp__heading",
        ".column-container .entry__point > .cta__btn",
        ".column-container .get__loan .get__loan-title"
      ]
    },
    {
      "id": "rc3-5",
      "name": "Exclusive programmes",
      "selector": [
        ".card-suggestion-widget.orange-shadow",
        ".discover-product.tabs.panelcontainer"
      ],
      "style": "white",
      "blocks": [
        "cards-product"
      ],
      "defaultContent": [
        ".card-suggestion-widget .card__sub-heading",
        ".discover-product.cmp-card > .cmp__heading"
      ]
    },
    {
      "id": "rc3-6",
      "name": "The spirit behind our service",
      "selector": [
        ".trust-marker"
      ],
      "style": "center",
      "blocks": [
        "cards-stats"
      ],
      "defaultContent": [
        ".trust-marker .trust-and-key__heading",
        ".trust-marker .trust-and-key__description",
        ".trust-marker .trust-and-key__disclaimer"
      ]
    },
    {
      "id": "rc3-7",
      "name": "Seamless mobile banking",
      "selector": [
        ".poster.cmp-spacing",
        ".poster-component-country-variation"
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
  'hero-photo': heroPhotoParser,
  'cards-feature': cardsFeatureParser,
  'cards-quick-actions': cardsQuickActionsParser,
  'cards-links': cardsLinksParser,
  'calculator-loan-emi': calculatorLoanEmiParser,
  'cards-product': cardsProductParser,
  'cards-stats': cardsStatsParser,
  'promo-poster': promoPosterParser,
  'calculator-fd': calculatorFdParser,
  'cards-redirect': cardsRedirectParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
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
  preprocess: (payload) => {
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
