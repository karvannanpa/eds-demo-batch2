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
  var __pow = Math.pow;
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

  // tools/importer/import-personal-banking.js
  var import_personal_banking_exports = {};
  __export(import_personal_banking_exports, {
    default: () => import_personal_banking_default
  });

  // tools/importer/parsers/hero-split.js
  function absoluteUrl(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }
  function resolveRoot(element) {
    if (!element.isConnected && !element.parentNode) return null;
    if (element.closest("table")) return null;
    if (element.matches("button, a")) return null;
    if (element.querySelector(".banner, h1, h2")) {
      const inner = element.querySelector(".hero-widget");
      if (inner && inner.querySelector(".banner, h1, h2")) return inner;
      return element;
    }
    return null;
  }
  function parse(element, { document: document2 }) {
    const root = resolveRoot(element);
    if (!root) return;
    if (root.querySelector("table")) return;
    const imageCell = [];
    const srcImg = [".banner__img-wrap img", ".hero-vector img", "picture img", "img"].map((sel) => [...root.querySelectorAll(sel)].find((img) => !img.closest("button, .save-item"))).find(Boolean);
    if (srcImg && srcImg.getAttribute("src")) {
      const img = document2.createElement("img");
      img.src = absoluteUrl(document2, srcImg.getAttribute("src"));
      img.alt = clean(srcImg.getAttribute("alt"));
      imageCell.push(img);
    }
    const content = [];
    const pathOf = (href) => {
      try {
        return new URL(href, document2.baseURI).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      } catch (e) {
        return href;
      }
    };
    const self = pathOf(document2.baseURI);
    const crumbs = [...root.querySelectorAll(".breadcrumb__list a[href], .breadcrumb a[href]")].filter((a, i, arr) => arr.indexOf(a) === i && clean(a.textContent));
    const ancestors = crumbs.filter((a) => pathOf(a.getAttribute("href")) !== self);
    const crumb = ancestors.length ? ancestors[ancestors.length - 1] : null;
    if (crumb && clean(crumb.textContent)) {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl(document2, crumb.getAttribute("href"));
      a.textContent = clean(crumb.textContent);
      p.append(a);
      content.push(p);
    }
    const heading2 = root.querySelector("h1") || root.querySelector("h2");
    if (heading2) {
      const h1 = document2.createElement("h1");
      heading2.childNodes.forEach((n) => {
        if (n.nodeName === "BR") h1.append(document2.createElement("br"));
        else h1.append(document2.createTextNode(n.textContent.replace(/\s+/g, " ")));
      });
      h1.innerHTML = h1.innerHTML.trim();
      content.push(h1);
    }
    const descParas = root.querySelector(".description-text") ? root.querySelectorAll(".description-text p, .description-text") : root.querySelectorAll(".description p, .description");
    const seen = /* @__PURE__ */ new Set();
    [...descParas].forEach((d) => {
      if (d.matches(".description-text, .description") && d.querySelector("p")) return;
      const text = clean(d.textContent);
      if (!text || seen.has(text)) return;
      seen.add(text);
      const p = document2.createElement("p");
      p.textContent = text;
      content.push(p);
    });
    const features = [...root.querySelectorAll(".summary-section .pipe-icon")].map((s) => clean(s.textContent)).filter(Boolean);
    if (features.length) {
      const p = document2.createElement("p");
      p.textContent = features.join(" | ");
      content.push(p);
    }
    const ctaLinks = [...root.querySelectorAll(".hero-banner-cta-buttons a[href], .hero-widget__button a[href]")].filter((a, i, arr) => arr.indexOf(a) === i && clean(a.textContent));
    ctaLinks.forEach((link, i) => {
      const isSecondary = link.classList.contains("button-btn-secondary") || !link.classList.contains("button-btn-primary") && i > 0;
      const p = document2.createElement("p");
      const wrap = document2.createElement(isSecondary ? "em" : "strong");
      const a = document2.createElement("a");
      a.href = absoluteUrl(document2, link.getAttribute("href"));
      a.textContent = clean(link.textContent);
      wrap.append(a);
      p.append(wrap);
      content.push(p);
    });
    if (!imageCell.length && !content.length) return;
    const cells = [];
    cells.push([imageCell.length ? imageCell : ""]);
    cells.push([content.length ? content : ""]);
    const block = WebImporter.Blocks.createBlock(document2, { name: "Hero Split", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-checklist.js
  function absoluteUrl2(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean2(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var HEADINGS = "h1, h2, h3, h4, h5, h6";
  function copyInline(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1 || n.matches("script, style, button, .sr-only, img")) return;
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteUrl2(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline(document2, n, el);
        if (clean2(el.textContent)) target.append(el);
      } else {
        copyInline(document2, n, target);
      }
    });
    return target;
  }
  function trim(el) {
    el.innerHTML = el.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return el;
  }
  function inlinePara(document2, source) {
    return trim(copyInline(document2, source, document2.createElement("p")));
  }
  function titledItem(document2, item) {
    const content = [];
    const heading2 = item.querySelector(".whygetitfromus__heading");
    const title = clean2(heading2 && heading2.textContent);
    if (title) {
      const h3 = document2.createElement("h3");
      h3.textContent = title;
      content.push(h3);
    }
    const body = item.querySelector(".whygetitfromus__body");
    if (body) {
      const paras = [...body.querySelectorAll("p")].filter((p) => clean2(p.textContent));
      (paras.length ? paras : [body]).forEach((p) => {
        const np = inlinePara(document2, p);
        if (clean2(np.textContent)) content.push(np);
      });
    }
    item.querySelectorAll(".whygetitfromus__item-link a[href]").forEach((link) => {
      const text = clean2(link.textContent);
      if (!text) return;
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl2(document2, link.getAttribute("href"));
      a.textContent = text;
      p.append(a);
      content.push(p);
    });
    return content.length ? [content] : null;
  }
  function listItem(document2, item) {
    if (item.matches(".whygetitfromus__item")) return titledItem(document2, item);
    const textEl = item.querySelector(".product-redirection-checkbox-text, p") || item;
    if (!clean2(textEl.textContent)) return null;
    const content = [];
    const icon = item.querySelector("img");
    if (icon && icon.getAttribute("src")) {
      const img = document2.createElement("img");
      img.src = absoluteUrl2(document2, icon.getAttribute("src"));
      img.alt = clean2(icon.getAttribute("alt"));
      content.push(img);
    }
    const p = inlinePara(document2, textEl);
    const wrap = !p.querySelector("a") && (item.querySelector("a[href]") || item.closest("a[href]"));
    if (wrap && clean2(wrap.textContent) === clean2(textEl.textContent)) {
      const a = document2.createElement("a");
      a.href = absoluteUrl2(document2, wrap.getAttribute("href"));
      a.textContent = clean2(textEl.textContent);
      p.replaceChildren(a);
    }
    content.push(p);
    return [content];
  }
  function listRows(document2, element) {
    let items = [...element.querySelectorAll(":scope > ul > li, :scope > ol > li")];
    if (!items.length) items = [...element.querySelectorAll("li")];
    if (!items.length) items = [...element.querySelectorAll(".product-redirection-checkbox")];
    return items.map((item) => listItem(document2, item)).filter(Boolean);
  }
  function richCopy(document2, root) {
    const out = [];
    [...root.children].forEach((child) => {
      if (!clean2(child.textContent) && !child.querySelector("img")) return;
      if (child.matches(HEADINGS)) {
        const h = document2.createElement("h3");
        h.textContent = clean2(child.textContent);
        out.push(h);
      } else if (child.matches("ul, ol")) {
        const list = document2.createElement(child.tagName.toLowerCase());
        [...child.children].filter((li) => li.tagName === "LI").forEach((li) => {
          const item = trim(copyInline(document2, li, document2.createElement("li")));
          if (clean2(item.textContent)) list.append(item);
        });
        if (list.children.length) out.push(list);
      } else if (child.matches("p")) {
        out.push(inlinePara(document2, child));
      } else {
        out.push(...richCopy(document2, child));
      }
    });
    return out;
  }
  function panelParts(document2, panel) {
    const list = [...panel.querySelectorAll(".product-eligibility__description-list")].find((l) => l.querySelector("li"));
    if (list) return { rows: listRows(document2, list), notes: [], content: [] };
    const text = panel.querySelector(".product-eligibility__description-text") || panel;
    if (text.querySelector(HEADINGS)) return { rows: [], notes: [], content: richCopy(document2, text) };
    const children = [...text.children].filter((c) => clean2(c.textContent));
    const lastList = children.map((c) => c.matches("ul, ol")).lastIndexOf(true);
    const rows = [];
    const notes = [];
    children.forEach((child, i) => {
      if (child.matches("ul, ol")) {
        [...child.children].filter((li) => li.tagName === "LI").forEach((li) => {
          const p2 = inlinePara(document2, li);
          if (clean2(p2.textContent)) rows.push([[p2]]);
        });
        return;
      }
      const t = clean2(child.textContent);
      if (i > lastList || /^\*/.test(t) || t.length > 80) {
        notes.push(...child.matches("p") ? [inlinePara(document2, child)] : richCopy(document2, child));
        return;
      }
      const p = document2.createElement("p");
      const strong = document2.createElement("strong");
      strong.textContent = t;
      p.append(strong);
      rows.push([[p]]);
    });
    return { rows, notes, content: [] };
  }
  function tabsOf(widget) {
    const list = widget.querySelector(".tabs__list");
    const content = widget.querySelector(".tab__content");
    if (!list || !content) return null;
    const buttons = [...list.querySelectorAll('button, [role="tab"]')];
    const panels = [...content.children].filter((p) => p.tagName === "DIV");
    const used = /* @__PURE__ */ new Set();
    return buttons.map((button, i) => {
      const id = button.getAttribute("aria-controls");
      let panel = id && panels.find((p) => p.id === id) || null;
      if (!panel && button.id && button.id.endsWith("-tab")) {
        const panelId = button.id.replace(/-tab$/, "-tabpanel");
        panel = panels.find((p) => p.id === panelId) || null;
      }
      if (!panel) panel = panels[i] || null;
      if (!panel || used.has(panel)) return null;
      used.add(panel);
      return { label: clean2(button.textContent), panel };
    }).filter(Boolean);
  }
  function parseTabs(document2, element) {
    const tabs = tabsOf(element);
    if (!tabs) return false;
    const parts = tabs.filter(({ label }) => label).map(({ label, panel }) => __spreadValues({ label }, panelParts(document2, panel)));
    const checklists = parts.filter((p) => p.rows.length);
    const cells = [];
    checklists.forEach(({ label, rows }) => {
      if (checklists.length > 1) cells.push(["Tab", label]);
      cells.push(...rows);
    });
    const before = parts.flatMap((p) => p.content);
    const after = parts.flatMap((p) => p.notes);
    const nodes = [...before];
    if (cells.length) nodes.push(WebImporter.Blocks.createBlock(document2, { name: "Cards Checklist", cells }));
    nodes.push(...after);
    if (!nodes.length) return true;
    element.replaceWith(...nodes);
    return true;
  }
  function parse2(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    if (element.matches(".tabs-small") || element.querySelector(".tabs__list") && element.querySelector(".tab__content")) {
      if (parseTabs(document2, element)) return;
    }
    const cells = listRows(document2, element);
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Checklist", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/calculator-edu-loan.js
  var COLS = 5;
  function absoluteUrl3(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean3(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function pad(cells) {
    const row = [...cells];
    while (row.length < COLS) row.push("");
    return row;
  }
  function para(document2, text) {
    const p = document2.createElement("p");
    p.textContent = text;
    return p;
  }
  function copyInline2(document2, source) {
    const p = document2.createElement("p");
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        p.append(document2.createTextNode(n.textContent.replace(/ /g, " ")));
      } else if (n.nodeType === 1 && n.matches("a[href]")) {
        const a = document2.createElement("a");
        a.href = absoluteUrl3(document2, n.getAttribute("href"));
        if (n.getAttribute("title")) a.title = n.getAttribute("title");
        a.textContent = clean3(n.textContent);
        p.append(a);
      } else if (n.nodeType === 1) {
        p.append(document2.createTextNode(n.textContent.replace(/ /g, " ")));
      }
    });
    p.innerHTML = p.innerHTML.replace(/\s+/g, " ").trim();
    return p;
  }
  function parse3(element, { document: document2 }) {
    if (element.closest("table")) return;
    const heading2 = element.querySelector(".cmp__heading h1, .cmp__heading h2, .cmp__heading h3, h2, h3");
    if (heading2 && clean3(heading2.textContent)) {
      const h = document2.createElement(heading2.tagName.toLowerCase());
      h.textContent = clean3(heading2.textContent);
      element.before(h);
    }
    const cells = [];
    cells.push(pad(["education-loan"]));
    const groups = [...element.querySelectorAll(".accordion-container")];
    const addRanges = (scope) => {
      scope.querySelectorAll('input[type="range"]').forEach((range) => {
        const slider = range.closest(".range__slider");
        const title = slider && slider.querySelector(".range__slider_range-title");
        const label = clean3(range.getAttribute("aria-label")) || clean3(title && title.textContent);
        if (!label) return;
        const value = range.getAttribute("value") || "";
        const min = range.getAttribute("min") || "";
        const max = range.getAttribute("max") || "";
        const step = range.getAttribute("step") || "";
        if (!value && !min && !max) return;
        cells.push([label, value, min, max, step]);
      });
    };
    groups.forEach((group) => {
      const title = clean3((group.querySelector(".loan-text") || {}).textContent);
      if (/loan details|tax benefit/i.test(title)) cells.push(pad([title]));
      addRanges(group);
    });
    if (!groups.length) addRanges(element);
    const resultLabels = [];
    const primary = element.querySelector(".banner-title");
    if (primary && clean3(primary.textContent)) resultLabels.push(clean3(primary.textContent));
    element.querySelectorAll(".text__input_interest-text").forEach((s) => {
      const t = clean3(s.textContent).replace(/\s*:\s*$/, "");
      if (t && !resultLabels.includes(t)) resultLabels.push(t);
    });
    if (resultLabels.length) {
      cells.push(pad([resultLabels.map((t) => para(document2, t))]));
    }
    const ctaSrc = element.querySelector(".btn-apply[href], .banner .button a[href], .get__loan-banner a[href]");
    if (ctaSrc && clean3(ctaSrc.textContent || ctaSrc.getAttribute("aria-label"))) {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl3(document2, ctaSrc.getAttribute("href"));
      a.textContent = clean3(ctaSrc.textContent) || clean3(ctaSrc.getAttribute("aria-label"));
      p.append(a);
      cells.push(pad([p]));
    }
    const disclaimer = element.querySelector(".disclaimer-text");
    if (disclaimer && clean3(disclaimer.textContent)) {
      const paras = [...disclaimer.querySelectorAll("p")].filter((p) => clean3(p.textContent));
      const content = paras.length ? paras.map((p) => copyInline2(document2, p)) : [copyInline2(document2, disclaimer)];
      cells.push(pad([content]));
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "Calculator Edu Loan", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-feature-icici.js
  function absoluteUrl4(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean4(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var HEADING = "h1, h2, h3, h4, h5, h6";
  function copyInlineNodes(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1) return;
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteUrl4(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      } else if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      if (el) {
        copyInlineNodes(document2, n, el);
        if (clean4(el.textContent)) target.append(el);
      } else {
        copyInlineNodes(document2, n, target);
      }
    });
  }
  function copyInline3(document2, source) {
    const p = document2.createElement("p");
    copyInlineNodes(document2, source, p);
    while (p.firstChild && p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim()) p.firstChild.remove();
    while (p.lastChild && p.lastChild.nodeType === 3 && !p.lastChild.textContent.trim()) p.lastChild.remove();
    if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.textContent = p.firstChild.textContent.replace(/^\s+/, "");
    if (p.lastChild && p.lastChild.nodeType === 3) p.lastChild.textContent = p.lastChild.textContent.replace(/\s+$/, "");
    return p;
  }
  function findCards(element) {
    const lis = [...element.querySelectorAll("li")].filter((li) => li.querySelector(HEADING));
    const leaf = lis.filter((li) => !lis.some((o) => o !== li && li.contains(o)));
    if (leaf.length) return leaf;
    return [...element.querySelectorAll(HEADING)].map((h) => h.parentElement.closest("div, li") || h.parentElement);
  }
  function articleRows(document2, element) {
    const rows = [];
    [...element.querySelectorAll(".recommended-blogs-videos__item")].filter((item) => !item.closest("template")).forEach((item) => {
      const titleEl = item.querySelector(".detail-title");
      const title = clean4(titleEl && titleEl.textContent);
      if (!title) return;
      const link = titleEl.closest("a[href]") || titleEl.querySelector("a[href]") || item.querySelector('a[href]:not([href="#"])');
      const body = [];
      const h3 = document2.createElement("h3");
      if (link && link.getAttribute("href") !== "#") {
        const a = document2.createElement("a");
        a.href = absoluteUrl4(document2, link.getAttribute("href"));
        a.textContent = title;
        h3.append(a);
      } else {
        h3.textContent = title;
      }
      body.push(h3);
      const meta = clean4((item.querySelector(".info .time") || {}).textContent);
      if (meta && !/^\d*\s*mins?\s*read\s*\|?\s*$/i.test(meta)) {
        const p = document2.createElement("p");
        p.textContent = meta;
        body.push(p);
      }
      let image = null;
      const srcImg = item.querySelector(".recommended-blogs-videos__image img, img");
      if (srcImg && srcImg.getAttribute("src")) {
        image = document2.createElement("img");
        image.src = absoluteUrl4(document2, srcImg.getAttribute("src"));
        const alt = clean4(srcImg.getAttribute("alt"));
        image.alt = alt === "undefined" ? "" : alt;
      }
      rows.push({ image, body });
    });
    return rows;
  }
  function promoteGridHeading(document2, element) {
    const grid = element.closest(".financial-products");
    if (!grid) return;
    const headings = [...grid.querySelectorAll(".financial-products__heading h1, .financial-products__heading h2, .financial-products__heading h3")];
    headings.filter((h) => !clean4(h.textContent)).forEach((h) => h.remove());
    const filled = headings.filter((h) => clean4(h.textContent));
    filled.forEach((h, i) => {
      const el = document2.createElement(i < filled.length - 1 ? "p" : "h2");
      el.textContent = clean4(h.textContent);
      h.replaceWith(el);
    });
  }
  function nriTabRows(document2, element) {
    return [...element.querySelectorAll(".left-container-cards, .redirection-card")].map((card) => {
      const body = [];
      const tag = clean4((card.querySelector(".blog-card-banner p, .blog-card-banner") || {}).textContent);
      if (tag) body.push(Object.assign(document2.createElement("p"), { textContent: tag }));
      const titleEl = card.querySelector(HEADING);
      const title = clean4(titleEl && titleEl.textContent);
      if (title) body.push(Object.assign(document2.createElement("h3"), { textContent: title }));
      card.querySelectorAll(".card-description p, .card-description").forEach((p) => {
        if (p.matches(".card-description") && p.querySelector("p")) return;
        if (clean4(p.textContent)) body.push(copyInline3(document2, p));
      });
      const cta = [...card.querySelectorAll(".card-link-text a[href], .video-card-text a[href]")].find((a) => clean4(a.textContent) && a.getAttribute("href") !== "#");
      if (cta) {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl4(document2, cta.getAttribute("href"));
        a.textContent = clean4(cta.textContent);
        p.append(a);
        body.push(p);
      }
      let image = null;
      const srcImg = card.querySelector(".video-card-image img:not(.play-btn), img.bg-img");
      if (srcImg && srcImg.getAttribute("src")) {
        image = document2.createElement("img");
        image.src = absoluteUrl4(document2, srcImg.getAttribute("src"));
        image.alt = clean4(srcImg.getAttribute("alt"));
      }
      return { image, body };
    }).filter((r) => r.body.length || r.image);
  }
  function parse4(element, { document: document2 }) {
    if (element.closest("table")) return;
    if (element.querySelector(".recommended-blogs-videos__item")) {
      const rows2 = articleRows(document2, element);
      if (!rows2.length) return;
      const withImages2 = rows2.some((r) => r.image);
      const cells2 = rows2.map(({ image, body }) => withImages2 ? [image || "", body] : [body]);
      const block2 = WebImporter.Blocks.createBlock(document2, { name: "Cards (cards-feature)", cells: cells2 });
      element.replaceWith(block2);
      return;
    }
    if (element.matches(".NRI_tab_content") || element.querySelector(".redirection-card, .left-container-cards")) {
      const rows2 = nriTabRows(document2, element);
      if (!rows2.length) return;
      const withImages2 = rows2.some((r) => r.image);
      const cells2 = rows2.map(({ image, body }) => withImages2 ? [image || "", body.length ? body : ""] : [body]);
      const block2 = WebImporter.Blocks.createBlock(document2, { name: "Cards (cards-feature)", cells: cells2 });
      element.replaceWith(block2);
      return;
    }
    promoteGridHeading(document2, element);
    const gridCards = element.matches(".financial-products__cards") ? [...element.querySelectorAll(":scope > .card")] : [];
    const cards = gridCards.length ? gridCards : findCards(element);
    const rows = [];
    cards.forEach((card) => {
      const titleEl = card.querySelector(HEADING);
      const title = clean4(titleEl && titleEl.textContent);
      const overlay = titleEl ? titleEl.closest("a[href]") : null;
      const inlineLinks = /* @__PURE__ */ new Set();
      const paras = [];
      card.querySelectorAll("p").forEach((p) => {
        if (titleEl && titleEl.contains(p)) return;
        const text = clean4(p.textContent);
        if (!text) return;
        const wrapLink = p.parentElement && p.parentElement.closest("a[href]");
        if (wrapLink && wrapLink !== overlay) return;
        const links = [...p.querySelectorAll("a[href]")];
        if (links.length && clean4(links.map((a) => a.textContent).join(" ")) === text) return;
        links.forEach((a) => inlineLinks.add(a));
        paras.push(copyInline3(document2, p));
      });
      const ctas = [...card.querySelectorAll("a[href]")].filter((a) => a !== overlay && !a.contains(titleEl) && !inlineLinks.has(a) && clean4(a.textContent) && a.getAttribute("href") !== "#");
      const body = [];
      if (title) {
        const h3 = document2.createElement("h3");
        if (overlay) {
          const a = document2.createElement("a");
          a.href = absoluteUrl4(document2, overlay.getAttribute("href"));
          a.textContent = title;
          h3.append(a);
        } else {
          h3.textContent = title;
        }
        body.push(h3);
      }
      body.push(...paras);
      ctas.forEach((link) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl4(document2, link.getAttribute("href"));
        a.textContent = clean4(link.textContent);
        p.append(a);
        body.push(p);
      });
      let image = null;
      const srcImg = card.querySelector("img");
      if (srcImg && srcImg.getAttribute("src")) {
        image = document2.createElement("img");
        image.src = absoluteUrl4(document2, srcImg.getAttribute("src"));
        image.alt = clean4(srcImg.getAttribute("alt"));
      }
      if (body.length || image) rows.push({ image, body });
    });
    if (!rows.length) return;
    const withImages = rows.some((r) => r.image);
    const cells = rows.map(({ image, body }) => withImages ? [image || "", body.length ? body : ""] : [body]);
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards (cards-feature)", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/faq-list-icici.js
  function absoluteUrl5(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean5(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var KEEP = /* @__PURE__ */ new Set(["P", "UL", "OL", "LI", "A", "STRONG", "B", "EM", "I", "BR", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "H4", "H5", "H6"]);
  function copyContent(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ")));
        return;
      }
      if (n.nodeType !== 1) return;
      if (KEEP.has(n.tagName)) {
        const el = document2.createElement(n.tagName.toLowerCase());
        if (n.tagName === "A") {
          el.href = absoluteUrl5(document2, n.getAttribute("href"));
          if (n.getAttribute("title")) el.title = n.getAttribute("title");
        }
        copyContent(document2, n, el);
        if (el.tagName === "BR" || el.textContent.trim()) target.append(el);
      } else {
        copyContent(document2, n, target);
      }
    });
  }
  function parse5(element, { document: document2 }) {
    if (element.closest("table")) return;
    let items = [...element.querySelectorAll("details")];
    if (!items.length) items = [...element.querySelectorAll(".faq-item, .accordion-item")];
    const cells = [];
    items.forEach((item) => {
      const qEl = item.querySelector("summary") || item.querySelector("h3, h4, .faq-question");
      const question = clean5(qEl && qEl.textContent);
      if (!question) return;
      const answerSrc = item.querySelector(".detailText") || item.querySelector(".faq-answer");
      const answer = document2.createElement("div");
      if (answerSrc) {
        copyContent(document2, answerSrc, answer);
      } else {
        [...item.children].filter((c) => c !== qEl).forEach((c) => copyContent(document2, c, answer));
      }
      if (answer.childNodes.length && ![...answer.children].length && clean5(answer.textContent)) {
        const p = document2.createElement("p");
        p.textContent = clean5(answer.textContent);
        answer.replaceChildren(p);
      }
      [...answer.childNodes].forEach((n) => {
        if (n.nodeType === 3 && !n.textContent.trim()) n.remove();
      });
      const q = document2.createElement("p");
      q.textContent = question;
      cells.push([q, answer.childNodes.length ? [...answer.childNodes] : ""]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Faq List", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-links.js
  function absoluteUrl6(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean6(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function parse6(element, { document: document2 }) {
    if (element.closest("table")) return;
    let items = [...element.querySelectorAll(":scope > .grid__item")];
    if (!items.length) items = [...element.querySelectorAll(".grid__item, li")];
    if (!items.length) items = [...element.querySelectorAll("a[href]")];
    const cells = [];
    items.forEach((item) => {
      const link = item.matches("a[href]") ? item : item.querySelector("a[href]");
      const labelEl = (link || item).querySelector('p, span:not([class*="arrow"])');
      const label = clean6((labelEl || link || item).textContent);
      if (!label) return;
      const p = document2.createElement("p");
      if (link) {
        const a = document2.createElement("a");
        a.href = absoluteUrl6(document2, link.getAttribute("href"));
        if (link.getAttribute("title")) a.title = link.getAttribute("title");
        a.textContent = label;
        p.append(a);
      } else {
        p.textContent = label;
      }
      cells.push([p]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Links", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-carousel.js
  function absoluteUrl7(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean7(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function copyInline4(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/\u00a0/g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1 || n.matches("script, style, button, .sr-only, img, picture")) return;
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteUrl7(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline4(document2, n, el);
        if (clean7(el.textContent)) target.append(el);
      } else {
        copyInline4(document2, n, target);
      }
    });
    target.innerHTML = target.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return target;
  }
  function recommendedSlide(document2, slide) {
    const titleEl = slide.querySelector(".detail-title");
    const title = clean7(titleEl && titleEl.textContent);
    if (!title) return null;
    const titleLink = titleEl.matches("a[href]") ? titleEl : titleEl.querySelector("a[href]");
    let imageCell = "";
    const srcImg = slide.querySelector(".recommended-blogs-videos__image img") || slide.querySelector("img");
    if (srcImg && srcImg.getAttribute("src")) {
      const img = document2.createElement("img");
      img.src = absoluteUrl7(document2, srcImg.getAttribute("src"));
      const alt = clean7(srcImg.getAttribute("alt"));
      img.alt = alt && alt !== "undefined" ? alt : title;
      imageCell = img;
    }
    const body = [];
    const h3 = document2.createElement("h3");
    if (titleLink && titleLink.getAttribute("href") !== "#") {
      const a = document2.createElement("a");
      a.href = absoluteUrl7(document2, titleLink.getAttribute("href"));
      a.textContent = title;
      h3.append(a);
    } else {
      h3.textContent = title;
    }
    body.push(h3);
    const desc = slide.querySelector(".detail-desc");
    if (desc) {
      const paras = [...desc.querySelectorAll("p")];
      (paras.length ? paras : [desc]).forEach((p) => {
        const np = copyInline4(document2, p, document2.createElement("p"));
        if (clean7(np.textContent)) body.push(np);
      });
    }
    const meta = clean7((slide.querySelector(".info .time") || {}).textContent);
    if (meta && !/^\d*\s*mins?\s*read\s*\|?\s*$/i.test(meta)) {
      const p = document2.createElement("p");
      p.textContent = meta;
      body.push(p);
    }
    [...slide.querySelectorAll(".info a.button-cta[href], .info .cta__btn a[href]")].filter((a, i, arr) => arr.indexOf(a) === i && clean7(a.textContent) && a.getAttribute("href") !== "#").forEach((link) => {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl7(document2, link.getAttribute("href"));
      a.textContent = clean7(link.textContent);
      p.append(a);
      body.push(p);
    });
    return [imageCell, body];
  }
  function parse7(element, { document: document2 }) {
    if (element.closest("table")) return;
    let slides = [...element.querySelectorAll(".swiper-slide")];
    if (!slides.length) slides = [...element.querySelectorAll(".tab__carousel--slide")];
    if (!slides.length) slides = [...element.querySelectorAll("li")];
    const cells = [];
    slides.forEach((slide) => {
      if (slide.matches(".swiper-slide-duplicate")) return;
      if (slide.matches(".recommended-blogs-videos__item") || slide.querySelector(".recommended-blogs-videos__card")) {
        const row = recommendedSlide(document2, slide);
        if (row) cells.push(row);
        return;
      }
      const moreTitle = clean7((slide.querySelector(".more-card_title") || {}).textContent);
      if (slide.matches(".more-card") || moreTitle) {
        if (!moreTitle) return;
        const link = slide.querySelector("a[href]");
        const body2 = [];
        const moreText = clean7((slide.querySelector(".more-card_text") || {}).textContent);
        if (moreText) {
          const p = document2.createElement("p");
          p.textContent = moreText;
          body2.push(p);
        }
        const h32 = document2.createElement("h3");
        h32.textContent = moreTitle;
        body2.push(h32);
        if (link) {
          const p = document2.createElement("p");
          const a = document2.createElement("a");
          a.href = absoluteUrl7(document2, link.getAttribute("href"));
          a.textContent = moreTitle;
          p.append(a);
          body2.push(p);
        }
        cells.push(["", body2]);
        return;
      }
      const headingLink = slide.querySelector(".content__area__heading a, h2 a, h3 a, h4 a");
      const headingEl = headingLink || slide.querySelector(".content__area__heading, h2, h3, h4");
      const title = clean7(headingEl && headingEl.textContent);
      if (!title) return;
      let imageCell = "";
      const srcImg = slide.querySelector(".tab__carousel-img img") || slide.querySelector("img");
      if (srcImg && srcImg.getAttribute("src")) {
        const img = document2.createElement("img");
        img.src = absoluteUrl7(document2, srcImg.getAttribute("src"));
        img.alt = clean7(srcImg.getAttribute("alt")) || clean7(srcImg.getAttribute("title")) || title;
        imageCell = img;
      }
      const body = [];
      const h3 = document2.createElement("h3");
      h3.textContent = title;
      body.push(h3);
      slide.querySelectorAll(".content__area-text p, .content__area-text").forEach((p) => {
        if (p.matches(".content__area-text") && p.querySelector("p")) return;
        const text = clean7(p.textContent);
        if (!text) return;
        const np = document2.createElement("p");
        np.textContent = text;
        body.push(np);
      });
      const cta = [...slide.querySelectorAll(".cta__btn a[href], a.button-cta[href]")].find((a) => clean7(a.textContent));
      const fallbackHref = headingLink ? headingLink.getAttribute("href") : "";
      const href = cta ? cta.getAttribute("href") : fallbackHref;
      if (href) {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl7(document2, href);
        a.textContent = cta ? clean7(cta.textContent) : title;
        p.append(a);
        body.push(p);
      }
      cells.push([imageCell, body]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Carousel", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/quote-review.js
  function clean8(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function para2(document2, text) {
    const p = document2.createElement("p");
    p.textContent = text;
    return p;
  }
  function readCard(card, document2) {
    const quoteSrc = card.querySelector(".common-slider__complaint, blockquote, .review-text");
    const quoteParas = quoteSrc ? [...quoteSrc.querySelectorAll("p")].map((p) => clean8(p.textContent)).filter(Boolean) : [];
    if (!quoteParas.length && quoteSrc && clean8(quoteSrc.textContent)) quoteParas.push(clean8(quoteSrc.textContent));
    const initial = clean8((card.querySelector(".common-slider__avatar-letter") || {}).textContent);
    const nameEl = card.querySelector(".common-slider__name, h3, h4");
    const name = clean8(nameEl && nameEl.textContent);
    const ratingEl = card.querySelector(".common-slider__rating");
    const rating = clean8(ratingEl && ratingEl.textContent);
    if (!quoteParas.length && !name) return null;
    const attribution = [];
    if (initial) attribution.push(para2(document2, initial.charAt(0)));
    if (name) attribution.push(para2(document2, name));
    if (rating) attribution.push(para2(document2, rating));
    return {
      quote: quoteParas.length ? quoteParas.map((t) => para2(document2, t)) : "",
      attribution: attribution.length ? attribution : ""
    };
  }
  function parse8(element, { document: document2 }) {
    if (element.closest("table") || !element.isConnected) return;
    const isCard = element.matches(".common-slider__card, li");
    const list = isCard ? element.closest("ul, ol") : null;
    const scope = list || element;
    const cards = isCard && !list ? [element] : [...scope.querySelectorAll(".common-slider__card")];
    if (!cards.length) return;
    const reviews = cards.map((card) => readCard(card, document2)).filter(Boolean);
    if (!reviews.length) return;
    const cells = reviews.length === 1 ? [[reviews[0].quote], [reviews[0].attribution]] : reviews.map((r) => [r.quote, r.attribution]);
    scope.replaceWith(WebImporter.Blocks.createBlock(document2, { name: "Quote Review", cells }));
  }

  // scripts/calculator-slider.js
  var UNITS = {
    k: 1e3,
    l: 1e5,
    lac: 1e5,
    lakh: 1e5,
    lakhs: 1e5,
    cr: 1e7,
    crore: 1e7,
    crores: 1e7
  };
  function parseAmount(value) {
    const str = String(value != null ? value : "").replace(/,/g, "");
    const match = str.match(/(-?\d*\.?\d+)\s*(k|lakhs?|lac|l|crores?|cr)?\b/i);
    if (!match) return Number.NaN;
    const n = Number.parseFloat(match[1]);
    return n * (UNITS[(match[2] || "").toLowerCase()] || 1);
  }
  function shortAmount(value) {
    const trim2 = (n) => `${Number(n.toFixed(2))}`;
    if (value >= 1e7) return `${trim2(value / 1e7)}Cr`;
    if (value >= 1e5) return `${trim2(value / 1e5)}L`;
    if (value >= 1e3) return `${trim2(value / 1e3)}k`;
    return `${trim2(value)}`;
  }
  function tickLabel(value, format, unit) {
    const v = Number(value.toFixed(4));
    if (format === "currency") return shortAmount(v);
    if (format === "percent") return `${v}%`;
    if (format === "tenure" || format === "years") return `${v}${unit === "months" ? "M" : "Y"}`;
    return `${v}`;
  }
  function niceStep(raw, whole) {
    const exp = __pow(10, Math.floor(Math.log10(raw)));
    const factors = whole && exp < 10 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
    const f = raw / exp;
    const best = factors.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a);
    return Math.max(whole ? 1 : 0, best * exp);
  }
  function niceTicks(min, max, { whole = false } = {}) {
    if (!(max > min)) return [min];
    const step = niceStep((max - min) / 5, whole);
    const values = [min];
    const eps = step * 1e-9;
    for (let v = (Math.floor(min / step) + 1) * step; v < max - step / 2 - eps; v += step) {
      if (v - min > step / 2 + eps) values.push(Number(v.toFixed(6)));
    }
    values.push(max);
    return values;
  }
  function createScale(min, max, ticks = []) {
    const knots = [{ value: min, pos: 0 }];
    ticks.filter((t) => t.pos !== null && t.value > min && t.value < max).sort((a, b) => a.value - b.value).forEach((t) => {
      const last = knots[knots.length - 1];
      if (t.pos > last.pos && t.pos < 1) knots.push({ value: t.value, pos: t.pos });
    });
    knots.push({ value: max, pos: 1 });
    const piecewise = knots.length > 2;
    const segment = (key, x) => {
      const i = Math.max(0, knots.findIndex((k, j) => j > 0 && x <= k[key]) - 1);
      return [knots[i], knots[Math.min(i + 1, knots.length - 1)]];
    };
    const toPos = (value) => {
      if (!(max > min)) return 1;
      const v = Math.min(max, Math.max(min, value));
      const [a, b] = segment("value", v);
      if (b.value === a.value) return a.pos;
      return a.pos + (v - a.value) / (b.value - a.value) * (b.pos - a.pos);
    };
    const fromPos = (pos) => {
      const p = Math.min(1, Math.max(0, pos));
      const [a, b] = segment("pos", p);
      if (b.pos === a.pos) return a.value;
      return a.value + (p - a.pos) / (b.pos - a.pos) * (b.value - a.value);
    };
    return { piecewise, toPos, fromPos };
  }
  function tickRowCells(sourceTicks, {
    min,
    max,
    format,
    unit,
    whole,
    always = false
  }) {
    const ticks = sourceTicks.filter((t) => t && t.label && !Number.isNaN(t.value));
    if (!ticks.length || !(max > min)) return null;
    const pinned = [];
    const knotsFor = () => pinned.map((t) => ({ value: t.value, pos: t.left / 100 }));
    for (let guard = 0; guard < ticks.length; guard += 1) {
      const scale = createScale(min, max, knotsFor());
      let worst = null;
      let worstOff = 1.5;
      ticks.forEach((t) => {
        if (pinned.includes(t) || Number.isNaN(t.left) || t.left === null) return;
        const off = Math.abs(scale.toPos(t.value) * 100 - t.left);
        if (off > worstOff) [worst, worstOff] = [t, off];
      });
      if (!worst) break;
      pinned.push(worst);
    }
    const derived = niceTicks(min, max, { whole }).map((v) => tickLabel(v, format, unit));
    const same = derived.join("|") === ticks.map((t) => t.label).join("|");
    if (!pinned.length && same && !always) return null;
    return ticks.map((t) => pinned.includes(t) ? `${t.label} (${Number(t.left.toFixed(2))}%)` : t.label);
  }

  // tools/importer/parsers/calculator-loan-emi.js
  var COLS2 = 5;
  function clean9(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function htmlText(document2, value) {
    if (!value || typeof value !== "string") return "";
    if (!/[<&]/.test(value)) return clean9(value);
    const div = document2.createElement("div");
    div.innerHTML = value;
    return clean9(div.textContent);
  }
  function absoluteUrl8(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function pad2(cells) {
    const row = [...cells];
    while (row.length < COLS2) row.push("");
    return row;
  }
  function para3(document2, text) {
    const p = document2.createElement("p");
    p.textContent = text;
    return p;
  }
  function num(value) {
    if (value === null || value === void 0) return Number.NaN;
    const cleaned = String(value).replace(/[^\d.-]/g, "");
    return cleaned ? Number.parseFloat(cleaned) : Number.NaN;
  }
  function fmt(value) {
    const n = num(value);
    if (Number.isNaN(n)) return "";
    if (Number.isInteger(n) && Math.abs(n) >= 1e3) {
      try {
        return n.toLocaleString("en-IN");
      } catch (e) {
        return String(n);
      }
    }
    return String(n);
  }
  function copyInline5(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ")));
        return;
      }
      if (n.nodeType !== 1) return;
      if (n.matches("a[href]")) {
        const a = document2.createElement("a");
        a.href = absoluteUrl8(document2, n.getAttribute("href"));
        a.textContent = clean9(n.textContent);
        if (a.textContent) target.append(a);
        return;
      }
      if (n.matches("b, strong, i, em")) {
        const el = document2.createElement(n.matches("b, strong") ? "strong" : "em");
        copyInline5(document2, n, el);
        if (clean9(el.textContent)) target.append(el);
        return;
      }
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      copyInline5(document2, n, target);
    });
    return target;
  }
  function disclaimerParas(document2, source) {
    if (!source) return [];
    let root = source;
    if (typeof source === "string") {
      root = document2.createElement("div");
      root.innerHTML = source;
    }
    const blocks = [...root.querySelectorAll("p")];
    const parts = blocks.length ? blocks : [root];
    return parts.map((p) => {
      const out = copyInline5(document2, p, document2.createElement("p"));
      out.innerHTML = out.innerHTML.replace(/\s+/g, " ").trim();
      return out;
    }).filter((p) => clean9(p.textContent));
  }
  function parseJson(value) {
    if (!value) return null;
    try {
      const json = JSON.parse(value);
      return json && typeof json === "object" ? json : null;
    } catch (e) {
      return null;
    }
  }
  function calculatorKey(element, hints) {
    const cls = [...element.classList].map((c) => c.match(/^([a-z0-9-]+?)-calculator-widget$/)).find(Boolean);
    if (cls) return cls[1];
    const text = hints.find((t) => /\bloan\b/i.test(t || ""));
    const m = text && text.match(/^\s*([a-z]+(?:\s+[a-z]+)?\s+loan)\b/i);
    return m ? m[1].toLowerCase().replace(/\s+/g, "-") : "";
  }
  function tenureRow(label, options, bean, monthsErr, fallbackMonths) {
    const values = (options || []).filter((o) => o && o.type !== "custom").map((o) => num(o.value || o.tabType)).filter((n) => n > 0);
    const titles = (options || []).map((o) => o && o.tabTitle || "");
    const errRange = (monthsErr || "").match(/(\d+)\D+(\d+)\s*months?/i);
    const b = bean || {};
    if (!values.length && fallbackMonths > 0) values.push(fallbackMonths);
    if (!values.length && !errRange && !num(b.maxMonthsLimit) && !num(b.maxYearsLimit)) return null;
    const months = Boolean(errRange) || titles.some((t) => /\d\s*months?\b/i.test(t)) || values.some((v) => v % 12 !== 0);
    const optMin = values.length ? Math.min(...values) : Number.NaN;
    const optMax = values.length ? Math.max(...values) : Number.NaN;
    const minMonths = errRange ? num(errRange[1]) : num(b.minMonthsLimit) || optMin;
    let maxMonths = errRange ? num(errRange[2]) : num(b.maxMonthsLimit);
    if (Number.isNaN(maxMonths) && num(b.maxYearsLimit)) maxMonths = num(b.maxYearsLimit) * 12;
    if (Number.isNaN(maxMonths)) maxMonths = optMax;
    const def = values.length ? values[0] : minMonths;
    const base = clean9(label) || "Loan Tenure";
    const hasUnit = /year|month/i.test(base);
    if (months) {
      return [
        hasUnit && /month/i.test(base) ? base : `${base.replace(/\s*\((years?)\)/i, "")} (Months)`,
        fmt(def),
        fmt(minMonths),
        fmt(maxMonths),
        "1"
      ];
    }
    const years = (m) => Number.isNaN(m) ? Number.NaN : Math.round(m / 12);
    const maxYears = num(b.maxYearsLimit) || years(maxMonths);
    const minYears = Number.isNaN(minMonths) ? Number.NaN : Math.max(1, Math.ceil(minMonths / 12));
    return [
      hasUnit && /year/i.test(base) ? base : `${base} (Years)`,
      fmt(years(def)),
      fmt(minYears),
      fmt(maxYears),
      "1"
    ];
  }
  function inputRow(label, values) {
    const cells = values.map(fmt);
    if (!clean9(label) || cells.every((c) => c === "")) return null;
    return [clean9(label), ...cells];
  }
  function ticksRow(row, intervals, format) {
    if (!row || !Array.isArray(intervals) || intervals.length < 2) return null;
    const min = num(row[2]);
    const max = num(row[3]);
    const step = num(row[4]);
    const ticks = intervals.map((t) => {
      var _a;
      const label = clean9(t && (t.label || t.ariaLabel));
      const value = t && clean9(String((_a = t.value) != null ? _a : "")) !== "" ? num(t.value) : parseAmount(label);
      return { label, value, left: null };
    });
    const cells = tickRowCells(ticks, {
      min,
      max,
      format,
      whole: Number.isInteger(step) && Number.isInteger(min)
    });
    return cells ? [`${row[0]} ticks`, ...cells] : null;
  }
  function withTicks(row, intervals, format) {
    return [row, ticksRow(row, intervals, format)];
  }
  function presetsRow(options, custom) {
    const labels = (options || []).filter((o) => o && o.type !== "custom").map((o) => {
      const title = clean9(o.tabTitle || o.durationTextDesktop);
      if (/\d/.test(title)) return title;
      const months = num(o.value || o.tabType);
      if (!(months > 0)) return "";
      return months % 12 ? `${months} Months` : `${months / 12} Years`;
    }).filter(Boolean);
    if (!labels.length) return null;
    const customLabel = clean9(custom && (custom.customBtnText || custom.btnText));
    return ["Tenure presets", ...labels, ...customLabel ? [customLabel] : []];
  }
  function ctaFrom(document2, text, href) {
    const label = clean9(text);
    if (!label || !href || href === "#") return null;
    return { text: label, href: absoluteUrl8(document2, href) };
  }
  function emiTabFromJson(document2, cfg) {
    const amt = cfg.amountCalculatorBean || {};
    const int = cfg.interestCalculatorBean || {};
    const tenure = tenureRow(
      htmlText(document2, cfg.durationLabel || cfg.repaymentTenureText),
      cfg.durationOptions,
      cfg.customDurationBean,
      cfg.monthsErrMsg
    );
    const inputs = [
      ...withTicks(inputRow(
        htmlText(document2, cfg.amountLabel || cfg.amountUsedText) || "Loan Amount",
        [amt.defaultAmount, amt.minAmount, amt.maxAmount, amt.stepper]
      ), amt.amountIntervals, "currency"),
      ...withTicks(inputRow(
        htmlText(document2, cfg.interestRateLabel || cfg.interestRateText) || "Interest Rate",
        [int.defaultInterest, int.minInterest, int.maxInterest, int.stepper]
      ), int.interestIntervals, "percent"),
      tenure,
      tenure && presetsRow(cfg.durationOptions, cfg.customDurationBean)
    ].filter(Boolean);
    if (!inputs.length) return null;
    return {
      type: "emi",
      heading: htmlText(document2, cfg.heading),
      inputs,
      results: [
        ["Monthly EMI", htmlText(document2, cfg.monthlyEmiText || cfg.monthlyEMIText)],
        ["Total Interest", htmlText(document2, cfg.totalInterestText)],
        ["Total Payable", htmlText(document2, cfg.totalPayableText)]
      ].filter(([, v]) => v),
      cta: ctaFrom(document2, cfg.applyText || cfg.applyAriaLabel, cfg.applyLinkWithITM || cfg.applyLink),
      disclaimer: cfg.disclaimer || cfg.disclaimerText || "",
      hint: htmlText(document2, cfg.amortizationLinkText || cfg.amortizationText)
    };
  }
  function eligibilityTabFromJson(document2, cfg) {
    var _a, _b, _c, _d;
    const inc = cfg.incomeCalculatorBean || {};
    const oth = cfg.otherEMICalculatorBean || {};
    const int = cfg.interestCalculatorBean || {};
    let rate = inputRow(
      htmlText(document2, cfg.interestRateLabel) || "Interest Rate",
      [int.defaultInterest, int.minInterest, int.maxInterest, int.stepper]
    );
    if (!rate && !Number.isNaN(num(cfg.roi))) rate = inputRow("Interest Rate", [cfg.roi, cfg.roi, cfg.roi, "0.01"]);
    const fixedTenor = num(cfg.tenor);
    let tenure = tenureRow(
      htmlText(document2, cfg.durationLabel),
      cfg.durationOptions,
      cfg.customDurationBean,
      cfg.monthsErrMsg
    );
    if (!tenure && fixedTenor > 0) tenure = ["Loan Tenure (Months)", fmt(fixedTenor), fmt(fixedTenor), fmt(fixedTenor), "1"];
    const inputs = [
      ...withTicks(inputRow(
        htmlText(document2, cfg.monthlyIncomeLabel) || "Monthly Income",
        [inc.defaultIncome, inc.minIncome, inc.maxIncome, inc.incomeStepper]
      ), inc.incomeIntervals, "currency"),
      ...withTicks(inputRow(
        htmlText(document2, cfg.otherEMIsLabel) || "Existing EMIs",
        [oth.defaultOtherEMI, oth.minOtherEMI, oth.maxOtherEMI, oth.otherEMIStepper]
      ), oth.otherEMIsIntervals, "currency"),
      ...withTicks(rate, int.interestIntervals, "percent"),
      tenure,
      tenure && presetsRow(cfg.durationOptions, cfg.customDurationBean)
    ].filter(Boolean);
    if (!inputs.length) return null;
    const foir = num((_d = (_c = (_b = (_a = cfg.foir) != null ? _a : cfg.FOIR) != null ? _b : cfg.leverage) != null ? _c : cfg.multiplier) != null ? _d : cfg.eligibilityMultiplier);
    return {
      type: "eligibility",
      heading: htmlText(document2, cfg.heading),
      inputs,
      foir: Number.isNaN(foir) ? "" : fmt(foir <= 1 ? foir * 100 : foir),
      results: [
        ["Total Eligible Amount", htmlText(document2, cfg.totalEligibleText)],
        ["Total EMI", htmlText(document2, cfg.totalEMIText)]
      ].filter(([, v]) => v),
      cta: ctaFrom(document2, cfg.applyText || cfg.applyAriaLabel, cfg.applyLinkWithITM || cfg.applyLink),
      disclaimer: cfg.disclaimer || "",
      hint: ""
    };
  }
  function tabsFromJson(document2, json) {
    const tabs = [];
    const nested = json.emi || json.eligibility || json.eligibilityV2;
    if (!nested) {
      const emi = emiTabFromJson(document2, json);
      if (emi) tabs.push(emi);
      return { tabs, tabbed: false };
    }
    if (json.emi && !json.hideEMICalc) {
      const emi = emiTabFromJson(document2, json.emi);
      if (emi) tabs.push(__spreadProps(__spreadValues({}, emi), { label: htmlText(document2, json.emiTabName) || "EMI" }));
    }
    const elig = json.eligibilityV2 && !json.hideEligibilityV2Calc && json.eligibilityV2 || json.eligibility && !json.hideEligibilityCalc && json.eligibility;
    if (elig) {
      const tab = eligibilityTabFromJson(document2, elig);
      if (tab) tabs.push(__spreadProps(__spreadValues({}, tab), { label: htmlText(document2, json.eligibilityTabName) || "Eligibility" }));
    }
    return { tabs, tabbed: /tabs/i.test(json.tabType || "") };
  }
  function readJson(element) {
    const host = element.matches("[data-json], [data-item]") ? element : element.querySelector('[data-component="tabs-small-calc"][data-json], [data-json]') || element.querySelector("article[data-component][data-item], [data-item]");
    if (!host) return null;
    return parseJson(host.getAttribute("data-json") || host.getAttribute("data-item"));
  }
  function sliderRows(scope) {
    return [...scope.querySelectorAll(".range__slider")].map((slider) => {
      const title = slider.querySelector(".range__slider_range-title");
      const range = slider.querySelector('input[type="range"]');
      const text = slider.querySelector('input[type="text"]');
      const label = clean9(title && title.textContent) || clean9((range || text || { getAttribute: () => "" }).getAttribute("aria-label"));
      if (!label) return null;
      const attr = (el, ...names) => {
        if (!el) return "";
        const name = names.find((n) => el.getAttribute(n));
        return name ? el.getAttribute(name) : "";
      };
      const value = text && text.getAttribute("value") || attr(range, "value");
      return inputRow(label, [
        value,
        attr(range, "data-min-value", "min"),
        attr(range, "data-max-value", "max"),
        attr(range, "data-step", "step")
      ]);
    }).filter(Boolean);
  }
  function domTab(document2, scope, label) {
    const inputs = sliderRows(scope);
    const durationWrap = scope.querySelector(".get__loan--duration");
    if (durationWrap) {
      const titleEl = durationWrap.querySelector(".tabs--duration-text");
      const options = [...durationWrap.querySelectorAll('input[type="radio"]')].map((r) => {
        const lab = r.id ? durationWrap.querySelector(`label[for="${r.id}"]:not(.show-only-mobile)`) : null;
        return { value: r.getAttribute("value"), tabTitle: clean9(lab && lab.textContent), type: "pre-defined" };
      });
      const row = tenureRow(clean9(titleEl && titleEl.textContent), options, {}, "");
      if (row) inputs.push(row);
    }
    const labels = [...scope.querySelectorAll(".range__slider_range-title")].map((t) => clean9(t.textContent));
    const isElig = /eligib/i.test(label || "") || labels.some((l) => /income|salary/i.test(l));
    if (!inputs.length && !isElig) return null;
    const results = [];
    const primary = scope.querySelector(".banner-title");
    if (primary && clean9(primary.textContent)) results.push(["", clean9(primary.textContent)]);
    scope.querySelectorAll(".banner__text-sub-text p, .text__input_interest-text").forEach((p) => {
      const t = clean9(p.textContent).replace(/\s*:\s*$/, "");
      if (t && t.length < 60 && !/[₹\d]/.test(t) && !results.some(([, v]) => v === t)) results.push(["", t]);
    });
    const ctaEl = scope.querySelector(".btn-apply[href], .banner .button a[href]");
    const headingEl = scope.querySelector(".cmp__heading");
    return {
      type: isElig ? "eligibility" : "emi",
      label,
      heading: clean9(headingEl && headingEl.textContent),
      inputs,
      foir: "",
      results,
      cta: ctaEl ? ctaFrom(document2, ctaEl.textContent || ctaEl.getAttribute("aria-label"), ctaEl.getAttribute("href")) : null,
      disclaimer: scope.querySelector(".disclaimer-text"),
      hint: clean9((scope.querySelector(".emi-table-link") || {}).textContent)
    };
  }
  function readDom(document2, element) {
    const triggers = [...element.querySelectorAll('[role="tab"].tab-trigger, .tab_list_calc [role="tab"]')];
    const tabs = [];
    triggers.forEach((button) => {
      const label = clean9(button.textContent);
      if (!/^(emi|eligib)/i.test(label)) return;
      const id = button.getAttribute("aria-controls");
      const panel = id ? element.querySelector(`#${id}`) : null;
      const tab = panel && domTab(document2, panel, label);
      if (tab) tabs.push(tab);
    });
    if (!tabs.length) {
      const tab = domTab(document2, element, "");
      if (tab) tabs.push(tab);
    }
    return { tabs, tabbed: triggers.length > 1 };
  }
  var LOAN_TYPE_FALLBACKS = {
    "personal-loan": {
      amount: ["50000", "50000", "5000000", "10000"],
      rate: "10.25",
      presets: ["12 Months", "2 Year", "5 Year"]
    },
    "home-loan": {
      amount: ["2000000", "2000000", "100000000", "10000"],
      rate: "8.75",
      presets: ["10 Year", "20 Year"],
      notes: ["Online Application Process", "Minimal documentation"],
      links: [["Details", "/personal-banking/loans/home-loan"]]
    },
    "vehicle-loan": {
      amount: ["100000", "100000", "20000000", "10000"],
      rate: "9.1",
      presets: ["1 Year", "2 Year", "5 Year"]
    },
    "education-loan": {
      amount: ["100000", "100000", "10000000", "10000"],
      rate: "9.00",
      presets: ["6 Months", "1 Year", "2 Year"]
    }
  };
  function presetMonths(label) {
    const m = clean9(label).match(/(\d+(?:\.\d+)?)\s*(m|months?|y|yrs?|years?)\b/i);
    if (!m) return Number.NaN;
    const n = Number.parseFloat(m[1]);
    return /^m/i.test(m[2]) ? n : n * 12;
  }
  function htmlParas(document2, value) {
    if (!value || typeof value !== "string") return [];
    const div = document2.createElement("div");
    div.innerHTML = value;
    const paras = [...div.querySelectorAll("p, li")];
    return (paras.length ? paras : [div]).map((p) => clean9(p.textContent)).filter(Boolean);
  }
  function loanTypeTab(document2, button) {
    const key = clean9(button.getAttribute("data-loan") || button.getAttribute("data-type") || button.getAttribute("aria-label")).toLowerCase();
    const label = clean9(button.textContent);
    if (!label || /gold/.test(key) || /^gold\b/i.test(label)) return null;
    const json = parseJson(button.getAttribute("data-json"));
    const fallback = LOAN_TYPE_FALLBACKS[key];
    if (!json && !fallback) return null;
    const rows = [];
    let notes = [];
    let disclaimer = [];
    let links = [];
    if (json) {
      const min = json.minimumAmount;
      const ticks = (json.rangeDataList || []).map((t) => num(t && t.value)).filter((n) => n > 0);
      const def = ticks.length ? ticks[0] : min;
      const amountRow = [clean9(json.amountHeading) || "Amount", fmt(def), fmt(min), fmt(json.maximumAmount), fmt(json.stepper)];
      rows.push(pad2(amountRow));
      const amountTicks = ticksRow(amountRow, json.rangeDataList, "currency");
      if (amountTicks) rows.push(pad2(amountTicks));
      const rate = json.defaultInterestRate || json.minInterestRate;
      if (!Number.isNaN(num(rate))) rows.push(pad2(["Rate", String(num(rate))]));
      const options = (json.durationOptions || []).filter((o) => o && clean9(o.durationTextDesktop || o.durationTextMobile));
      const presets = options.map((o) => clean9(o.durationTextDesktop || o.durationTextMobile));
      const custom = json.customDurationOptions || null;
      const maxMonths = custom && custom.month ? num(custom.month.maxValue) : Number.NaN;
      const months = presets.map(presetMonths).filter((n) => n > 0);
      if (custom && months.length && maxMonths > 0) {
        const base = clean9(json.durationHeading).replace(/\s*\(.*\)\s*$/, "") || "Duration";
        rows.push(pad2([`${base} (Months)`, fmt(months[0]), fmt(Math.min(...months)), fmt(maxMonths), "1"]));
      }
      const customLabel = custom ? clean9(custom.btnText) : "";
      if (presets.length) rows.push(pad2(["Tenure presets", ...presets, ...customLabel ? [customLabel] : []]));
      htmlParas(document2, json.moreDetails).forEach((t) => (/^\*/.test(t) ? disclaimer : notes).push(t));
      if (clean9(json.disclaimerText)) disclaimer.push(clean9(json.disclaimerText));
      links = [
        [json.detailsCtaText, json.detailsCtaLink],
        [json.applyNowCtaText, json.applyNowCtaLink]
      ].filter(([text, href]) => clean9(text) && href && href !== "#");
    } else {
      const { amount, rate, presets } = fallback;
      rows.push(pad2(["Amount", ...amount.map(fmt)]));
      rows.push(pad2(["Rate", rate]));
      rows.push(pad2(["Tenure presets", ...presets, "Custom"]));
      notes = fallback.notes || [];
      links = fallback.links || [];
    }
    if (notes.length) rows.push(pad2(["Notes", ...notes]));
    if (links.length) {
      rows.push(pad2([links.map(([text, href]) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl8(document2, href);
        a.textContent = clean9(text);
        p.append(a);
        return p;
      })]));
    }
    if (disclaimer.length) rows.push(pad2([disclaimer.map((t) => para3(document2, t))]));
    const icon = [...button.querySelectorAll("img")].find((img) => !img.matches(".hide, .button-btn-hover, .button-btn-active") && img.getAttribute("src"));
    return { label, icon, rows };
  }
  function parseLoanTypes(element, document2) {
    const widget = element.matches(".get__loan") ? element : element.querySelector(".get__loan");
    const buttons = [...widget.querySelectorAll(".get__loan-tabs button")];
    const tabs = buttons.map((b) => loanTypeTab(document2, b)).filter(Boolean);
    if (!tabs.length) return false;
    const headingEl = widget.querySelector(".get__loan-title h1, .get__loan-title h2, .get__loan-title h3, .get__loan-title");
    if (headingEl && clean9(headingEl.textContent)) {
      const h = document2.createElement(/^H[1-3]$/.test(headingEl.tagName) ? headingEl.tagName.toLowerCase() : "h2");
      h.textContent = clean9(headingEl.textContent);
      element.before(h);
    }
    const cells = [];
    const wordsSpan = widget.querySelector("#rangesliderval-span");
    if (wordsSpan && typeof getComputedStyle === "function") {
      const after = getComputedStyle(wordsSpan, "::after");
      if (after && (after.content === "none" || after.display === "none")) cells.push(pad2(["Amount in words", "no"]));
    }
    tabs.forEach(({ label, icon, rows }) => {
      const labelCell = document2.createElement("p");
      if (icon) {
        const img = document2.createElement("img");
        img.src = absoluteUrl8(document2, icon.getAttribute("src"));
        img.alt = clean9(icon.getAttribute("alt"));
        labelCell.append(img, document2.createTextNode(" "));
      }
      labelCell.append(document2.createTextNode(label));
      cells.push(pad2(["Tab", labelCell]));
      cells.push(...rows);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "Calculator Loan Emi", cells });
    element.replaceWith(block);
    return true;
  }
  var TAB_NAMES = { emi: "EMI", eligibility: "Eligibility" };
  function parse9(element, { document: document2 }) {
    if (element.closest("table")) return;
    if (element.querySelector(".get__loan-tabs button") && parseLoanTypes(element, document2)) return;
    const json = readJson(element);
    let config = json ? tabsFromJson(document2, json) : null;
    if (!config || !config.tabs.length) config = readDom(document2, element);
    const outerHeading = [...element.querySelectorAll(".cmp__heading, h1, h2, h3, h4")].find((h) => !h.closest('.calc_comp, [role="tabpanel"], article') && clean9(h.textContent));
    if (outerHeading) {
      const h = document2.createElement(/^H[1-4]$/.test(outerHeading.tagName) ? outerHeading.tagName.toLowerCase() : "h2");
      h.textContent = clean9(outerHeading.textContent);
      element.before(h);
    }
    if (!config.tabs.length) {
      const block2 = WebImporter.Blocks.createBlock(document2, { name: "Calculator Loan Emi", cells: [pad2(["loan"])] });
      element.replaceWith(block2);
      return;
    }
    const cells = [];
    const key = calculatorKey(element, config.tabs.map((t) => t.hint));
    if (key) cells.push(pad2([key]));
    const { tabs } = config;
    const withTabRows = tabs.length > 1 || tabs[0].type !== "emi";
    tabs.forEach((tab) => {
      if (withTabRows) cells.push(pad2(["Tab", TAB_NAMES[tab.type]]));
      if (tab.heading) {
        const h3 = document2.createElement("h3");
        h3.textContent = tab.heading;
        cells.push(pad2([h3]));
      }
      tab.inputs.forEach((row) => cells.push(pad2(row)));
      if (tab.type === "eligibility" && tab.foir) cells.push(pad2(["FOIR", tab.foir]));
      const labels = tab.results.map(([, v]) => v).filter(Boolean);
      if (labels.length >= 2) {
        cells.push(pad2([labels.map((t) => para3(document2, t))]));
      } else if (labels.length === 1) {
        const resultKey = tab.results[0][0] || (tab.type === "eligibility" ? "Total Eligible Amount" : "Monthly EMI");
        cells.push(pad2([resultKey, labels[0]]));
      }
      if (tab.cta) {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = tab.cta.href;
        a.textContent = tab.cta.text;
        p.append(a);
        cells.push(pad2([p]));
      }
      const disclaimer = disclaimerParas(document2, tab.disclaimer);
      if (disclaimer.length) cells.push(pad2([disclaimer]));
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "Calculator Loan Emi", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-product.js
  function absoluteUrl9(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean10(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function textOf(el) {
    if (!el) return "";
    const copy = el.cloneNode(true);
    copy.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
    copy.querySelectorAll(".sr-only, button").forEach((b) => b.remove());
    return clean10(copy.textContent);
  }
  var SKIP = ".card-overlay__wrap, .show-only-mobile, .icon__wrap, .tc-container, .sr-only";
  function find(root, selector) {
    return [...root.querySelectorAll(selector)].find((el) => !el.closest(SKIP)) || null;
  }
  function findAll(root, selector) {
    return [...root.querySelectorAll(selector)].filter((el) => !el.closest(SKIP));
  }
  function makeImage(document2, src, alt) {
    if (!src) return "";
    const img = document2.createElement("img");
    img.src = absoluteUrl9(document2, src);
    const a = clean10(alt);
    img.alt = a === "undefined" ? "" : a;
    return img;
  }
  function para4(document2, text) {
    const p = document2.createElement("p");
    p.textContent = text;
    return p;
  }
  function linkPara(document2, href, text, primary) {
    const p = document2.createElement("p");
    const a = document2.createElement("a");
    a.href = absoluteUrl9(document2, href);
    a.textContent = text;
    if (primary) {
      const strong = document2.createElement("strong");
      strong.append(a);
      p.append(strong);
    } else {
      p.append(a);
    }
    return p;
  }
  function heading(document2, level, text, href) {
    const h = document2.createElement(level);
    if (href) {
      const a = document2.createElement("a");
      a.href = absoluteUrl9(document2, href);
      a.textContent = text;
      h.append(a);
    } else {
      h.textContent = text;
    }
    return h;
  }
  function inlinePara2(document2, source) {
    const p = document2.createElement("p");
    const walk = (node, target) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
          return;
        }
        if (n.nodeType !== 1 || n.matches(SKIP) || n.matches("button")) return;
        if (n.matches("br")) {
          target.append(document2.createElement("br"));
        } else if (n.matches("a[href]")) {
          const text = textOf(n);
          if (!text) return;
          const a = document2.createElement("a");
          a.href = absoluteUrl9(document2, n.getAttribute("href"));
          a.textContent = text;
          target.append(a);
        } else {
          walk(n, target);
        }
      });
    };
    walk(source, p);
    p.innerHTML = p.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return p;
  }
  function featureList(document2, texts) {
    const items = texts.map(clean10).filter(Boolean);
    if (!items.length) return null;
    const ul = document2.createElement("ul");
    items.forEach((t) => {
      const li = document2.createElement("li");
      li.textContent = t;
      ul.append(li);
    });
    return ul;
  }
  function suggestionCard(document2, li) {
    const body = [];
    const badge = textOf(find(li, ".card-badge"));
    if (badge) body.push(para4(document2, badge));
    const titleEl = find(li, ".card__heading h1, .card__heading h2, .card__heading h3, .card__heading h4") || find(li, ".card__heading");
    const title = textOf(titleEl);
    if (title) {
      const link = titleEl.closest("a[href]");
      body.push(heading(document2, "h3", title, link && link.getAttribute("href")));
    }
    const label = textOf(find(li, ".card__badge"));
    if (label) body.push(para4(document2, label));
    const tagline = textOf(find(li, ".offer__head"));
    if (tagline) body.push(heading(document2, "h4", tagline));
    const offer = find(li, ".offer__text p") || find(li, ".offer__text");
    if (offer) {
      const list = featureList(document2, textOf(offer).split("|"));
      if (list) body.push(list);
    }
    findAll(li, ".cta__btn a[href]").filter((a) => textOf(a) && a.getAttribute("href") !== "#").forEach((a, i) => body.push(linkPara(document2, a.getAttribute("href"), textOf(a), i === 0)));
    const img = find(li, ".card__item img") || find(li, "img");
    const image = img ? makeImage(document2, img.getAttribute("src"), img.getAttribute("alt")) : "";
    return { image, body };
  }
  function depositCard(document2, li) {
    const body = [];
    const titleEl = find(li, ".dep-subproducts__topheading h1, .dep-subproducts__topheading h2, .dep-subproducts__topheading h3") || find(li, ".dep-subproducts__topheading");
    const title = textOf(titleEl);
    if (title) {
      const link = titleEl.closest("a[href]");
      body.push(heading(document2, "h3", title, link && link.getAttribute("href")));
    }
    const label = textOf(find(li, ".tag-lable p") || find(li, ".tag-lable span"));
    if (label) body.push(para4(document2, label));
    const tagline = textOf(find(li, ".dep-subproducts__title"));
    if (tagline) body.push(heading(document2, "h4", tagline));
    const list = featureList(document2, findAll(li, ".dep-subproducts__list li").map(textOf));
    if (list) body.push(list);
    findAll(li, ".dep-subproducts__link a[href]").filter((a) => textOf(a) && a.getAttribute("href") !== "#").forEach((a) => body.push(linkPara(document2, a.getAttribute("href"), textOf(a), false)));
    const img = find(li, ".dep-subproducts__img img");
    const image = img ? makeImage(document2, img.getAttribute("src"), img.getAttribute("alt")) : "";
    return { image, body };
  }
  function viewAllRow(document2, element) {
    const widget = element.closest(".card-suggestion-widget, .discover-product-deposits");
    if (!widget) return null;
    widget.querySelectorAll(".navigatesec").forEach((el) => el.remove());
    const strip = [...widget.querySelectorAll(".view__all")].find((v) => !element.contains(v));
    if (!strip) return null;
    const content = [];
    const parts = [...strip.querySelectorAll(".cta__btn")];
    (parts.length ? parts : [strip]).forEach((part) => {
      if (textOf(part)) content.push(inlinePara2(document2, part));
    });
    strip.remove();
    return content.length ? ["View all", content] : null;
  }
  function catalogueRows(document2, element) {
    const content = element.querySelector(".tab__content");
    const panels = content ? [...content.children].filter((p) => p.tagName === "DIV") : [];
    const buttons = [...element.querySelectorAll(".tabs__list button[aria-controls]")].filter((b) => !b.matches(".clear-all") && b.getAttribute("aria-controls") !== (element.querySelector(".tabs__list") || {}).id);
    const labelOf = (panel, i) => {
      const button = buttons.find((b) => b.getAttribute("aria-controls") === panel.id) || buttons[i];
      return button ? textOf(button) : "";
    };
    const cards = /* @__PURE__ */ new Map();
    (panels.length ? panels : [element]).forEach((panel, pi) => {
      const label = panels.length ? labelOf(panel, pi) : "";
      panel.querySelectorAll(".credit-card__list-item").forEach((item) => {
        const link = item.querySelector("a[href]");
        const href = link ? link.getAttribute("href") : "";
        const key = href || textOf(item);
        if (!key) return;
        if (!cards.has(key)) cards.set(key, { item, href, categories: [] });
        const card = cards.get(key);
        if (label && !/^all$/i.test(label) && !card.categories.includes(label)) card.categories.push(label);
      });
    });
    const rows = [];
    cards.forEach(({ item, href, categories }) => {
      const body = [];
      const name = textOf(item.querySelector(".credit-card__name p") || item.querySelector(".credit-card__name"));
      if (name) body.push(heading(document2, "h3", name, href));
      const taglineEl = item.querySelector(".credit-card__title p") || item.querySelector(".credit-card__title");
      if (taglineEl && textOf(taglineEl)) body.push(inlinePara2(document2, taglineEl));
      const cta = [...item.querySelectorAll(".action-container a[href]")].find((a) => textOf(a));
      if (cta) body.push(linkPara(document2, cta.getAttribute("href"), textOf(cta), false));
      let image = "";
      const img = item.querySelector(".credit-card__img img") || item.querySelector("img");
      if (img) {
        image = makeImage(document2, img.getAttribute("src"), img.getAttribute("alt"));
      } else {
        const bg = item.querySelector("[data-img-desk]");
        if (bg) image = makeImage(document2, bg.getAttribute("data-img-desk"), "");
      }
      if (!body.length && href) {
        const slug = href.split(/[?#]/)[0].replace(/\/$/, "").split("/").pop() || "offers";
        const text = slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        body.push(linkPara(document2, href, text, false));
      }
      if (!body.length && !image) return;
      rows.push([image, body.length ? body : "", categories.join(", ")]);
    });
    return rows;
  }
  function parse10(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    if (element.matches(".credit-card") || element.querySelector(".credit-card__list-item")) {
      const cells2 = catalogueRows(document2, element);
      if (!cells2.length) return;
      const block2 = WebImporter.Blocks.createBlock(document2, { name: "Cards Product (catalogue)", cells: cells2 });
      element.replaceWith(block2);
      return;
    }
    const deposits = element.matches(".dep-subproducts__wrapper") || !!element.querySelector(".dep-subproducts__item");
    let items = deposits ? [...element.querySelectorAll(".dep-subproducts__item")] : [...element.querySelectorAll(".card__list-item")];
    if (!items.length) items = [...element.querySelectorAll(".swiper-slide")];
    items = items.filter((li) => !li.matches(".swiper-slide-duplicate"));
    const cells = [];
    items.forEach((li) => {
      const { image, body } = deposits ? depositCard(document2, li) : suggestionCard(document2, li);
      if (!body.length && !image) return;
      cells.push([image || "", body.length ? body : ""]);
    });
    if (!cells.length) return;
    const viewAll = viewAllRow(document2, element);
    if (viewAll) cells.push(viewAll);
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Product", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/steps.js
  function absoluteUrl10(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean11(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function copyInline6(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1 || n.matches("script, style, button, .sr-only")) return;
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteUrl10(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline6(document2, n, el);
        if (clean11(el.textContent)) target.append(el);
      } else {
        copyInline6(document2, n, target);
      }
    });
  }
  function trimParagraph(p) {
    p.innerHTML = p.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return p;
  }
  function stepContent(document2, li) {
    const source = li.querySelector(".steps-text") || li;
    const blocks = [...source.children].filter((c) => c.matches("p, div"));
    const paras = [];
    if (blocks.length) {
      blocks.forEach((b) => {
        const p = document2.createElement("p");
        copyInline6(document2, b, p);
        if (clean11(p.textContent)) paras.push(trimParagraph(p));
      });
    } else {
      const p = document2.createElement("p");
      copyInline6(document2, source, p);
      if (clean11(p.textContent)) paras.push(trimParagraph(p));
    }
    return paras;
  }
  function stepperRows(document2, stepper) {
    const rows = [];
    let items = [...stepper.querySelectorAll(".steps .ul-list > .li-list")];
    if (!items.length) items = [...stepper.querySelectorAll(".li-list")];
    if (!items.length) items = [...stepper.querySelectorAll(".steps li")];
    items.forEach((li) => {
      const content = stepContent(document2, li);
      if (content.length) rows.push([content]);
    });
    const img = stepper.querySelector(".steps-tp-a__media-section img");
    if (img && img.getAttribute("src")) {
      const image = document2.createElement("img");
      image.src = absoluteUrl10(document2, img.getAttribute("src"));
      image.alt = clean11(img.getAttribute("alt"));
      rows.push([image]);
    }
    const ctas = [...stepper.querySelectorAll(".steps-tp-apply__button a[href]")].filter((a) => clean11(a.textContent) && a.getAttribute("href") !== "#");
    if (ctas.length) {
      const content = ctas.map((link) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl10(document2, link.getAttribute("href"));
        a.textContent = clean11(link.textContent);
        p.append(a);
        return p;
      });
      rows.push([content]);
    }
    return rows;
  }
  function findTabWidget(element) {
    const widget = element.closest(".tabs-small");
    if (!widget) return null;
    const list = [...widget.querySelectorAll(".tabs__list")].find((l) => l.closest(".tabs-small") === widget);
    const content = [...widget.querySelectorAll(".tab__content")].find((c) => c.closest(".tabs-small") === widget);
    if (!list || !content || !content.contains(element)) return null;
    const buttons = [...list.querySelectorAll('button, [role="tab"]')];
    if (buttons.length < 2) return null;
    const panels = [...content.children].filter((p) => p.tagName === "DIV");
    const used = /* @__PURE__ */ new Set();
    const tabs = buttons.map((button, i) => {
      const id = button.getAttribute("aria-controls");
      let panel = id && panels.find((p) => p.id === id) || null;
      if (!panel && button.id && button.id.endsWith("-tab")) {
        const panelId = button.id.replace(/-tab$/, "-tabpanel");
        panel = panels.find((p) => p.id === panelId) || null;
      }
      if (!panel) panel = panels[i] || null;
      if (!panel || used.has(panel)) return null;
      used.add(panel);
      return { label: clean11(button.textContent), panel };
    }).filter(Boolean);
    return tabs.length >= 2 ? { widget, tabs } : null;
  }
  function parse11(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const tabWidget = findTabWidget(element);
    if (tabWidget) {
      const cells2 = [];
      tabWidget.tabs.forEach(({ label, panel }) => {
        const rows = [...panel.querySelectorAll(".steps-tp-apply")].filter((s) => !s.parentElement.closest(".steps-tp-apply")).flatMap((s) => stepperRows(document2, s));
        if (!label || !rows.length) return;
        cells2.push(["Tab", label], ...rows);
      });
      if (!cells2.length) return;
      const block2 = WebImporter.Blocks.createBlock(document2, { name: "Steps", cells: cells2 });
      tabWidget.widget.replaceWith(block2);
      return;
    }
    const cells = stepperRows(document2, element);
    if (!cells.length) return;
    const heading2 = element.querySelector(".cmp__heading");
    const block = WebImporter.Blocks.createBlock(document2, { name: "Steps", cells });
    if (heading2) element.before(heading2);
    element.replaceWith(block);
  }

  // tools/importer/parsers/calculator-fd.js
  function absoluteUrl11(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean12(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var notMobile = (el) => !el.closest(".show-only-mobile");
  function textOf2(el) {
    if (!el) return "";
    const copy = el.cloneNode(true);
    copy.querySelectorAll(".show-only-mobile, .sr-only, script, style").forEach((n) => n.remove());
    return clean12(copy.textContent);
  }
  function amountOf(value) {
    const m = clean12(value).replace(/[₹,\s]/g, "").match(/^(\d+(?:\.\d+)?)(k|l|lac|lakh|cr|crore)?$/i);
    if (!m) return "";
    const n = parseFloat(m[1]);
    const unit = (m[2] || "").toLowerCase();
    const mult = unit === "k" ? 1e3 : unit.startsWith("l") ? 1e5 : unit.startsWith("c") ? 1e7 : 1;
    return String(Math.round(n * mult));
  }
  function slabOf(text) {
    return clean12(text).replace(/^for\s+(a\s+)?tenure\s+of\s*/i, "").replace(/(\d+)\s*(years?|yrs?|y)\b/gi, "$1Y").replace(/(\d+)\s*(months?|mths?|m)\b/gi, "$1M").replace(/(\d+)\s*(days?|d)\b/gi, "$1D").replace(/\s*(?:-|–|to)\s*/gi, " to ").replace(/\s+/g, " ").trim();
  }
  var FD_RATE_FALLBACKS = {
    "non-callable fd": { "2Y 1D to 3Y": "7.05", "3Y 1D to 5Y": "7.20", "5Y 1D to 10Y": "7.10" }
  };
  function rateOf(text) {
    const m = clean12(text).match(/(\d+(?:\.\d+)?)\s*%?/);
    return m ? m[1] : "";
  }
  function paragraphs(document2, texts) {
    return texts.map((t) => {
      const p = document2.createElement("p");
      p.textContent = t;
      return p;
    });
  }
  function copyRich(document2, source) {
    const el = document2.createElement(source.tagName === "UL" || source.tagName === "OL" ? source.tagName.toLowerCase() : "p");
    const walk = (node, target) => {
      node.childNodes.forEach((n) => {
        if (n.nodeType === 3) {
          target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
          return;
        }
        if (n.nodeType !== 1 || n.matches(".show-only-mobile, .sr-only, script, style")) return;
        if (n.matches("br")) {
          target.append(document2.createElement("br"));
          return;
        }
        let child = null;
        if (n.matches("li")) child = document2.createElement("li");
        else if (n.matches("a[href]")) {
          child = document2.createElement("a");
          child.href = absoluteUrl11(document2, n.getAttribute("href"));
        } else if (n.matches("strong, b")) child = document2.createElement("strong");
        else if (n.matches("em, i")) child = document2.createElement("em");
        if (child) {
          walk(n, child);
          if (clean12(child.textContent)) target.append(child);
        } else {
          walk(n, target);
        }
      });
    };
    walk(source, el);
    return el;
  }
  function dedupeLabel(text) {
    const half = text.length / 2;
    if (text.length > 1 && text.length % 2 === 0 && text.slice(0, half) === text.slice(half)) {
      return text.slice(0, half).trim();
    }
    const m = text.match(/^(\d+)\s*([A-Za-z]+)\s*(\d+)([A-Za-z])$/);
    if (m && m[1] === m[3] && m[2][0].toUpperCase() === m[4].toUpperCase()) return `${m[1]} ${m[2]}`;
    return text;
  }
  function optionLabels(list) {
    const labels = [];
    [...list.querySelectorAll("li")].forEach((li) => {
      const label = [...li.querySelectorAll("label")].find(notMobile) || li;
      const text = dedupeLabel(textOf2(label));
      if (text && !labels.includes(text)) labels.push(text);
    });
    return labels;
  }
  function parse12(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const savings = element.matches(".savings_calc") || !!element.closest(".savings-account-calculator");
    const cells = [];
    const headingEl = element.querySelector(".cmp__heading h1, .cmp__heading h2, .cmp__heading h3, h2");
    if (headingEl && textOf2(headingEl)) {
      const h2 = document2.createElement("h2");
      h2.textContent = textOf2(headingEl);
      cells.push([h2]);
    }
    cells.push([savings ? "savings-account" : "fixed-deposit"]);
    const customerList = element.querySelector(".CustomerType ul, .citizenBtnContainer ul");
    if (customerList) {
      const labels = optionLabels(customerList);
      if (labels.length) cells.push(["Customer", ...labels]);
    }
    const slider = element.querySelector(".range__slider");
    if (slider) {
      const label = textOf2(slider.querySelector(".range__slider_range-title")) || "Amount";
      const textInput = slider.querySelector('input.range__slider-value, input[type="text"]');
      const range = slider.querySelector('input[type="range"]');
      const ticks = [...slider.querySelectorAll(".line-container .point")].map((b) => amountOf(b.getAttribute("aria-label") || b.textContent)).filter(Boolean);
      let value = amountOf(textInput ? textInput.getAttribute("value") || textInput.value : "");
      let min = ticks[0] || "";
      let max = ticks[ticks.length - 1] || "";
      let step = "";
      if (range) {
        const rMin = parseFloat(range.getAttribute("min"));
        const rMax = parseFloat(range.getAttribute("max"));
        if (rMax > 1e3) {
          min = String(rMin);
          max = String(rMax);
          step = range.getAttribute("step") || "";
          if (!value) value = range.getAttribute("value") || "";
        }
      }
      if (value || min || max) cells.push([label, value, min, max, step]);
      const points = [...slider.querySelectorAll(".line-container .point")].map((b) => {
        const tickLabel2 = clean12(b.getAttribute("aria-label") || b.textContent);
        const x = parseFloat(b.getAttribute("data-x"));
        const left = parseFloat(b.style && b.style.left);
        return { label: tickLabel2, value: Number.isNaN(x) ? parseAmount(tickLabel2) : x, left: Number.isNaN(left) ? null : left };
      }).filter((t) => t.label && !Number.isNaN(t.value));
      const lo = parseFloat(min);
      const hi = parseFloat(max);
      const tickCells = points.length >= 2 && hi > lo ? tickRowCells(points, { min: lo, max: hi, format: "currency", always: true }) : null;
      if (tickCells) cells.push(["Amount ticks", ...tickCells]);
    }
    const wordsSpan = element.querySelector("#rangesliderval-span");
    if (wordsSpan && wordsSpan.hasAttribute("data-value")) cells.push(["Amount in words", "yes"]);
    const presets = [...element.querySelectorAll(".amout-btn-list button, .amount-buttons-wrapper button")].map(textOf2).filter(Boolean);
    if (presets.length) cells.push(["Amount presets", ...presets]);
    const payout = element.querySelector(".get__loan--duration .durationBtn ul, .durationBtn ul");
    if (payout) {
      const label = textOf2(element.querySelector(".get__loan--duration .tabs--duration-text")) || "Interest Payout";
      const labels = optionLabels(payout);
      if (labels.length) cells.push([label, ...labels]);
    }
    const diary = element.querySelector(".diary-section .duration-wrapper");
    if (diary) {
      const label = textOf2(diary.querySelector(".diary-label")) || "Deposit Tenure";
      const val = (sel) => {
        const input = diary.querySelector(sel);
        return input ? clean12(input.getAttribute("value") || input.value) || "0" : "0";
      };
      cells.push([label, val('input[name="years"]'), val('input[name="months"]'), val('input[name="days"]')]);
    } else {
      const dropdowns = element.querySelector(".duration-dropdown");
      if (dropdowns) {
        const label = textOf2(element.querySelector(".interest-rate__duration-elm .tabs--duration-text")) || textOf2(dropdowns.parentElement.querySelector(".tabs--duration-text")) || "Duration";
        const sel = (name) => {
          const s = dropdowns.querySelector(`select[name="${name}"]`);
          if (!s) return 0;
          const selected = s.querySelector("option[selected]");
          return parseInt((selected || s).value || "0", 10) || 0;
        };
        let years = sel("year");
        const months = sel("month");
        const days = sel("days");
        if (!years && !months && !days) years = 1;
        cells.push([label, String(years), String(months), String(days)]);
      }
    }
    const calendar = element.querySelector(".calender-wrapper");
    if (calendar) {
      cells.push(["Maturity date", textOf2(calendar.querySelector(".diary-label")) || "FD maturity date"]);
    }
    const customers = customerList ? optionLabels(customerList) : [];
    const others = customers.slice(1).map((label) => FD_RATE_FALLBACKS[label.toLowerCase()] || null);
    const perCustomer = others.some(Boolean);
    const slabs = [...element.querySelectorAll(".best-rate_card li")];
    slabs.forEach((li) => {
      const rate = rateOf(textOf2(li.querySelector(".card-interest-rate_title")));
      const slab = slabOf(textOf2(li.querySelector(".card-interest-rate_description")));
      if (!rate || !slab) return;
      const highest = /highest/i.test(textOf2(li.querySelector(".card-interest_badge")));
      if (perCustomer) {
        cells.push(["Rate", slab, rate, ...others.map((rates) => rates && rates[slab] || ""), ...highest ? ["Highest"] : []]);
        return;
      }
      cells.push(highest ? ["Rate", slab, rate, "", "Highest"] : ["Rate", slab, rate]);
    });
    if (!slabs.length) {
      const rateEl = element.querySelector(".interest-rate-div .get__loan-interest");
      const rate = rateOf(textOf2(rateEl));
      if (rate) cells.push(["Rate", "all", rate]);
    }
    const resultLabels = [];
    const addLabel = (t) => {
      const label = clean12(t).replace(/\s*:\s*$/, "");
      if (label && !resultLabels.includes(label)) resultLabels.push(label);
    };
    const banner = element.querySelector(".nav__banner, .get__loan-banner") || element;
    banner.querySelectorAll(".maturity-label, .result-label, .text__input_interest-text").forEach((el) => addLabel(textOf2(el)));
    if (resultLabels.length) cells.push([paragraphs(document2, resultLabels)]);
    const notes = [...banner.querySelectorAll(".note-items .note-item")].map(textOf2).filter(Boolean);
    if (notes.length) cells.push([paragraphs(document2, notes)]);
    const ctas = [...banner.querySelectorAll(".button a[href], .fd-cta-btn a[href]")].filter((a, i, arr) => arr.indexOf(a) === i && textOf2(a) && a.getAttribute("href") !== "#");
    if (ctas.length) {
      cells.push([ctas.map((link) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl11(document2, link.getAttribute("href"));
        a.textContent = textOf2(link);
        p.append(a);
        return p;
      })]);
    }
    const disclaimer = element.querySelector(".disclaimer-text");
    if (disclaimer) {
      let pending = null;
      [...disclaimer.children].forEach((child) => {
        if (!textOf2(child)) return;
        const copy = copyRich(document2, child);
        if (child.matches("p") && /:\s*$/.test(textOf2(child)) && textOf2(child).length < 40) {
          pending = copy;
          return;
        }
        cells.push([pending ? [pending, copy] : copy]);
        pending = null;
      });
      if (pending) cells.push([pending]);
    }
    const block = WebImporter.Blocks.createBlock(document2, { name: "Calculator Fd", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/promo-poster.js
  function absoluteUrl12(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean13(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function copyImage(document2, img) {
    const out = document2.createElement("img");
    out.src = absoluteUrl12(document2, img.getAttribute("src"));
    out.alt = clean13(img.getAttribute("alt"));
    return out;
  }
  function copyInline7(document2, source, target) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1 || n.matches(".sr-only, script, style, button")) return;
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteUrl12(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline7(document2, n, el);
        if (clean13(el.textContent)) target.append(el);
      } else {
        copyInline7(document2, n, target);
      }
    });
    target.innerHTML = target.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return target;
  }
  function parse13(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const cells = [];
    const headingParts = [...element.querySelectorAll(".poster-heading h1, .poster-heading h2, .poster-heading h3")].filter((h) => clean13(h.textContent));
    if (!headingParts.length) {
      const fallback = element.querySelector(".poster-heading, h1, h2, h3");
      if (fallback && clean13(fallback.textContent)) headingParts.push(fallback);
    }
    if (headingParts.length) {
      const h2 = document2.createElement("h2");
      headingParts.forEach((part, i) => {
        if (i) h2.append(document2.createElement("br"));
        h2.append(...copyInline7(document2, part, document2.createElement("span")).childNodes);
      });
      cells.push([h2]);
    }
    const texts = [...element.querySelectorAll(".poster-text p")];
    const textParas = (texts.length ? texts : [...element.querySelectorAll(".poster-text")]).map((p) => copyInline7(document2, p, document2.createElement("p"))).filter((p) => clean13(p.textContent));
    if (textParas.length) cells.push([textParas]);
    const qr = [...element.querySelectorAll(".poster__icons img, :scope > img")].filter((img) => !img.closest("a") && img.getAttribute("src"));
    const badges = [...element.querySelectorAll(".poster__icons a[href]")].filter((a) => a.querySelector("img")).map((link) => {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl12(document2, link.getAttribute("href"));
      a.append(copyImage(document2, link.querySelector("img")));
      p.append(a);
      return p;
    });
    if (qr.length || badges.length) {
      cells.push([qr.length ? copyImage(document2, qr[0]) : "", badges.length ? badges : ""]);
    }
    const countries = [...element.querySelectorAll(".poster-list a[href]")].filter((a) => a.querySelector("img")).map((link) => {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl12(document2, link.getAttribute("href"));
      const flag = copyImage(document2, link.querySelector("img"));
      flag.alt = clean13(link.textContent) || flag.alt;
      a.append(flag);
      p.append(a);
      return p;
    });
    const globe = element.querySelector(".poster__image img");
    if (countries.length || globe && globe.getAttribute("src")) {
      cells.push([globe && globe.getAttribute("src") ? copyImage(document2, globe) : "", countries.length ? countries : ""]);
    }
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Promo Poster", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-redirect.js
  function absoluteUrl13(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean14(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var HEADING2 = /^H[1-6]$/;
  function textNodes(document2, wrapper, asTitle) {
    if (!wrapper) return [];
    const parts = [...wrapper.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, h4, h5, h6, p") && clean14(el.textContent));
    if (!parts.length && clean14(wrapper.textContent)) {
      const p = document2.createElement("p");
      p.textContent = clean14(wrapper.textContent);
      return [p];
    }
    return parts.map((el, i) => {
      if (HEADING2.test(el.tagName)) {
        const h = document2.createElement(el.tagName.toLowerCase());
        h.textContent = clean14(el.textContent);
        return h;
      }
      const p = document2.createElement("p");
      if (asTitle && i === 0) {
        const strong = document2.createElement("strong");
        strong.textContent = clean14(el.textContent);
        p.append(strong);
      } else {
        p.textContent = clean14(el.textContent);
      }
      return p;
    });
  }
  var JOURNEY_LINKS = {
    "product-journey/deposit": "https://www.icici.bank.in/personal-banking/deposits"
  };
  function journeyLink(button) {
    const type = button && button.getAttribute("data-journey-type") || "";
    const key = Object.keys(JOURNEY_LINKS).find((k) => type.endsWith(k));
    return key ? JOURNEY_LINKS[key] : "";
  }
  function tileRow(document2, element) {
    const wrapLink = element.closest("a[href]");
    const wrapButton = wrapLink ? null : element.closest("button.redirection__btn");
    const journey = !element.querySelector("a[href]") ? journeyLink(wrapButton) : "";
    const link = wrapLink || element.querySelector("a[href]");
    const body = [
      ...textNodes(document2, element.querySelector(".redirection__heading"), true),
      ...textNodes(document2, element.querySelector(".redirection__text"), false)
    ];
    if (!body.length) return null;
    const href = link && link.getAttribute("href") !== "#" ? absoluteUrl13(document2, link.getAttribute("href")) : journey;
    if (href) {
      const a = document2.createElement("a");
      a.href = href;
      if (HEADING2.test(body[0].tagName)) {
        a.textContent = body[0].textContent;
        body[0].replaceChildren(a);
      } else {
        const p = document2.createElement("p");
        a.textContent = clean14(body[0].textContent);
        p.append(a);
        body.push(p);
      }
    }
    const wrapper = wrapLink || (journey ? wrapButton : null);
    const target = wrapper && wrapper.querySelectorAll(".redirection").length === 1 ? wrapper : element;
    return { body, target };
  }
  var has = (el, cls) => el.matches(cls) || !!el.querySelector(cls);
  var lookOf = (el) => {
    if (has(el, ".redirection__dark--help")) return "dark";
    return has(el, ".redirection__orange") ? "orange" : "";
  };
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function contactRow(document2, element) {
    const body = textNodes(document2, element.querySelector(".redirection__heading"), true);
    if (!body.length) return null;
    element.querySelectorAll(".dark__head__small").forEach((labelEl) => {
      const label = clean14(labelEl.textContent);
      const item = labelEl.parentElement;
      const source = item && item.querySelector("a");
      if (label) {
        const p2 = document2.createElement("p");
        p2.textContent = label;
        body.push(p2);
      }
      const text = clean14(source && source.textContent);
      if (!text) return;
      const a = document2.createElement("a");
      const href = source.getAttribute("href");
      if (href && href !== "#") a.href = absoluteUrl13(document2, href);
      else if (EMAIL.test(text)) a.href = `mailto:${text}`;
      a.textContent = text;
      const p = document2.createElement("p");
      if (source.matches(".button-cta")) {
        const strong = document2.createElement("strong");
        strong.append(a);
        p.append(strong);
      } else {
        p.append(a);
      }
      body.push(p);
    });
    return { body, target: element };
  }
  function parse14(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const group = element.closest(".redirections");
    const look = lookOf(element);
    const tiles = group ? [...group.querySelectorAll(".redirection")].filter((t) => t.isConnected && !t.closest("table") && lookOf(t) === look) : [element];
    if (!tiles.includes(element)) tiles.unshift(element);
    const rows = tiles.map((t) => look === "dark" ? contactRow(document2, t) : tileRow(document2, t)).filter(Boolean);
    if (!rows.length) return;
    const name = look ? `Cards Redirect (${look})` : "Cards Redirect";
    const block = WebImporter.Blocks.createBlock(document2, { name, cells: rows.map(({ body }) => [body]) });
    rows[0].target.replaceWith(block);
    rows.slice(1).forEach(({ target }) => target.remove());
  }

  // tools/importer/parsers/ticker-logos.js
  function absoluteUrl14(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean15(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var BRANDS = {
    yatra: "Yatra",
    uspa: "U.S. Polo Assn.",
    "flying-machine": "Flying Machine",
    myntra: "Myntra",
    easemytrip: "EaseMyTrip",
    arrow: "Arrow"
  };
  function brandFromSrc(src) {
    const file = (src || "").split(/[?#]/)[0].split("/").pop() || "";
    const key = file.replace(/\.[a-z0-9]+$/i, "").toLowerCase();
    if (!key) return "";
    if (BRANDS[key]) return BRANDS[key];
    return key.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  function parse15(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const tracks = [...element.querySelectorAll("ul.marquee__items")];
    const track = tracks.find((ul) => ul.getAttribute("aria-hidden") !== "true") || tracks[0];
    if (!track) return;
    const cells = [];
    [...track.children].filter((li) => li.tagName === "LI").forEach((li) => {
      const imgs = [...li.querySelectorAll("img")].filter((img2) => img2.getAttribute("src"));
      const src = imgs.find((img2) => !img2.matches(".show-only-mobile")) || imgs[0];
      if (!src) return;
      const img = document2.createElement("img");
      img.src = absoluteUrl14(document2, src.getAttribute("src"));
      img.alt = clean15(src.getAttribute("alt")) || brandFromSrc(src.getAttribute("src"));
      const link = li.querySelector("a[href]");
      if (link) {
        const a = document2.createElement("a");
        a.href = absoluteUrl14(document2, link.getAttribute("href"));
        a.append(img);
        cells.push([a]);
      } else {
        cells.push([img]);
      }
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Ticker Logos", cells });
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
    return clean16(el.textContent) !== "" || !!el.querySelector("img, picture, video, iframe, table");
  }
  function isEmpty(el) {
    if (el.textContent.replace(/ /g, " ").trim() !== "") return false;
    return !el.querySelector("img, picture, video, iframe, input, select, textarea");
  }
  function clean16(text) {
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
      const label = clean16(titleEl && titleEl.textContent) || clean16(input && input.getAttribute("aria-label"));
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
        return dedupeOptionLabel(clean16((label || li.querySelector("button") || li).textContent));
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
      const text = clean16(paras[0].textContent);
      if (!text || text.length > 120 || text !== clean16(wrap.textContent)) return;
      const h2 = document2.createElement("h2");
      h2.textContent = text;
      paras[0].replaceWith(h2);
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (h.closest("table")) return;
      const only = h.children.length === 1 ? h.children[0] : null;
      if (only && only.matches("b, strong") && clean16(only.textContent) === clean16(h.textContent)) {
        only.replaceWith(...only.childNodes);
      }
    });
  }
  var SMALL_TITLE = ".h4, .h5, .h6";
  function demoteSmallRteTitles(root, document2) {
    root.querySelectorAll(".text-rte h2").forEach((h) => {
      if (!clean16(h.textContent) || !h.querySelector(SMALL_TITLE) || h.querySelector(".h1, .h2, .h3")) return;
      const rest = h.cloneNode(true);
      rest.querySelectorAll(SMALL_TITLE).forEach((span) => span.remove());
      if (clean16(rest.textContent)) return;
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
      const text = clean16(el.textContent);
      const desktop = [...parent.querySelectorAll(DESKTOP_COPY)].some((d) => !el.contains(d) && (classes.some((c) => d.classList.contains(c)) || text && clean16(d.textContent) === text));
      const forId = el.matches("label") && el.getAttribute("for");
      const desktopLabel = forId && [...parent.querySelectorAll("label")].some((l) => l !== el && l.getAttribute("for") === forId && !l.classList.contains("show-only-mobile"));
      if (desktop || desktopLabel) el.remove();
    });
  }
  function removeSrOnly(root) {
    root.querySelectorAll(".sr-only").forEach((el) => {
      const link = el.closest("a");
      if (link) {
        const rest = clean16(link.textContent.replace(el.textContent, ""));
        const altImg = [...link.querySelectorAll("img")].some((img) => clean16(img.getAttribute("alt")));
        if (!rest && !altImg && clean16(el.textContent)) {
          el.replaceWith(...el.childNodes);
          return;
        }
      }
      el.remove();
    });
  }
  function removeEmptyLeftovers(root) {
    root.querySelectorAll(".card__heading-valid").forEach((el) => {
      if (/^valid\s+till\s*:?\s*$/i.test(clean16(el.textContent))) el.remove();
    });
    root.querySelectorAll('a[href="#"]').forEach((a) => {
      if (!clean16(a.textContent) && !a.querySelector("img, picture, svg")) a.remove();
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (!clean16(h.textContent) && !h.querySelector("img, picture")) h.remove();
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
      if (url.origin !== LOCATOR_ORIGIN || !clean16(a.textContent) || clean16(p.textContent) !== clean16(a.textContent)) return;
      url.searchParams.delete("ITM");
      a.setAttribute("href", url.href.replace(/\?$/, ""));
      if (a.closest("strong, b")) return;
      const strong = document2.createElement("strong");
      a.replaceWith(strong);
      strong.append(a);
    });
  }
  function flattenLeftoverTabs(root, document2) {
    const isTabTable = (t) => [...t.rows].some((r) => r.cells[0] && /^tab$/i.test(clean16(r.cells[0].textContent)));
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
        const label = clean16(btn.textContent);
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
  var SKIP2 = "header, footer, script, style, noscript, link, meta, template, hr, .experiencefragment, .anchoring-navigation";
  var HEADINGS2 = "h1, h2, h3, h4, h5, h6";
  function clean17(text) {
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
    return !!strip && [...strip.querySelectorAll(HEADINGS2)].filter((h) => clean17(h.textContent)).length >= 2;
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
        const label = button ? clean17(button.textContent) : "";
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
      const label = button ? clean17(button.textContent) : "";
      return { panel, label };
    });
    return { list, tabs };
  }
  function findComponents(root) {
    const start = root.querySelector(".root") || root;
    const out = [];
    const walk = (parent) => {
      [...parent.children].forEach((child) => {
        if (child.matches(SKIP2) || child.closest("header, footer")) return;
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
    const headings = el.querySelectorAll(HEADINGS2);
    return headings.length === 1 && clean17(headings[0].textContent) !== "" && clean17(headings[0].textContent) === clean17(el.textContent);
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

  // tools/importer/import-personal-banking.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-split": parse,
    "cards-checklist": parse2,
    "calculator-edu-loan": parse3,
    "cards-feature": parse4,
    "faq-list": parse5,
    "cards-links": parse6,
    "cards-carousel": parse7,
    "quote-review": parse8,
    "calculator-loan-emi": parse9,
    "cards-product": parse10,
    steps: parse11,
    "calculator-fd": parse12,
    "promo-poster": parse13,
    "cards-redirect": parse14,
    "ticker-logos": parse15
  };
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
  var import_personal_banking_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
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
  return __toCommonJS(import_personal_banking_exports);
})();
