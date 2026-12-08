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

  // tools/importer/import-fixed-deposit.js
  var import_fixed_deposit_exports = {};
  __export(import_fixed_deposit_exports, {
    default: () => import_fixed_deposit_default
  });

  // tools/importer/parsers/cards-checklist.js
  function absoluteUrl(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean(text) {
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
        el.href = absoluteUrl(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline(document2, n, el);
        if (clean(el.textContent)) target.append(el);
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
    const heading = item.querySelector(".whygetitfromus__heading");
    const title = clean(heading && heading.textContent);
    if (title) {
      const h3 = document2.createElement("h3");
      h3.textContent = title;
      content.push(h3);
    }
    const body = item.querySelector(".whygetitfromus__body");
    if (body) {
      const paras = [...body.querySelectorAll("p")].filter((p) => clean(p.textContent));
      (paras.length ? paras : [body]).forEach((p) => {
        const np = inlinePara(document2, p);
        if (clean(np.textContent)) content.push(np);
      });
    }
    item.querySelectorAll(".whygetitfromus__item-link a[href]").forEach((link) => {
      const text = clean(link.textContent);
      if (!text) return;
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl(document2, link.getAttribute("href"));
      a.textContent = text;
      p.append(a);
      content.push(p);
    });
    return content.length ? [content] : null;
  }
  function listItem(document2, item) {
    if (item.matches(".whygetitfromus__item")) return titledItem(document2, item);
    const textEl = item.querySelector(".product-redirection-checkbox-text, p") || item;
    if (!clean(textEl.textContent)) return null;
    const content = [];
    const icon = item.querySelector("img");
    if (icon && icon.getAttribute("src")) {
      const img = document2.createElement("img");
      img.src = absoluteUrl(document2, icon.getAttribute("src"));
      img.alt = clean(icon.getAttribute("alt"));
      content.push(img);
    }
    const p = inlinePara(document2, textEl);
    const wrap = !p.querySelector("a") && (item.querySelector("a[href]") || item.closest("a[href]"));
    if (wrap && clean(wrap.textContent) === clean(textEl.textContent)) {
      const a = document2.createElement("a");
      a.href = absoluteUrl(document2, wrap.getAttribute("href"));
      a.textContent = clean(textEl.textContent);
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
      if (!clean(child.textContent) && !child.querySelector("img")) return;
      if (child.matches(HEADINGS)) {
        const h = document2.createElement("h3");
        h.textContent = clean(child.textContent);
        out.push(h);
      } else if (child.matches("ul, ol")) {
        const list = document2.createElement(child.tagName.toLowerCase());
        [...child.children].filter((li) => li.tagName === "LI").forEach((li) => {
          const item = trim(copyInline(document2, li, document2.createElement("li")));
          if (clean(item.textContent)) list.append(item);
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
    const children = [...text.children].filter((c) => clean(c.textContent));
    const lastList = children.map((c) => c.matches("ul, ol")).lastIndexOf(true);
    const rows = [];
    const notes = [];
    children.forEach((child, i) => {
      if (child.matches("ul, ol")) {
        [...child.children].filter((li) => li.tagName === "LI").forEach((li) => {
          const p2 = inlinePara(document2, li);
          if (clean(p2.textContent)) rows.push([[p2]]);
        });
        return;
      }
      const t = clean(child.textContent);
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
      return { label: clean(button.textContent), panel };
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
  function parse(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    if (element.matches(".tabs-small") || element.querySelector(".tabs__list") && element.querySelector(".tab__content")) {
      if (parseTabs(document2, element)) return;
    }
    const cells = listRows(document2, element);
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document2, { name: "Cards Checklist", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-redirect.js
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
  var HEADING = /^H[1-6]$/;
  function textNodes(document2, wrapper, asTitle) {
    if (!wrapper) return [];
    const parts = [...wrapper.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, h4, h5, h6, p") && clean2(el.textContent));
    if (!parts.length && clean2(wrapper.textContent)) {
      const p = document2.createElement("p");
      p.textContent = clean2(wrapper.textContent);
      return [p];
    }
    return parts.map((el, i) => {
      if (HEADING.test(el.tagName)) {
        const h = document2.createElement(el.tagName.toLowerCase());
        h.textContent = clean2(el.textContent);
        return h;
      }
      const p = document2.createElement("p");
      if (asTitle && i === 0) {
        const strong = document2.createElement("strong");
        strong.textContent = clean2(el.textContent);
        p.append(strong);
      } else {
        p.textContent = clean2(el.textContent);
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
    const href = link && link.getAttribute("href") !== "#" ? absoluteUrl2(document2, link.getAttribute("href")) : journey;
    if (href) {
      const a = document2.createElement("a");
      a.href = href;
      if (HEADING.test(body[0].tagName)) {
        a.textContent = body[0].textContent;
        body[0].replaceChildren(a);
      } else {
        const p = document2.createElement("p");
        a.textContent = clean2(body[0].textContent);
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
      const label = clean2(labelEl.textContent);
      const item = labelEl.parentElement;
      const source = item && item.querySelector("a");
      if (label) {
        const p2 = document2.createElement("p");
        p2.textContent = label;
        body.push(p2);
      }
      const text = clean2(source && source.textContent);
      if (!text) return;
      const a = document2.createElement("a");
      const href = source.getAttribute("href");
      if (href && href !== "#") a.href = absoluteUrl2(document2, href);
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
  function parse2(element, { document: document2 }) {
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

  // tools/importer/parsers/cards-links.js
  function absoluteUrl3(document2, value) {
    if (!value) return "";
    try {
      return new URL(value, document2.baseURI).href;
    } catch (e) {
      return value;
    }
  }
  function clean3(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function parse3(element, { document: document2 }) {
    if (element.closest("table")) return;
    let items = [...element.querySelectorAll(":scope > .grid__item")];
    if (!items.length) items = [...element.querySelectorAll(".grid__item, li")];
    if (!items.length) items = [...element.querySelectorAll("a[href]")];
    const cells = [];
    items.forEach((item) => {
      const link = item.matches("a[href]") ? item : item.querySelector("a[href]");
      const labelEl = (link || item).querySelector('p, span:not([class*="arrow"])');
      const label = clean3((labelEl || link || item).textContent);
      if (!label) return;
      const p = document2.createElement("p");
      if (link) {
        const a = document2.createElement("a");
        a.href = absoluteUrl3(document2, link.getAttribute("href"));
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

  // tools/importer/parsers/promo-poster.js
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
  function copyImage(document2, img) {
    const out = document2.createElement("img");
    out.src = absoluteUrl4(document2, img.getAttribute("src"));
    out.alt = clean4(img.getAttribute("alt"));
    return out;
  }
  function copyInline2(document2, source, target) {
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
        el.href = absoluteUrl4(document2, n.getAttribute("href"));
      } else if (n.matches("strong, b")) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline2(document2, n, el);
        if (clean4(el.textContent)) target.append(el);
      } else {
        copyInline2(document2, n, target);
      }
    });
    target.innerHTML = target.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, "").replace(/\s*<br>\s*/g, "<br>");
    return target;
  }
  function parse4(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const cells = [];
    const headingParts = [...element.querySelectorAll(".poster-heading h1, .poster-heading h2, .poster-heading h3")].filter((h) => clean4(h.textContent));
    if (!headingParts.length) {
      const fallback = element.querySelector(".poster-heading, h1, h2, h3");
      if (fallback && clean4(fallback.textContent)) headingParts.push(fallback);
    }
    if (headingParts.length) {
      const h2 = document2.createElement("h2");
      headingParts.forEach((part, i) => {
        if (i) h2.append(document2.createElement("br"));
        h2.append(...copyInline2(document2, part, document2.createElement("span")).childNodes);
      });
      cells.push([h2]);
    }
    const texts = [...element.querySelectorAll(".poster-text p")];
    const textParas = (texts.length ? texts : [...element.querySelectorAll(".poster-text")]).map((p) => copyInline2(document2, p, document2.createElement("p"))).filter((p) => clean4(p.textContent));
    if (textParas.length) cells.push([textParas]);
    const qr = [...element.querySelectorAll(".poster__icons img, :scope > img")].filter((img) => !img.closest("a") && img.getAttribute("src"));
    const badges = [...element.querySelectorAll(".poster__icons a[href]")].filter((a) => a.querySelector("img")).map((link) => {
      const p = document2.createElement("p");
      const a = document2.createElement("a");
      a.href = absoluteUrl4(document2, link.getAttribute("href"));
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
      a.href = absoluteUrl4(document2, link.getAttribute("href"));
      const flag = copyImage(document2, link.querySelector("img"));
      flag.alt = clean4(link.textContent) || flag.alt;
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

  // tools/importer/parsers/calculator-fd.js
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
  var notMobile = (el) => !el.closest(".show-only-mobile");
  function textOf(el) {
    if (!el) return "";
    const copy = el.cloneNode(true);
    copy.querySelectorAll(".show-only-mobile, .sr-only, script, style").forEach((n) => n.remove());
    return clean5(copy.textContent);
  }
  function amountOf(value) {
    const m = clean5(value).replace(/[₹,\s]/g, "").match(/^(\d+(?:\.\d+)?)(k|l|lac|lakh|cr|crore)?$/i);
    if (!m) return "";
    const n = parseFloat(m[1]);
    const unit = (m[2] || "").toLowerCase();
    const mult = unit === "k" ? 1e3 : unit.startsWith("l") ? 1e5 : unit.startsWith("c") ? 1e7 : 1;
    return String(Math.round(n * mult));
  }
  function slabOf(text) {
    return clean5(text).replace(/^for\s+(a\s+)?tenure\s+of\s*/i, "").replace(/(\d+)\s*(years?|yrs?|y)\b/gi, "$1Y").replace(/(\d+)\s*(months?|mths?|m)\b/gi, "$1M").replace(/(\d+)\s*(days?|d)\b/gi, "$1D").replace(/\s*(?:-|–|to)\s*/gi, " to ").replace(/\s+/g, " ").trim();
  }
  var FD_RATE_FALLBACKS = {
    "non-callable fd": { "2Y 1D to 3Y": "7.05", "3Y 1D to 5Y": "7.20", "5Y 1D to 10Y": "7.10" }
  };
  function rateOf(text) {
    const m = clean5(text).match(/(\d+(?:\.\d+)?)\s*%?/);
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
          child.href = absoluteUrl5(document2, n.getAttribute("href"));
        } else if (n.matches("strong, b")) child = document2.createElement("strong");
        else if (n.matches("em, i")) child = document2.createElement("em");
        if (child) {
          walk(n, child);
          if (clean5(child.textContent)) target.append(child);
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
      const text = dedupeLabel(textOf(label));
      if (text && !labels.includes(text)) labels.push(text);
    });
    return labels;
  }
  function parse5(element, { document: document2 }) {
    if (!element.isConnected || element.closest("table")) return;
    const savings = element.matches(".savings_calc") || !!element.closest(".savings-account-calculator");
    const cells = [];
    const headingEl = element.querySelector(".cmp__heading h1, .cmp__heading h2, .cmp__heading h3, h2");
    if (headingEl && textOf(headingEl)) {
      const h2 = document2.createElement("h2");
      h2.textContent = textOf(headingEl);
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
      const label = textOf(slider.querySelector(".range__slider_range-title")) || "Amount";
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
        const tickLabel2 = clean5(b.getAttribute("aria-label") || b.textContent);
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
    const presets = [...element.querySelectorAll(".amout-btn-list button, .amount-buttons-wrapper button")].map(textOf).filter(Boolean);
    if (presets.length) cells.push(["Amount presets", ...presets]);
    const payout = element.querySelector(".get__loan--duration .durationBtn ul, .durationBtn ul");
    if (payout) {
      const label = textOf(element.querySelector(".get__loan--duration .tabs--duration-text")) || "Interest Payout";
      const labels = optionLabels(payout);
      if (labels.length) cells.push([label, ...labels]);
    }
    const diary = element.querySelector(".diary-section .duration-wrapper");
    if (diary) {
      const label = textOf(diary.querySelector(".diary-label")) || "Deposit Tenure";
      const val = (sel) => {
        const input = diary.querySelector(sel);
        return input ? clean5(input.getAttribute("value") || input.value) || "0" : "0";
      };
      cells.push([label, val('input[name="years"]'), val('input[name="months"]'), val('input[name="days"]')]);
    } else {
      const dropdowns = element.querySelector(".duration-dropdown");
      if (dropdowns) {
        const label = textOf(element.querySelector(".interest-rate__duration-elm .tabs--duration-text")) || textOf(dropdowns.parentElement.querySelector(".tabs--duration-text")) || "Duration";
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
      cells.push(["Maturity date", textOf(calendar.querySelector(".diary-label")) || "FD maturity date"]);
    }
    const customers = customerList ? optionLabels(customerList) : [];
    const others = customers.slice(1).map((label) => FD_RATE_FALLBACKS[label.toLowerCase()] || null);
    const perCustomer = others.some(Boolean);
    const slabs = [...element.querySelectorAll(".best-rate_card li")];
    slabs.forEach((li) => {
      const rate = rateOf(textOf(li.querySelector(".card-interest-rate_title")));
      const slab = slabOf(textOf(li.querySelector(".card-interest-rate_description")));
      if (!rate || !slab) return;
      const highest = /highest/i.test(textOf(li.querySelector(".card-interest_badge")));
      if (perCustomer) {
        cells.push(["Rate", slab, rate, ...others.map((rates) => rates && rates[slab] || ""), ...highest ? ["Highest"] : []]);
        return;
      }
      cells.push(highest ? ["Rate", slab, rate, "", "Highest"] : ["Rate", slab, rate]);
    });
    if (!slabs.length) {
      const rateEl = element.querySelector(".interest-rate-div .get__loan-interest");
      const rate = rateOf(textOf(rateEl));
      if (rate) cells.push(["Rate", "all", rate]);
    }
    const resultLabels = [];
    const addLabel = (t) => {
      const label = clean5(t).replace(/\s*:\s*$/, "");
      if (label && !resultLabels.includes(label)) resultLabels.push(label);
    };
    const banner = element.querySelector(".nav__banner, .get__loan-banner") || element;
    banner.querySelectorAll(".maturity-label, .result-label, .text__input_interest-text").forEach((el) => addLabel(textOf(el)));
    if (resultLabels.length) cells.push([paragraphs(document2, resultLabels)]);
    const notes = [...banner.querySelectorAll(".note-items .note-item")].map(textOf).filter(Boolean);
    if (notes.length) cells.push([paragraphs(document2, notes)]);
    const ctas = [...banner.querySelectorAll(".button a[href], .fd-cta-btn a[href]")].filter((a, i, arr) => arr.indexOf(a) === i && textOf(a) && a.getAttribute("href") !== "#");
    if (ctas.length) {
      cells.push([ctas.map((link) => {
        const p = document2.createElement("p");
        const a = document2.createElement("a");
        a.href = absoluteUrl5(document2, link.getAttribute("href"));
        a.textContent = textOf(link);
        p.append(a);
        return p;
      })]);
    }
    const disclaimer = element.querySelector(".disclaimer-text");
    if (disclaimer) {
      let pending = null;
      [...disclaimer.children].forEach((child) => {
        if (!textOf(child)) return;
        const copy = copyRich(document2, child);
        if (child.matches("p") && /:\s*$/.test(textOf(child)) && textOf(child).length < 40) {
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

  // tools/importer/parsers/faq-list-icici.js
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
          el.href = absoluteUrl6(document2, n.getAttribute("href"));
          if (n.getAttribute("title")) el.title = n.getAttribute("title");
        }
        copyContent(document2, n, el);
        if (el.tagName === "BR" || el.textContent.trim()) target.append(el);
      } else {
        copyContent(document2, n, target);
      }
    });
  }
  function parse6(element, { document: document2 }) {
    if (element.closest("table")) return;
    let items = [...element.querySelectorAll("details")];
    if (!items.length) items = [...element.querySelectorAll(".faq-item, .accordion-item")];
    const cells = [];
    items.forEach((item) => {
      const qEl = item.querySelector("summary") || item.querySelector("h3, h4, .faq-question");
      const question = clean6(qEl && qEl.textContent);
      if (!question) return;
      const answerSrc = item.querySelector(".detailText") || item.querySelector(".faq-answer");
      const answer = document2.createElement("div");
      if (answerSrc) {
        copyContent(document2, answerSrc, answer);
      } else {
        [...item.children].filter((c) => c !== qEl).forEach((c) => copyContent(document2, c, answer));
      }
      if (answer.childNodes.length && ![...answer.children].length && clean6(answer.textContent)) {
        const p = document2.createElement("p");
        p.textContent = clean6(answer.textContent);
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
  function copyInline3(document2, source, target) {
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
        copyInline3(document2, n, el);
        if (clean7(el.textContent)) target.append(el);
      } else {
        copyInline3(document2, n, target);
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
        const np = copyInline3(document2, p, document2.createElement("p"));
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

  // tools/importer/parsers/table-rates.js
  var CAPTURE_CLASS = "excat-captured-tables";
  var CAPTURE_ATTR = "data-excat-tab-label";
  var MISSING_ATTR = "data-excat-missing-tabs";
  var SOURCE_ORIGIN = "https://www.icici.bank.in";
  var TABBED_WIDGETS = ".interest-rates-table";
  var TAB_BUTTONS = ".tabs-list button[value]";
  var TABLE_HOLDER = "div.table";
  function clean8(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  var wait = (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
  function currentTable(widget) {
    const holder = [...widget.querySelectorAll(TABLE_HOLDER)].find((h) => !h.closest(`.${CAPTURE_CLASS}`));
    return holder ? holder.querySelector("table") : null;
  }
  function selectTab(widget, button, previous) {
    return __async(this, null, function* () {
      button.click();
      const start = Date.now();
      let last = null;
      let stableSince = 0;
      while (Date.now() - start < 6e3) {
        yield wait(60);
        const table = currentTable(widget);
        const html = table ? table.outerHTML : "";
        if (button.classList.contains("active") && html) {
          if (html !== last) {
            last = html;
            stableSince = Date.now();
          } else if (Date.now() - stableSince >= (html !== previous ? 150 : 900)) {
            return html;
          }
        }
      }
      return "";
    });
  }
  function preprocess(document2) {
    return __async(this, null, function* () {
      const widgets = [...document2.querySelectorAll(TABBED_WIDGETS)];
      for (const widget of widgets) {
        const buttons = [...widget.querySelectorAll(TAB_BUTTONS)];
        if (!buttons.length || widget.querySelector(`.${CAPTURE_CLASS}`)) continue;
        const holder = document2.createElement("div");
        holder.className = CAPTURE_CLASS;
        holder.hidden = true;
        const missing = [];
        const initial = buttons.find((b) => b.classList.contains("active"));
        let previous = currentTable(widget) ? currentTable(widget).outerHTML : "";
        for (const button of buttons) {
          const label = clean8(button.textContent);
          let html = "";
          if (button === initial && previous) html = previous;
          else {
            try {
              html = yield selectTab(widget, button, previous);
            } catch (e) {
              html = "";
            }
          }
          if (!html) {
            missing.push(label);
            continue;
          }
          previous = html;
          const tab = document2.createElement("div");
          tab.setAttribute(CAPTURE_ATTR, label);
          tab.innerHTML = html;
          holder.append(tab);
        }
        if (initial && !initial.classList.contains("active")) {
          try {
            yield selectTab(widget, initial, previous);
          } catch (e) {
          }
        }
        if (missing.length) {
          holder.setAttribute(MISSING_ATTR, missing.join(" | "));
          console.warn(`table-rates: slabs not captured: ${missing.join(", ")}`);
        }
        widget.append(holder);
      }
    });
  }
  function absoluteHref(href) {
    if (!href) return "";
    if (/^\/content\/dam\//.test(href)) return `${SOURCE_ORIGIN}${href}`;
    return href;
  }
  function copyInline4(document2, source, target, bold) {
    source.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        target.append(document2.createTextNode(n.textContent.replace(/ /g, " ").replace(/\s+/g, " ")));
        return;
      }
      if (n.nodeType !== 1 || n.matches("script, style, button, img, svg, .high-label, .sr-only")) return;
      if (n.matches("br")) {
        target.append(document2.createElement("br"));
        return;
      }
      let el = null;
      if (n.matches("a[href]")) {
        el = document2.createElement("a");
        el.href = absoluteHref(n.getAttribute("href"));
      } else if (n.matches("strong, b") && !bold) {
        el = document2.createElement("strong");
      } else if (n.matches("em, i")) {
        el = document2.createElement("em");
      }
      if (el) {
        copyInline4(document2, n, el, bold);
        if (clean8(el.textContent)) target.append(el);
      } else {
        copyInline4(document2, n, target, bold);
      }
    });
    return target;
  }
  var isBlank = (n) => n.nodeType === 3 && !n.textContent.trim() || n.nodeType === 1 && n.matches("br");
  function trimInline(el) {
    while (el.firstChild && isBlank(el.firstChild)) el.firstChild.remove();
    while (el.lastChild && isBlank(el.lastChild)) el.lastChild.remove();
    if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.textContent = el.firstChild.textContent.replace(/^\s+/, "");
    if (el.lastChild && el.lastChild.nodeType === 3) el.lastChild.textContent = el.lastChild.textContent.replace(/\s+$/, "");
    return el;
  }
  function boldAll(document2, el) {
    if (!clean8(el.textContent)) return el;
    const strong = document2.createElement("strong");
    strong.append(...el.childNodes);
    el.append(strong);
    return el;
  }
  function cellContent(document2, cell, header) {
    const parts = [...cell.children].filter((c) => c.matches("p, div, ul, ol") && clean8(c.textContent));
    if (parts.length > 1) {
      const out = [];
      [...cell.children].forEach((child) => {
        if (!clean8(child.textContent)) return;
        if (child.matches("ul, ol") && !header) {
          const list = document2.createElement(child.tagName.toLowerCase());
          [...child.children].filter((li) => li.tagName === "LI").forEach((li) => {
            const item = trimInline(copyInline4(document2, li, document2.createElement("li"), false));
            if (clean8(item.textContent)) list.append(item);
          });
          if (list.children.length) out.push(list);
          return;
        }
        const p = trimInline(copyInline4(document2, child, document2.createElement("p"), header));
        out.push(header ? boldAll(document2, p) : p);
      });
      return out;
    }
    const span = trimInline(copyInline4(document2, cell, document2.createElement("span"), header));
    if (!clean8(span.textContent)) return "";
    if (header) boldAll(document2, span);
    return [...span.childNodes];
  }
  function tableRows(document2, table) {
    const grid = [];
    const rows = [...table.rows];
    rows.forEach((tr, r) => {
      grid[r] = grid[r] || [];
      let c = 0;
      [...tr.cells].forEach((cell) => {
        while (grid[r][c] !== void 0) c += 1;
        const colspan = Math.max(1, parseInt(cell.getAttribute("colspan"), 10) || 1);
        const rowspan = Math.max(1, parseInt(cell.getAttribute("rowspan"), 10) || 1);
        grid[r][c] = cellContent(document2, cell, cell.tagName === "TH");
        for (let dc = 1; dc < colspan; dc += 1) grid[r][c + dc] = "";
        for (let dr = 1; dr < rowspan && r + dr < rows.length; dr += 1) {
          grid[r + dr] = grid[r + dr] || [];
          for (let dc = 0; dc < colspan; dc += 1) grid[r + dr][c + dc] = "";
        }
        c += colspan;
      });
    });
    const width = Math.max(0, ...grid.map((g) => g.length));
    return grid.map((g) => Array.from({ length: width }, (_, i) => g[i] === void 0 ? "" : g[i])).filter((g) => g.some((cell) => cell !== "" && (!Array.isArray(cell) || cell.length)));
  }
  function pad(rows, width) {
    return rows.map((row) => row.length < width ? [...row, ...Array(width - row.length).fill("")] : row);
  }
  function parseTabbed(element, document2) {
    const holder = element.querySelector(`.${CAPTURE_CLASS}`);
    let tabs = holder ? [...holder.querySelectorAll(`[${CAPTURE_ATTR}]`)].map((t) => ({ label: t.getAttribute(CAPTURE_ATTR), table: t.querySelector("table") })).filter((t) => t.label && t.table) : [];
    if (!tabs.length) {
      const table = currentTable(element);
      const active = element.querySelector(`${TAB_BUTTONS}.active`) || element.querySelector(TAB_BUTTONS);
      if (table) tabs = [{ label: active ? clean8(active.textContent) : "", table }];
    }
    if (!tabs.length) return;
    const tabRows = tabs.map(({ label, table }) => ({ label, rows: tableRows(document2, table) }));
    const width = Math.max(2, ...tabRows.flatMap((t) => t.rows.map((r) => r.length)));
    const cells = [];
    tabRows.forEach(({ label, rows }) => {
      if (tabRows.length > 1 && label) cells.push(["Tab", label]);
      cells.push(...rows);
    });
    const intro = [];
    const heading = [...element.querySelectorAll(".cmp__heading")].find((h) => !h.closest(`.${CAPTURE_CLASS}`));
    if (heading) {
      heading.querySelectorAll("h1, h2, h3, h4, h5, h6, p").forEach((el) => {
        if (!clean8(el.textContent) || el.parentElement.closest("p")) return;
        if (/^H\d$/.test(el.tagName)) {
          const h = document2.createElement(el.tagName.toLowerCase());
          h.textContent = clean8(el.textContent);
          intro.push(h);
        } else {
          intro.push(trimInline(copyInline4(document2, el, document2.createElement("p"), false)));
        }
      });
    }
    const notes = [...element.querySelectorAll(".additionalText")].filter((n) => !n.closest(`.${CAPTURE_CLASS}`) && clean8(n.textContent)).map((n) => trimInline(copyInline4(document2, n, document2.createElement("p"), false)));
    const block = WebImporter.Blocks.createBlock(document2, { name: "table-rates", cells: pad(cells, width) });
    element.replaceWith(...intro, block, ...notes);
  }
  function parse8(element, { document: document2 }) {
    if (!element.isConnected) return;
    if (element.matches(TABBED_WIDGETS) || element.querySelector(TAB_BUTTONS)) {
      parseTabbed(element, document2);
      return;
    }
    const table = element.matches("table") ? element : element.querySelector("table");
    if (!table) return;
    const rows = tableRows(document2, table);
    if (!rows.length) return;
    const width = Math.max(...rows.map((r) => r.length));
    const block = WebImporter.Blocks.createBlock(document2, { name: "table-rates", cells: pad(rows, width) });
    const wrapper = table.parentElement && table.parentElement.matches("div.table") && table.parentElement.children.length === 1 ? table.parentElement : table;
    wrapper.replaceWith(block);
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
    return clean9(el.textContent) !== "" || !!el.querySelector("img, picture, video, iframe, table");
  }
  function isEmpty(el) {
    if (el.textContent.replace(/ /g, " ").trim() !== "") return false;
    return !el.querySelector("img, picture, video, iframe, input, select, textarea");
  }
  function clean9(text) {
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
      const label = clean9(titleEl && titleEl.textContent) || clean9(input && input.getAttribute("aria-label"));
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
        return dedupeOptionLabel(clean9((label || li.querySelector("button") || li).textContent));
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
      const text = clean9(paras[0].textContent);
      if (!text || text.length > 120 || text !== clean9(wrap.textContent)) return;
      const h2 = document2.createElement("h2");
      h2.textContent = text;
      paras[0].replaceWith(h2);
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (h.closest("table")) return;
      const only = h.children.length === 1 ? h.children[0] : null;
      if (only && only.matches("b, strong") && clean9(only.textContent) === clean9(h.textContent)) {
        only.replaceWith(...only.childNodes);
      }
    });
  }
  var SMALL_TITLE = ".h4, .h5, .h6";
  function demoteSmallRteTitles(root, document2) {
    root.querySelectorAll(".text-rte h2").forEach((h) => {
      if (!clean9(h.textContent) || !h.querySelector(SMALL_TITLE) || h.querySelector(".h1, .h2, .h3")) return;
      const rest = h.cloneNode(true);
      rest.querySelectorAll(SMALL_TITLE).forEach((span) => span.remove());
      if (clean9(rest.textContent)) return;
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
      const text = clean9(el.textContent);
      const desktop = [...parent.querySelectorAll(DESKTOP_COPY)].some((d) => !el.contains(d) && (classes.some((c) => d.classList.contains(c)) || text && clean9(d.textContent) === text));
      const forId = el.matches("label") && el.getAttribute("for");
      const desktopLabel = forId && [...parent.querySelectorAll("label")].some((l) => l !== el && l.getAttribute("for") === forId && !l.classList.contains("show-only-mobile"));
      if (desktop || desktopLabel) el.remove();
    });
  }
  function removeSrOnly(root) {
    root.querySelectorAll(".sr-only").forEach((el) => {
      const link = el.closest("a");
      if (link) {
        const rest = clean9(link.textContent.replace(el.textContent, ""));
        const altImg = [...link.querySelectorAll("img")].some((img) => clean9(img.getAttribute("alt")));
        if (!rest && !altImg && clean9(el.textContent)) {
          el.replaceWith(...el.childNodes);
          return;
        }
      }
      el.remove();
    });
  }
  function removeEmptyLeftovers(root) {
    root.querySelectorAll(".card__heading-valid").forEach((el) => {
      if (/^valid\s+till\s*:?\s*$/i.test(clean9(el.textContent))) el.remove();
    });
    root.querySelectorAll('a[href="#"]').forEach((a) => {
      if (!clean9(a.textContent) && !a.querySelector("img, picture, svg")) a.remove();
    });
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      if (!clean9(h.textContent) && !h.querySelector("img, picture")) h.remove();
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
      if (url.origin !== LOCATOR_ORIGIN || !clean9(a.textContent) || clean9(p.textContent) !== clean9(a.textContent)) return;
      url.searchParams.delete("ITM");
      a.setAttribute("href", url.href.replace(/\?$/, ""));
      if (a.closest("strong, b")) return;
      const strong = document2.createElement("strong");
      a.replaceWith(strong);
      strong.append(a);
    });
  }
  function flattenLeftoverTabs(root, document2) {
    const isTabTable = (t) => [...t.rows].some((r) => r.cells[0] && /^tab$/i.test(clean9(r.cells[0].textContent)));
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
        const label = clean9(btn.textContent);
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
  var HEADINGS2 = "h1, h2, h3, h4, h5, h6";
  function clean10(text) {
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
    return !!strip && [...strip.querySelectorAll(HEADINGS2)].filter((h) => clean10(h.textContent)).length >= 2;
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
        const label = button ? clean10(button.textContent) : "";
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
      const label = button ? clean10(button.textContent) : "";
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
    const headings = el.querySelectorAll(HEADINGS2);
    return headings.length === 1 && clean10(headings[0].textContent) !== "" && clean10(headings[0].textContent) === clean10(el.textContent);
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

  // tools/importer/transformers/icici-page-corrections.js
  var CORRECTIONS = {
    // '<page URL: origin and path, no trailing slash, query or hash>': [(main, document) => { ... }],
    "https://www.icici.bank.in/find-atm-branch": [
      // Unwrap the rural branch list .xlsx download link (preview rejects .xlsx links); keep its text.
      (main, document2) => main.querySelectorAll('a[href$="rural-bc-list.xlsx"]').forEach((a) => a.replaceWith(document2.createTextNode(a.textContent)))
    ]
  };
  var FRAGMENT_CORRECTIONS = {
    // '<fragment document path, e.g. fragments/authors/jane-doe>': [(fragment, document) => { ... }],
  };
  var pageKey = (u) => {
    try {
      const { origin, pathname } = new URL(u);
      return `${origin}${pathname.replace(/\/$/, "")}`;
    } catch (e) {
      return u;
    }
  };
  var fragmentKey = (p) => String(p).replace(/\\/g, "/").replace(/\.plain\.html$/, "").split("/").reduce((parts, part) => {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
    return parts;
  }, []).join("/");
  function applyCorrections(element, payload, pageCorrections, fragmentCorrections) {
    const { document: document2, params } = payload || {};
    if (!document2 || !params) return;
    if (element === document2.body) {
      if (!params.originalURL) return;
      (pageCorrections[pageKey(params.originalURL)] || []).forEach((fix) => fix(element, document2));
      return;
    }
    const fragment = (params.fragments || []).find((f) => f.element === element);
    if (!fragment || typeof fragment.path !== "string") return;
    (fragmentCorrections[fragmentKey(fragment.path)] || []).forEach((fix) => fix(element, document2));
  }
  function transform3(hookName, element, payload) {
    if (hookName !== "afterTransform") return;
    applyCorrections(element, payload, CORRECTIONS, FRAGMENT_CORRECTIONS);
  }

  // tools/importer/import-fixed-deposit.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "cards-checklist": parse,
    "cards-redirect": parse2,
    "cards-links": parse3,
    "promo-poster": parse4,
    "calculator-fd": parse5,
    "faq-list": parse6,
    "cards-carousel": parse7,
    "table-rates": parse8
  };
  var parserPreprocessors = [preprocess];
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [transform3];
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
    const pageKey2 = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey2(url);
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
      const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey2(u) === key);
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
  var import_fixed_deposit_default = {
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
  return __toCommonJS(import_fixed_deposit_exports);
})();
