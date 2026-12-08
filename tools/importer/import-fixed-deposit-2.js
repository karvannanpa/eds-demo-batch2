/* eslint-disable */
/* global WebImporter */

import calculatorFdParser from './parsers/calculator-fd.js';
import cardsRedirectParser from './parsers/cards-redirect.js';
import faqListParser from './parsers/faq-list-icici.js';
import cardsCarouselParser from './parsers/cards-carousel.js';
import cardsLinksParser from './parsers/cards-links.js';
import cleanupTransformer from './transformers/icici-cleanup.js';
import sectionsTransformer from './transformers/icici-sections.js';

const PAGE_TEMPLATE = {
  "name": "fixed-deposit-2",
  "urls": [
    "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-calculator"
  ],
  "representativeUrl": "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit/fd-calculator",
  "description": "FD calculator page: breadcrumb + H1 title with CTAs on the grey page background, white fixed-deposit calculator card, dark redirect tile, About accordion card, FAQs + Blogs/Videos split cards and a related-pages link-pill card.",
  "blocks": [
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
      "name": "cards-links",
      "instances": [
        ".entry-points .grid"
      ]
    }
  ],
  "urlPattern": "/personal-banking/deposits/fixed-deposit/*",
  "sections": [
    {
      "id": "rc3",
      "name": "Page title (breadcrumb, H1, intro, CTAs)",
      "selector": [
        "div.breadcrumb",
        "div.text-rte:has(h1)"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".breadcrumb .breadcrumb__list",
        "div.text-rte:has(h1) .rte-content"
      ]
    },
    {
      "id": "rc5",
      "name": "Fixed Deposit calculator",
      "selector": [
        "div.fd-calculator-widget"
      ],
      "style": "white",
      "blocks": [
        "calculator-fd"
      ],
      "defaultContent": []
    },
    {
      "id": "rc6",
      "name": "Find the Right Deposit for Your Needs",
      "selector": [
        "div.redirections"
      ],
      "style": null,
      "blocks": [
        "cards-redirect"
      ],
      "defaultContent": []
    },
    {
      "id": "rc7",
      "name": "About Fixed Deposit calculator",
      "selector": [
        "div.faq-widget.cmp-spacing"
      ],
      "style": "white",
      "blocks": [
        "faq-list"
      ],
      "defaultContent": [
        ".faq-widget.cmp-spacing .cmp__heading"
      ]
    },
    {
      "id": "rc8",
      "name": "FAQs + Blogs and Videos",
      "selector": [
        "div.column-container"
      ],
      "style": "white, split, cols-8-4",
      "blocks": [
        "faq-list",
        "cards-carousel"
      ],
      "defaultContent": [
        ".column-container .faqs-widgets > .cmp__heading",
        ".column-container .faq-link",
        ".blogs-and-videos .blogs__videos-title-text",
        ".blogs-and-videos .tabs__list"
      ]
    },
    {
      "id": "rc11",
      "name": "Explore Fixed Deposit related pages",
      "selector": [
        "div.entry-points"
      ],
      "style": "white",
      "blocks": [
        "cards-links"
      ],
      "defaultContent": [
        ".entry-points .cmp__heading"
      ]
    }
  ]
};

const parsers = {
  'calculator-fd': calculatorFdParser,
  'cards-redirect': cardsRedirectParser,
  'faq-list': faqListParser,
  'cards-carousel': cardsCarouselParser,
  'cards-links': cardsLinksParser,
};
// Live-page steps of parsers, awaited in preprocess while the page scripts still run (before the
// importer re-creates the body). None for this template.
const parserPreprocessors = [];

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
