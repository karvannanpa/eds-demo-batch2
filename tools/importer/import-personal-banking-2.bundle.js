/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // tools/importer/import-personal-banking-2.js
  var import_personal_banking_2_exports = {};
  __export(import_personal_banking_2_exports, {
    default: () => import_personal_banking_2_default
  });

  // tools/importer/parsers/cards-video-carousel.js
  var SOURCE_ORIGIN = "https://www.icici.bank.in";
  var FEED_ATTR = "data-excat-video-feed";
  var WIDGET = '[data-component="video-carousel"]';
  function clean(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function absolute(value) {
    if (!value) return "";
    try {
      return new URL(value, SOURCE_ORIGIN).href;
    } catch (e) {
      return value;
    }
  }
  function preprocess(document2) {
    return __async(this, null, function* () {
      const widgets = [...document2.querySelectorAll(`${WIDGET}[data-endpoint][data-videosdetails]`)];
      for (const widget of widgets) {
        if (widget.hasAttribute(FEED_ATTR)) continue;
        try {
          const ids = JSON.parse(widget.getAttribute("data-videosdetails")).map((v) => v.videoId).filter(Boolean);
          const endpoint = new URL(widget.getAttribute("data-endpoint"), document2.location.href).href;
          const response = yield fetch(endpoint, { credentials: "same-origin" });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const json = yield response.json();
          const entries = Array.isArray(json) ? json : json[widget.getAttribute("data-root-key") || "Videodata"] || [];
          const videos = ids.map((id) => entries.find((v) => v.videoid === id)).filter(Boolean).map((v) => ({
            title: clean(v.videotitle),
            link: clean(v.detailpagelink),
            category: clean(v.category),
            subcategory: clean(v.subcategory),
            image: clean(v.thumbnailimage)
          }));
          widget.setAttribute(FEED_ATTR, JSON.stringify(videos));
        } catch (e) {
        }
      }
    });
  }
  function domSlides(element) {
    return [...element.querySelectorAll(".swiper-slide, .recommended-blogs-videos__item")].filter((slide, i, all) => !all.some((other) => other !== slide && other.contains(slide))).map((slide) => {
      const titleLink = slide.querySelector("a.detail-title[href]") || slide.querySelector("a[href]");
      const title = clean((slide.querySelector(".detail-title") || titleLink || {}).textContent);
      const [category = "", subcategory = ""] = clean((slide.querySelector(".detail-category") || {}).textContent).split("|").map((s) => s.trim());
      const img = slide.querySelector("img");
      return {
        title,
        link: titleLink ? clean(titleLink.getAttribute("href")) : "",
        category,
        subcategory,
        image: img ? img.getAttribute("src") : ""
      };
    }).filter((v) => v.title && v.link);
  }
  function feedSlides(element) {
    const holder = element.matches(`[${FEED_ATTR}]`) ? element : element.querySelector(`[${FEED_ATTR}]`) || element.closest(`[${FEED_ATTR}]`);
    if (!holder) return [];
    try {
      const list = JSON.parse(holder.getAttribute(FEED_ATTR));
      return Array.isArray(list) ? list.filter((v) => v.title && v.link) : [];
    } catch (e) {
      return [];
    }
  }
  function parse(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    let slides = domSlides(element);
    if (!slides.length) slides = feedSlides(element);
    const seen = /* @__PURE__ */ new Set();
    slides = slides.filter((v) => !seen.has(v.link) && seen.add(v.link));
    const cells = slides.map((video) => {
      let imageCell = "";
      if (video.image) {
        const img = document2.createElement("img");
        img.src = absolute(video.image);
        img.alt = video.title;
        imageCell = img;
      }
      const body = [];
      const label = [video.category, video.subcategory].filter(Boolean).join(" | ");
      if (label) {
        const p = document2.createElement("p");
        p.textContent = label;
        body.push(p);
      }
      const h3 = document2.createElement("h3");
      const a = document2.createElement("a");
      a.href = absolute(video.link);
      a.textContent = video.title;
      h3.append(a);
      body.push(h3);
      return [imageCell, body];
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Video Carousel", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-video-library.js
  var SOURCE_ORIGIN2 = "https://www.icici.bank.in";
  var FEED_ATTR2 = "data-excat-video-feed";
  var FEED_ERROR_ATTR = "data-excat-video-feed-error";
  var WIDGET2 = ".blog-video-filter";
  function clean2(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function absolute2(value) {
    if (!value) return "";
    try {
      return new URL(value, SOURCE_ORIGIN2).href;
    } catch (e) {
      return value;
    }
  }
  function preprocess2(document2) {
    return __async(this, null, function* () {
      const widgets = [...document2.querySelectorAll(`${WIDGET2}[data-endpoint]`)];
      for (const widget of widgets) {
        if (widget.hasAttribute(FEED_ATTR2)) continue;
        try {
          const endpoint = new URL(widget.getAttribute("data-endpoint"), document2.location.href).href;
          const response = yield fetch(endpoint, { credentials: "same-origin" });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const json = yield response.json();
          const rootKey = widget.getAttribute("data-root-key") || "Videodata";
          const entries = Array.isArray(json) ? json : json[rootKey] || [];
          const seen = /* @__PURE__ */ new Set();
          const videos = [];
          entries.forEach((v) => {
            const link = clean2(v.detailpagelink);
            const title = clean2(v.videotitle);
            if (!link || !title || seen.has(link)) return;
            seen.add(link);
            videos.push({
              title,
              link,
              category: clean2(v.category),
              subcategory: clean2(v.subcategory),
              image: clean2(v.thumbnailimage)
            });
          });
          if (!videos.length) throw new Error("empty feed");
          widget.setAttribute(FEED_ATTR2, JSON.stringify(videos));
        } catch (e) {
          widget.setAttribute(FEED_ERROR_ATTR, String(e && e.message ? e.message : e));
        }
      }
    });
  }
  function feedVideos(element) {
    const raw = element.getAttribute(FEED_ATTR2);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }
  function domVideos(element) {
    const seen = /* @__PURE__ */ new Set();
    const videos = [];
    element.querySelectorAll(".recommended-videos .video-card, .recommended-blogs-videos__items .video-card").forEach((card) => {
      const titleLink = card.querySelector("a.detail-title[href]") || card.querySelector("a[href]");
      const title = clean2((card.querySelector(".detail-title") || titleLink || {}).textContent);
      const link = titleLink ? clean2(titleLink.getAttribute("href")) : "";
      if (!title || !link || seen.has(link)) return;
      seen.add(link);
      const [category = "", subcategory = ""] = clean2((card.querySelector(".detail-category") || {}).textContent).split("|").map((s) => s.trim());
      const img = card.querySelector("img");
      videos.push({ title, link, category, subcategory, image: img ? img.getAttribute("src") : "" });
    });
    return videos;
  }
  function row(document2, video) {
    let imageCell = "";
    if (video.image) {
      const img = document2.createElement("img");
      img.src = absolute2(video.image);
      img.alt = video.title;
      imageCell = img;
    }
    const body = [];
    const label = [video.category, video.subcategory].filter(Boolean).join(" | ");
    if (label) {
      const p = document2.createElement("p");
      p.textContent = label;
      body.push(p);
    }
    const h3 = document2.createElement("h3");
    const a = document2.createElement("a");
    a.href = absolute2(video.link);
    a.textContent = video.title;
    h3.append(a);
    body.push(h3);
    return [imageCell, body];
  }
  function parse2(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const cells = [];
    const search = element.querySelector(".search input[placeholder]");
    const placeholder = search ? clean2(search.getAttribute("placeholder")) : "";
    if (placeholder) cells.push(["Search", placeholder]);
    const noResult = clean2((element.querySelector(".no-resultFound") || {}).textContent);
    if (noResult) cells.push(["No results", noResult]);
    let videos = feedVideos(element);
    if (!videos.length) {
      videos = domVideos(element);
      console.warn(`cards-video-library: video feed not available (${element.getAttribute(FEED_ERROR_ATTR) || "no capture"}); using the ${videos.length} card(s) in the DOM`);
    }
    videos.forEach((video) => cells.push(row(document2, video)));
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Video Library", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/icici-cleanup.js
  var CHROME_SELECTORS = [
    "header",
    "footer",
    ".cmp-experiencefragment--header",
    ".cmp-experiencefragment--footer",
    ".skip-to-main-content-widget",
    ".anchoring-navigation"
    // sticky in-page anchor nav
  ];
  var HERO_SELECTOR = ".hero-banner, .nri-banner, .hero-widget";
  var TRACKING_SELECTORS = [
    "iframe",
    'img[src*="bat.bing.com"]',
    'img[src*="facebook.com/tr"]',
    'img[width="1"][height="1"]',
    'a[href*="google.com/recaptcha"]'
  ];
  var POPUP_SELECTORS = [
    ".cmp-experiencefragment--cookie-policy",
    ".cookie-policy",
    ".cookie-consent-policy-container",
    ".cookie-modal",
    ".request-callback-modal",
    // hero "Request callback" lead form (~800 KB)
    ".popup-dialog-modal",
    ".disclaimer-modal-dialog",
    ".login__modal",
    ".success-modal",
    ".exit-intent-popup",
    // exit-intent modal
    "#positive-affirmation-nudge",
    // fixed "Your dream home awaits you!" nudge popup
    ".exit-intent-v2",
    ".compare-panel",
    // card compare drawer ("add more / COMPARE / Close panel")
    ".interstitial-banner-popup",
    ".nominee-update-form",
    // card nominee lead form modal
    ".product-journey",
    "dialog",
    ".nudge-box"
    // floating "Need a corporate account? / Open Current Account" nudge with an "X" close link
  ];
  var UI_SELECTORS = [
    ".hero-widget__read-less",
    ".hero-widget__read-more",
    ".hero-widget__description.hidemessage",
    "button.close-icon",
    "button.modal-close",
    ".swipe-button-prev",
    // slider prev/next controls ("goto previous card")
    ".swipe-button-next",
    ".swiper-button-prev",
    ".swiper-button-next",
    ".swiper-pagination",
    ".swipe-button-pause",
    // carousel "Pause"
    ".marquee-controls",
    'ul.marquee__items[aria-hidden="true"]',
    // cloned marquee copy for the infinite scroll
    ".card-overlay__wrap",
    // card "more" overlay: duplicate heading + feature list
    ".icon__wrap",
    // "Save / Compare / Redirect Link" icon buttons ("Best for" .tag-lable is outside)
    ".icon__list",
    // loose save / compare icon buttons
    ".tc-container",
    // card save toggle
    "button.more-overlay",
    // opens the card overlay removed above
    ".social-media-share",
    // "Share"
    ".hero-cards--search",
    // "Search for ..."
    // Landing pages: mobile-only segment switcher ("Something else? For NRI / For Business", inside
    // .hide-desk-tab); the same links are in the header navigation
    ".something-else",
    // Article filter widget: API-driven chips, load more and empty-state UI
    ".blog-video-article-filter .article-filter-tabs",
    ".load-more-wrapper",
    ".no-results-found",
    ".recommended-dynamic-template"
  ];
  var DESKTOP_COPY = ".mobile-hide, .mobile-tab-hide, .hide-mobile-tab-xs";
  var TECH_SELECTORS = ["script", "style", "noscript", "link", "meta"];
  var SPACER_SELECTORS = [
    ".container.responsivegrid.aem-GridColumn",
    ".customHTML",
    ".text-rte"
  ];
  var TRACKING_ATTR = /^(data-cta-|data-cmp-|data-sly-|on[a-z]+$)/;
  function hasContent(el) {
    return clean3(el.textContent) !== "" || !!el.querySelector("img, picture, video, iframe, table");
  }
  function isEmpty(el) {
    if (el.textContent.replace(/ /g, " ").trim() !== "") return false;
    return !el.querySelector("img, picture, video, iframe, input, select, textarea");
  }
  function clean3(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function dedupeOptionLabel(text) {
    const half = text.length / 2;
    if (text.length > 1 && text.length % 2 === 0 && text.slice(0, half) === text.slice(half)) {
      return text.slice(0, half).trim();
    }
    const m = text.match(/^(\d+)\s*([A-Za-z]+)\s*(\d+)([A-Za-z])$/);
    if (m && m[1] === m[3] && m[2][0].toUpperCase() === m[4].toUpperCase()) return `${m[1]} ${m[2]}`;
    return text;
  }
  function normalizeUnmappedCalculators(root, document2) {
    const outsideBlocks = (el) => !el.closest("table");
    [...root.querySelectorAll(".range__slider")].filter(outsideBlocks).forEach((slider) => {
      const titleEl = slider.querySelector(".range__slider_range-title");
      const input = slider.querySelector('input[type="range"], input[aria-label]');
      const label = clean3(titleEl && titleEl.textContent) || clean3(input && input.getAttribute("aria-label"));
      if (!label) {
        slider.remove();
        return;
      }
      const p = document2.createElement("p");
      p.textContent = label;
      slider.replaceWith(p);
    });
    [...root.querySelectorAll("ul, ol")].filter(outsideBlocks).forEach((list) => {
      const items = [...list.children].filter((li) => li.tagName === "LI");
      if (!items.length || list.querySelector("ul, ol, h1, h2, h3, h4, h5, h6, img")) return;
      if (!items.some((li) => li.querySelector(':scope > input[type="radio"]'))) return;
      const labels = items.map((li) => {
        li.querySelectorAll(".show-only-mobile").forEach((el) => el.remove());
        const label = li.querySelector("label");
        return dedupeOptionLabel(clean3((label || li.querySelector("button") || li).textContent));
      }).filter(Boolean);
      if (!labels.length) {
        list.remove();
        return;
      }
      const p = document2.createElement("p");
      p.textContent = labels.join(" | ");
      list.replaceWith(p);
    });
  }
  function normalizeHeadings(root, document2) {
    root.querySelectorAll(".cmp__heading").forEach((wrap) => {
      if (wrap.closest("table") || wrap.querySelector("h1, h2, h3, h4, h5, h6")) return;
      const paras = [...wrap.querySelectorAll("p")];
      if (paras.length !== 1) return;
      const text = clean3(paras[0].textContent);
      if (!text || text.length > 120 || text !== clean3(wrap.textContent)) return;
      const h2 = document2.createElement("h2");
      h2.textContent = text;
      paras[0].replaceWith(h2);
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (h.closest("table")) return;
      const only = h.children.length === 1 ? h.children[0] : null;
      if (only && only.matches("b, strong") && clean3(only.textContent) === clean3(h.textContent)) {
        only.replaceWith(...only.childNodes);
      }
    });
  }
  var SMALL_TITLE = ".h4, .h5, .h6";
  function demoteSmallRteTitles(root, document2) {
    root.querySelectorAll(".text-rte h2").forEach((h) => {
      if (!clean3(h.textContent) || !h.querySelector(SMALL_TITLE) || h.querySelector(".h1, .h2, .h3")) return;
      const rest = h.cloneNode(true);
      rest.querySelectorAll(SMALL_TITLE).forEach((span) => span.remove());
      if (clean3(rest.textContent)) return;
      const h3 = document2.createElement("h3");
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
  function keepOnlyRoot(element) {
    if (!element.querySelector(".root")) return;
    [...element.children].forEach((child) => {
      if (!child.matches(".root") && !child.querySelector(".root")) child.remove();
    });
  }
  function removeStandaloneBreadcrumbs(root) {
    root.querySelectorAll(".breadcrumb").forEach((el) => {
      if (!el.closest(HERO_SELECTOR)) el.remove();
    });
  }
  function removeVideoTabs(root) {
    root.querySelectorAll(".tab__content-wrapper.is-hidden.video__blog").forEach((panel) => {
      const widget = panel.closest(".blogs-and-videos") || panel.parentElement;
      if (widget && panel.id) {
        widget.querySelectorAll('[role="tab"], .tabs__list button').forEach((btn) => {
          if (btn.getAttribute("aria-controls") === panel.id) btn.remove();
        });
      }
      const labelledBy = panel.getAttribute("aria-labelledby");
      if (widget && labelledBy) {
        widget.querySelectorAll('[role="tab"], .tabs__list button').forEach((btn) => {
          if (btn.id === labelledBy) btn.remove();
        });
      }
      panel.remove();
    });
  }
  function removeSingleTabStrips(root) {
    root.querySelectorAll(".tabs__list").forEach((list) => {
      if (list.closest(".blogs-and-videos")) return;
      if (list.querySelectorAll('button, [role="tab"]').length === 1) list.remove();
    });
  }
  function removeMobileDuplicates(root) {
    root.querySelectorAll(".show-only-mobile").forEach((el) => {
      const parent = el.parentElement;
      if (!parent) return;
      const classes = [...el.classList].filter((c) => c !== "show-only-mobile");
      const text = clean3(el.textContent);
      const desktop = [...parent.querySelectorAll(DESKTOP_COPY)].some((d) => !el.contains(d) && (classes.some((c) => d.classList.contains(c)) || text && clean3(d.textContent) === text));
      const forId = el.matches("label") && el.getAttribute("for");
      const desktopLabel = forId && [...parent.querySelectorAll("label")].some((l) => l !== el && l.getAttribute("for") === forId && !l.classList.contains("show-only-mobile"));
      if (desktop || desktopLabel) el.remove();
    });
  }
  function removeSrOnly(root) {
    root.querySelectorAll(".sr-only").forEach((el) => {
      const link = el.closest("a");
      if (link) {
        const rest = clean3(link.textContent.replace(el.textContent, ""));
        const altImg = [...link.querySelectorAll("img")].some((img) => clean3(img.getAttribute("alt")));
        if (!rest && !altImg && clean3(el.textContent)) {
          el.replaceWith(...el.childNodes);
          return;
        }
      }
      el.remove();
    });
  }
  function removeEmptyLeftovers(root) {
    root.querySelectorAll(".card__heading-valid").forEach((el) => {
      if (/^valid\s+till\s*:?\s*$/i.test(clean3(el.textContent))) el.remove();
    });
    root.querySelectorAll('a[href="#"]').forEach((a) => {
      if (!clean3(a.textContent) && !a.querySelector("img, picture, svg")) a.remove();
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (!clean3(h.textContent) && !h.querySelector("img, picture")) h.remove();
    });
  }
  var LOCATOR_ORIGIN = "https://maps.icicibank.com";
  function normalizeLocatorLinks(root, document2) {
    const locators = [...root.querySelectorAll(".text-rte")].filter((el) => el.querySelector(`a[href^="${LOCATOR_ORIGIN}/"]`)).filter((el, i, all) => !all.some((other) => other !== el && other.contains(el)));
    locators.forEach((locator) => {
      locator.querySelectorAll("a[href]").forEach((a) => {
        const href = a.getAttribute("href");
        if (/^\/mobile(?:[?#]|$)/.test(href)) a.setAttribute("href", `${LOCATOR_ORIGIN}${href}`);
      });
    });
    locators.flatMap((locator) => [...locator.querySelectorAll("p")]).forEach((p) => {
      const links = p.querySelectorAll("a[href]");
      if (links.length !== 1 || p.closest("table")) return;
      const a = links[0];
      let url;
      try {
        url = new URL(a.getAttribute("href"));
      } catch (e) {
        return;
      }
      if (url.origin !== LOCATOR_ORIGIN || !clean3(a.textContent) || clean3(p.textContent) !== clean3(a.textContent)) return;
      url.searchParams.delete("ITM");
      a.setAttribute("href", url.href.replace(/\?$/, ""));
      if (a.closest("strong, b")) return;
      const strong = document2.createElement("strong");
      a.replaceWith(strong);
      strong.append(a);
    });
  }
  function flattenLeftoverTabs(root, document2) {
    const isTabTable = (t) => [...t.rows].some((r) => r.cells[0] && /^tab$/i.test(clean3(r.cells[0].textContent)));
    root.querySelectorAll(".tabs__list").forEach((list) => {
      if (list.closest("table")) return;
      const buttons = [...list.querySelectorAll('button, [role="tab"]')];
      if (buttons.length < 2) return;
      const widget = list.closest(".tabs-small, .tabs__wrapper, .tabs__wrapper__small, .tabs") || list.parentElement;
      const content = widget.querySelector(".tab__content");
      const panels = content ? [...content.children].filter((p) => p.tagName === "DIV") : [];
      if ([...widget.querySelectorAll("table")].some(isTabTable) || !panels.length) {
        list.remove();
        return;
      }
      const byId = (id) => id ? panels.find((p) => p.id === id) : null;
      const used = /* @__PURE__ */ new Set();
      buttons.forEach((btn, i) => {
        const label = clean3(btn.textContent);
        const id = btn.getAttribute("aria-controls");
        const panel = byId(id) || (btn.id && btn.id.endsWith("-tab") ? byId(btn.id.replace(/-tab$/, "-tabpanel")) : null) || panels[i];
        if (!panel || used.has(panel)) return;
        used.add(panel);
        if (!label || !hasContent(panel)) return;
        const h3 = document2.createElement("h3");
        h3.textContent = label;
        panel.before(h3);
      });
      panels.filter((p) => !hasContent(p)).forEach((p) => p.remove());
      list.remove();
    });
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      keepOnlyRoot(element);
      removeAll(element, TRACKING_SELECTORS);
      removeAll(element, CHROME_SELECTORS);
      removeStandaloneBreadcrumbs(element);
      removeAll(element, POPUP_SELECTORS);
      removeAll(element, UI_SELECTORS);
      removeAll(element, TECH_SELECTORS);
      removeVideoTabs(element);
      removeSingleTabStrips(element);
      removeMobileDuplicates(element);
      removeSrOnly(element);
      removeEmptyLeftovers(element);
      normalizeLocatorLinks(element, element.ownerDocument || document);
      demoteSmallRteTitles(element, element.ownerDocument || document);
      SPACER_SELECTORS.forEach((sel) => {
        [...element.querySelectorAll(sel)].reverse().forEach((el) => {
          if (isEmpty(el)) el.remove();
        });
      });
    }
    if (hookName === "afterTransform") {
      const doc = element.ownerDocument || document;
      flattenLeftoverTabs(element, doc);
      element.querySelectorAll(".breadcrumb").forEach((el) => {
        if (!el.closest("table")) el.remove();
      });
      normalizeUnmappedCalculators(element, doc);
      normalizeHeadings(element, doc);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach(({ name }) => {
          if (TRACKING_ATTR.test(name)) el.removeAttribute(name);
        });
      });
      removeAll(element, ["iframe", "script", "noscript", "style", "link"]);
    }
  }

  // tools/importer/transformers/icici-sections.js
  var SECTION_ATTR = "data-excat-section-id";
  var STYLE_ATTR = "data-excat-section-style";
  var FIRST_ATTR = "data-excat-section-first";
  var LAST_ATTR = "data-excat-section-last";
  var TAB_ATTR = "data-excat-section-tab";
  var PAGE_TAB_ATTR = "data-excat-page-tab";
  var LAYOUT = ".aem-Grid, .cmp-container, .container.responsivegrid";
  var SKIP = "header, footer, script, style, noscript, link, meta, template, hr, .experiencefragment, .anchoring-navigation";
  var HEADINGS = "h1, h2, h3, h4, h5, h6";
  function clean4(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function hasContent2(el) {
    return el.textContent.trim() !== "" || !!el.querySelector("img, picture, video, iframe");
  }
  var PLAIN_TABS = ".things-you-will-need";
  var NO_CARD = `.poster, .redirections, .tab-card-list-widget, .financial-products-grid, .discover-product-deposits, .text-rte, .hero-banner-v5, .getsupport, .get-support-widget, .poster-component-country-variation, .page-heading-section, .blog-video-article-carousel:has([data-videosdetails]), .blog-video-article-filter:has(.video-filter), ${PLAIN_TABS}`;
  function isCentered(el) {
    if (el.matches(".trust-marker")) return true;
    if (!el.matches(".financial-products-grid")) return false;
    const strip = el.querySelector(".financial-products__heading");
    return !!strip && [...strip.querySelectorAll(HEADINGS)].filter((h) => clean4(h.textContent)).length >= 2;
  }
  function isLightGreyBand(el) {
    return el.matches(".conclusion") || !!el.querySelector(":scope > .container .conclusion__wrap, .conclusion > .conclusion__wrap");
  }
  var TAB_LIST = ".tabs__list, .NRI_tabs__list";
  var TAB_CONTENT = ".tab__content, .tab_content";
  function splitColumns(el) {
    const grid = el.matches(".column-control") ? el : el.querySelector(".column-control");
    if (!grid) return [];
    return [...grid.children].filter((col) => [...col.classList].some((c) => /^col-\d+$/.test(c)) && hasContent2(col)).map((col) => {
      const span = [...col.classList].map((c) => c.match(/^col-(\d+)$/)).find(Boolean);
      return { el: col, span: span ? Number(span[1]) : 0 };
    });
  }
  function detectStyle(el) {
    if (el.matches(".hero-banner, .nri-banner") || el.querySelector(".hero-widget, .nri-landing-banner, .hero-widget-wrapper")) return "orange";
    if (el.matches(".column-container, .column-control")) {
      const columns = splitColumns(el);
      const ratio = columns.length === 2 && columns[0].span + columns[1].span === 12 ? `, cols-${columns[0].span}-${columns[1].span}` : "";
      const plain = columns.length > 0 && columns.every(({ el: col }) => {
        const parts = [...col.querySelectorAll(".cmp-container > *, .aem-Grid > *")].filter((c) => !c.matches(LAYOUT) && hasContent2(c));
        return parts.length > 0 && parts.every((c) => c.matches(NO_CARD));
      });
      return `${plain ? "" : "white, "}split${ratio}`;
    }
    if (isCentered(el)) return "center";
    if (isLightGreyBand(el)) return "light-grey";
    if (el.matches(NO_CARD)) return "";
    return "white";
  }
  function buttonFor(panel, index, buttons) {
    let button = null;
    if (panel.id) {
      button = buttons.find((b) => b.getAttribute("aria-controls") === panel.id) || null;
      if (!button && panel.id.endsWith("-tabpanel")) {
        const id = panel.id.replace(/-tabpanel$/, "-tab");
        button = buttons.find((b) => b.id === id) || null;
      }
    }
    return button || buttons[index] || null;
  }
  function unwrapPageTabs(root) {
    const wrappers = [...root.querySelectorAll(".tabs.panelcontainer:not(.discover-product)")].filter((el) => !el.parentElement.closest(".tabs.panelcontainer:not(.discover-product)"));
    wrappers.forEach((wrapper) => {
      const list = wrapper.querySelector(".tabs__list");
      const content = wrapper.querySelector(".tab__content");
      if (!content) return;
      const panels = [...content.children].filter((p) => p.tagName === "DIV");
      const holdsComponents = panels.some((p) => p.querySelector('.aem-GridColumn, .column-container, [class*="cmp-spacing"]'));
      if (!holdsComponents) return;
      const buttons = list ? [...list.querySelectorAll('button, [role="tab"]')] : [];
      const labelled = buttons.length > 1 && panels.filter(hasContent2).length > 1;
      panels.forEach((panel, i) => {
        const button = labelled ? buttonFor(panel, i, buttons) : null;
        const label = button ? clean4(button.textContent) : "";
        if (!label) return;
        [...panel.children].forEach((child) => child.setAttribute(PAGE_TAB_ATTR, label));
      });
      if (list) list.remove();
      const nodes = panels.flatMap((p) => [...p.childNodes]);
      wrapper.replaceWith(...nodes);
    });
  }
  function pageTabOf(el) {
    const marked = el.closest(`[${PAGE_TAB_ATTR}]`);
    return marked ? marked.getAttribute(PAGE_TAB_ATTR) : "";
  }
  function findTabPanels(component) {
    if (detectStyle(component) !== "white" && !component.matches(PLAIN_TABS)) return null;
    const content = component.querySelector(TAB_CONTENT);
    const list = component.querySelector(TAB_LIST);
    if (!content || !list) return null;
    if (list.closest(".product-eligibility, .tab-card-list-widget, [data-excat-block]")) return null;
    const allPanels = [...content.children].filter((p) => p.tagName === "DIV");
    const buttons = [...list.querySelectorAll("button")];
    if (allPanels.length < 2) {
      list.remove();
      return null;
    }
    const panels = allPanels.filter(hasContent2);
    if (panels.length < 2) {
      allPanels.filter((p) => !panels.includes(p)).forEach((p) => p.remove());
      list.remove();
      return null;
    }
    const tabs = panels.map((panel) => {
      const button = buttonFor(panel, allPanels.indexOf(panel), buttons);
      const label = button ? clean4(button.textContent) : "";
      return { panel, label };
    });
    return { list, tabs };
  }
  function findComponents(root) {
    const start = root.querySelector(".root") || root;
    const out = [];
    const walk = (parent) => {
      [...parent.children].forEach((child) => {
        if (child.matches(SKIP) || child.closest("header, footer")) return;
        if (child.matches(LAYOUT)) {
          walk(child);
          return;
        }
        if (hasContent2(child)) out.push(child);
      });
    };
    walk(start);
    return out;
  }
  function isHeadingOnly(el) {
    if (!el.matches(".text-rte") || el.querySelector("img, picture, video, iframe, table")) return false;
    const headings = el.querySelectorAll(HEADINGS);
    return headings.length === 1 && clean4(headings[0].textContent) !== "" && clean4(headings[0].textContent) === clean4(el.textContent);
  }
  function findFromTemplate(root, template) {
    const sections = template && template.sections || [];
    const out = [];
    sections.forEach((section) => {
      const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
      for (const sel of selectors) {
        let el = null;
        try {
          el = root.querySelector(sel);
        } catch (e) {
          el = null;
        }
        if (el) {
          out.push({ id: section.id, el, anchor: el, style: section.style || null });
          break;
        }
      }
    });
    return out;
  }
  function buildSections(root, template) {
    unwrapPageTabs(root);
    const components = findComponents(root);
    if (!components.length) return findFromTemplate(root, template);
    const entries = [];
    let lead = null;
    components.forEach((component, ci) => {
      const next = components[ci + 1];
      if (next && isHeadingOnly(component) && pageTabOf(next) === pageTabOf(component)) {
        if (!lead) lead = component;
        return;
      }
      const tab = pageTabOf(component);
      const style = detectStyle(component);
      let anchor = lead || component;
      if (lead && /\bwhite\b/.test(style)) {
        entries.push({ id: `s${ci}-lead`, el: lead, anchor: lead, style: "", tab });
        anchor = component;
      }
      lead = null;
      const tabWidget = findTabPanels(component);
      entries.push({ id: `s${ci}`, el: component, anchor, style, tab });
      if (!tabWidget) return;
      tabWidget.tabs.forEach(({ panel, label }, ti) => {
        if (label) {
          const h3 = document.createElement("h3");
          h3.textContent = label;
          panel.prepend(h3);
        }
        const panelStyle = [style, "tabs"].filter(Boolean).join(", ");
        entries.push({ id: `s${ci}-tab${ti}`, el: panel, anchor: panel, style: panelStyle, tab });
      });
      tabWidget.list.remove();
    });
    return entries;
  }
  function transform2(hookName, element, payload) {
    const { template } = payload || {};
    if (hookName === "beforeTransform") {
      const sections = buildSections(element, template);
      if (!sections.length) return;
      sections[sections.length - 1].el.setAttribute(LAST_ATTR, "true");
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const { id, anchor, style, tab } = sections[i];
        if (i === 0 && !style && !tab) continue;
        const hr = document.createElement("hr");
        if (style || tab) hr.setAttribute(SECTION_ATTR, id);
        if (style) hr.setAttribute(STYLE_ATTR, style);
        if (tab) hr.setAttribute(TAB_ATTR, tab);
        if (i === 0) hr.setAttribute(FIRST_ATTR, "true");
        anchor.before(hr);
      }
    }
    if (hookName === "afterTransform") {
      element.querySelectorAll(`[${PAGE_TAB_ATTR}]`).forEach((el) => el.removeAttribute(PAGE_TAB_ATTR));
      const last = element.querySelector(`[${LAST_ATTR}]`);
      const breaks = [...element.querySelectorAll("hr")];
      for (let i = breaks.length - 1; i >= 0; i -= 1) {
        const hr = breaks[i];
        const style = hr.getAttribute(STYLE_ATTR);
        const tab = hr.getAttribute(TAB_ATTR);
        if (style || tab) {
          const cells = {};
          if (style) cells.style = style;
          if (tab) cells["Page Tab"] = tab;
          const meta = WebImporter.Blocks.createBlock(document, {
            name: "Section Metadata",
            cells
          });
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

  // tools/importer/import-personal-banking-2.js
  var PAGE_TEMPLATE = {
    "name": "personal-banking-2",
    "urls": [
      "https://www.icici.bank.in/personal-banking/iplay"
    ],
    "representativeUrl": "https://www.icici.bank.in/personal-banking/iplay",
    "description": "iPlay video hub: breadcrumb, eyebrow, H1 and subline on the grey page background, a featured-video autoplay carousel and a filterable, searchable video library grid (all on the page background).",
    "blocks": [
      {
        "name": "cards-video-carousel",
        "instances": [
          ".blog-video-article-carousel .video-carousel"
        ]
      },
      {
        "name": "cards-video-library",
        "instances": [
          ".blog-video-article-filter .blog-video-filter"
        ]
      }
    ],
    "urlPattern": "/personal-banking/*",
    "sections": [
      {
        "id": "rc3-1",
        "name": "Page title",
        "selector": [
          "div.breadcrumb",
          "div.page-heading-section"
        ],
        "style": null,
        "blocks": [],
        "defaultContent": [
          ".breadcrumb .breadcrumb__list",
          ".page-heading-section .page-title-wrap"
        ]
      },
      {
        "id": "rc3-2",
        "name": "Featured videos carousel",
        "selector": [
          "div.blog-video-article-carousel"
        ],
        "style": null,
        "blocks": [
          "cards-video-carousel"
        ],
        "defaultContent": []
      },
      {
        "id": "rc3-3",
        "name": "Video library (filter + grid)",
        "selector": [
          "div.blog-video-article-filter"
        ],
        "style": null,
        "blocks": [
          "cards-video-library"
        ],
        "defaultContent": []
      }
    ]
  };
  var parsers = {
    "cards-video-carousel": parse,
    "cards-video-library": parse2
  };
  var parserPreprocessors = [preprocess, preprocess2];
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document2, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document2.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document: document2, params } = payload;
    executeTransformers("beforeTransform", document2.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document2, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document2.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_personal_banking_2_default = {
    preprocess: (payload) => __async(null, null, function* () {
      for (const capture of parserPreprocessors) {
        try {
          yield capture(payload.document);
        } catch (e) {
          console.error("Parser preprocess failed:", e);
        }
      }
      if (CATALOG) markPageTargets(payload);
    }),
    transform: (payload) => {
      const { document: document2, url, params } = payload;
      const main = document2.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document2.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document: document2, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document2.createElement("hr"));
      WebImporter.rules.createMetadata(main, document2);
      WebImporter.rules.transformBackgroundImages(main, document2);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document2);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document2.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_personal_banking_2_exports);
})();
