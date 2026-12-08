/* eslint-disable */
/* global WebImporter */

import heroSplitParser from './parsers/hero-split.js';
import cardsChecklistParser from './parsers/cards-checklist.js';
import calculatorEduLoanParser from './parsers/calculator-edu-loan.js';
import cardsFeatureParser from './parsers/cards-feature-icici.js';
import faqListParser from './parsers/faq-list-icici.js';
import cardsLinksParser from './parsers/cards-links.js';
import cardsCarouselParser from './parsers/cards-carousel.js';
import quoteReviewParser from './parsers/quote-review.js';
import calculatorLoanEmiParser from './parsers/calculator-loan-emi.js';
import cardsProductParser from './parsers/cards-product.js';
import stepsParser from './parsers/steps.js';
import calculatorFdParser from './parsers/calculator-fd.js';
import promoPosterParser from './parsers/promo-poster.js';
import cardsRedirectParser from './parsers/cards-redirect.js';
import tickerLogosParser from './parsers/ticker-logos.js';
import cleanupTransformer from './transformers/icici-cleanup.js';
import sectionsTransformer from './transformers/icici-sections.js';

const PAGE_TEMPLATE = {
  "name": "personal-banking",
  "urls": [
    "https://www.icici.bank.in/campus-power",
    "https://www.icici.bank.in/nri-banking/nriedge",
    "https://www.icici.bank.in/personal-banking/accounts/savings-account",
    "https://www.icici.bank.in/personal-banking/cards/credit-card",
    "https://www.icici.bank.in/personal-banking/cards/prepaid-card/pockets",
    "https://www.icici.bank.in/personal-banking/deposits/fixed-deposit",
    "https://www.icici.bank.in/personal-banking/help/online-safe-banking",
    "https://www.icici.bank.in/personal-banking/loans/home-loan",
    "https://www.icici.bank.in/personal-banking/loans/personal-loan",
    "https://www.icici.bank.in/personal-banking/ways-to-bank/mobile-banking/imobile",
    "https://www.icici.bank.in/personal-banking/ways-to-bank/net-banking"
  ],
  "representativeUrl": "https://www.icici.bank.in/campus-power",
  "description": "To be named in naming step",
  "blocks": [
    {
      "name": "hero-split",
      "instances": [
        ".hero-banner .hero-widget",
        ".hero-banner",
        ".nri-banner"
      ]
    },
    {
      "name": "cards-product",
      "instances": [
        ".tab-card-list-widget .credit-card",
        ".card-suggestion-widget .card__list-items",
        ".discover-product-deposits .dep-subproducts__wrapper"
      ]
    },
    {
      "name": "steps",
      "instances": [
        ".steps-to-apply .steps-tp-apply"
      ]
    },
    {
      "name": "calculator-fd",
      "instances": [
        ".fd-calculator-widget .fd-calc-gen",
        ".savings-account-calculator .savings_calc"
      ]
    },
    {
      "name": "cards-checklist",
      "instances": [
        ".product-summary .product-redirection-list",
        ".best-for-v1 .product-redirection-list",
        ".product-eligibility .tabs-small",
        ".product-eligibility .product-eligibility__description-list",
        ".why-get-it-from-us .whygetitfromus__content:has(.orange-tick)"
      ]
    },
    {
      "name": "calculator-edu-loan",
      "instances": [
        ".education-loan-calculator .edu-loan__calc"
      ]
    },
    {
      "name": "cards-feature",
      "instances": [
        ".product-list .product-list-wrapper",
        ".product-benefits-v1 .max-benefits__lists",
        ".discover-product .loan-suggestion-widget",
        ".why-get-it-from-us .whygetitfromus__content:not(:has(.orange-tick))",
        ".blog-video-article-filter .article-cards",
        ".financial-products-grid .financial-products__cards",
        ".third-party-offers .card__list"
      ]
    },
    {
      "name": "faq-list",
      "instances": [
        ".faq-widget .faq-section"
      ]
    },
    {
      "name": "cards-links",
      "instances": [
        ".entry-points .grid"
      ]
    },
    {
      "name": "cards-carousel",
      "instances": [
        ".blogs-and-videos .tab__content-wrapper:not(.video__blog) .tab__content-carousel",
        ".blog-video-article-carousel .recommended-blogs-videos__wrapper",
        ".promo-carousel .recommended-blogs-videos__wrapper"
      ]
    },
    {
      "name": "quote-review",
      "instances": [
        ".reviews-widget .common-slider__card"
      ]
    },
    {
      "name": "calculator-loan-emi",
      "instances": [
        ".home-loan-calculator-widget",
        "div.card-emi-calculator",
        ".personal-loan-calculator-widget"
      ]
    },
    {
      "name": "promo-poster",
      "instances": [
        ".poster .poster__wrap"
      ]
    },
    {
      "name": "cards-redirect",
      "instances": [
        ".redirections .redirection"
      ]
    },
    {
      "name": "ticker-logos",
      "instances": [
        ".best-for-v1 .marquee-wrap"
      ]
    }
  ],
  "urlPattern": "/*",
  "sections": [
    {
      "id": "rc3",
      "name": "Hero",
      "selector": [
        ".hero-banner"
      ],
      "style": "orange",
      "blocks": [
        "hero-split"
      ],
      "defaultContent": []
    },
    {
      "id": "rc4",
      "name": "Best For summary",
      "selector": [
        ".product-summary",
        "#explore-all-your-education-needs"
      ],
      "style": "white",
      "blocks": [
        "cards-checklist"
      ],
      "defaultContent": [
        ".product-summary .product-redirection-strip-text",
        ".product-summary .product-redirection-title"
      ]
    },
    {
      "id": "rc5",
      "name": "Education Loan EMI / Tax Benefit Calculator",
      "selector": [
        "div.education-loan-calculator.cmp-spacing",
        "#education-loan-emi-tax-benefit-calculator-nbsp"
      ],
      "style": "white",
      "blocks": [
        "calculator-edu-loan"
      ],
      "defaultContent": [
        ".education-loan-calculator .calc_comp-container > .cmp__heading"
      ]
    },
    {
      "id": "rc7",
      "name": "Campus Power - Your Solution for Education Loans",
      "selector": [
        ".product-list",
        "#campus-power-your-solution-for-education-loans"
      ],
      "style": "white",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".product-list .product-list__title"
      ]
    },
    {
      "id": "rc8",
      "name": "How to get Maximum Benefits of Campus Power",
      "selector": [
        "#how-to-get-maximum-benefits-of-campus-power",
        "div.product-benefits-v1.blue-shadow:nth-of-type(6)"
      ],
      "style": "white",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#how-to-get-maximum-benefits-of-campus-power .max-benefits__wrapper > .cmp__heading"
      ]
    },
    {
      "id": "rc10",
      "name": "Campus Power Solutions (tabs heading)",
      "selector": [
        ".discover-product.cmp-card > .cmp__heading",
        "#discover-product-d3b61a163b .discover-product.cmp-card > .cmp__heading"
      ],
      "style": "white",
      "blocks": [],
      "defaultContent": [
        ".discover-product.cmp-card > .cmp__heading"
      ]
    },
    {
      "id": "rc10-tab-canada",
      "name": "Campus Power Solutions - Canada tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(1)",
        "#discover-product-d3b61a163b-item-34279e8148-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(1)"
      ]
    },
    {
      "id": "rc10-tab-usa",
      "name": "Campus Power Solutions - USA tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(2)",
        "#discover-product-d3b61a163b-item-c0b4813e11-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(2)"
      ]
    },
    {
      "id": "rc10-tab-uk",
      "name": "Campus Power Solutions - UK tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(3)",
        "#discover-product-d3b61a163b-item-3179d4226b-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(3)"
      ]
    },
    {
      "id": "rc10-tab-germany",
      "name": "Campus Power Solutions - Germany tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(4)",
        "#discover-product-d3b61a163b-item-a78251a518-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(4)"
      ]
    },
    {
      "id": "rc10-tab-australia",
      "name": "Campus Power Solutions - Australia tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(5)",
        "#discover-product-d3b61a163b-item-a4fb1157c3-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(5)"
      ]
    },
    {
      "id": "rc10-tab-india",
      "name": "Campus Power Solutions - India tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(6)",
        "#discover-product-d3b61a163b-item-bbd3300d7e-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(6)"
      ]
    },
    {
      "id": "rc10-tab-others",
      "name": "Campus Power Solutions - Others tab",
      "selector": [
        ".discover-product .tab__content > div:nth-of-type(7)",
        "#discover-product-d3b61a163b-item-cacc930b1a-tabpanel"
      ],
      "style": "white, tabs",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        ".discover-product .tabs__list > button:nth-of-type(7)"
      ]
    },
    {
      "id": "rc11",
      "name": "Explore our offerings around the world",
      "selector": [
        "#explore-our-offerings-around-the-world",
        "div.product-benefits-v1.blue-shadow:nth-of-type(9)"
      ],
      "style": "white",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#explore-our-offerings-around-the-world .max-benefits__wrapper > .cmp__heading"
      ]
    },
    {
      "id": "rc12",
      "name": "About Campus Power",
      "selector": [
        "div.faq-widget.orange-shadow",
        "#about-campus-power"
      ],
      "style": "white",
      "blocks": [
        "faq-list"
      ],
      "defaultContent": [
        "div.faq-widget.orange-shadow .cmp__heading"
      ]
    },
    {
      "id": "rc13",
      "name": "Explore",
      "selector": [
        ".entry-points",
        "#explore"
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
      "id": "rc14",
      "name": "Campus Power FAQs + Blogs",
      "selector": [
        ".column-container",
        ".column-control.grid"
      ],
      "style": "white, split",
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
      "id": "rc15",
      "name": "Take a word from our customers",
      "selector": [
        ".reviews-widget",
        "#take-a-word-from-our-customers"
      ],
      "style": "white",
      "blocks": [
        "quote-review"
      ],
      "defaultContent": [
        ".reviews-widget .cmp__heading"
      ]
    }
  ]
};

const parsers = {
  'hero-split': heroSplitParser,
  'cards-checklist': cardsChecklistParser,
  'calculator-edu-loan': calculatorEduLoanParser,
  'cards-feature': cardsFeatureParser,
  'faq-list': faqListParser,
  'cards-links': cardsLinksParser,
  'cards-carousel': cardsCarouselParser,
  'quote-review': quoteReviewParser,
  'calculator-loan-emi': calculatorLoanEmiParser,
  'cards-product': cardsProductParser,
  steps: stepsParser,
  'calculator-fd': calculatorFdParser,
  'promo-poster': promoPosterParser,
  'cards-redirect': cardsRedirectParser,
  'ticker-logos': tickerLogosParser,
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
