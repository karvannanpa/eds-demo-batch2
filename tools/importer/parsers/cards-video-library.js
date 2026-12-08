/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-video-library (ICICI Bank iPlay video library).
 * Base: cards. Target block: blocks/cards-video-library ("Cards Video Library").
 * Selector: .blog-video-article-filter .blog-video-filter
 *
 * The source grid is rendered client-side from a JSON feed (the widget's data-endpoint,
 * iplay.revampvideodata.json, root key data-root-key = "Videodata") and only draws the first cards
 * until the visitor scrolls. preprocess() below runs on the live page, fetches that feed and stores
 * the fields the block needs on the widget (FEED_ATTR, JSON), so the parser emits every video, not
 * only the cards drawn so far. Entries are de-duplicated by detail page link (first one wins).
 * Without a stored feed (offline HTML, fetch failed) the parser falls back to the .video-card
 * elements in the DOM and logs a warning.
 *
 * Rows (blocks/cards-video-library/README.md):
 *   'Search | <placeholder>' (from the search input), 'No results | <message>' (from .no-resultFound);
 *   one row per video: thumbnail image | <p>Category | Subcategory</p><h3><a href>title</a></h3>.
 * Links and images are absolute source URLs: the video detail pages are not migrated.
 */

const SOURCE_ORIGIN = 'https://www.icici.bank.in';
const FEED_ATTR = 'data-excat-video-feed';
const FEED_ERROR_ATTR = 'data-excat-video-feed-error';
const WIDGET = '.blog-video-filter';

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function absolute(value) {
  if (!value) return '';
  try { return new URL(value, SOURCE_ORIGIN).href; } catch (e) { return value; }
}

/* ------------------------------------------------------------------ live capture (preprocess) */

/**
 * Live-page step, awaited by the import script's preprocess: fetches the widget's video feed and
 * stores { title, link, category, subcategory, image } per unique video on the widget element.
 * @param {Document} document live page document
 */
export async function preprocess(document) {
  const widgets = [...document.querySelectorAll(`${WIDGET}[data-endpoint]`)];
  for (const widget of widgets) {
    if (widget.hasAttribute(FEED_ATTR)) continue;
    try {
      const endpoint = new URL(widget.getAttribute('data-endpoint'), document.location.href).href;
      const response = await fetch(endpoint, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      const rootKey = widget.getAttribute('data-root-key') || 'Videodata';
      const entries = Array.isArray(json) ? json : (json[rootKey] || []);
      const seen = new Set();
      const videos = [];
      entries.forEach((v) => {
        const link = clean(v.detailpagelink);
        const title = clean(v.videotitle);
        if (!link || !title || seen.has(link)) return;
        seen.add(link);
        videos.push({
          title,
          link,
          category: clean(v.category),
          subcategory: clean(v.subcategory),
          image: clean(v.thumbnailimage),
        });
      });
      if (!videos.length) throw new Error('empty feed');
      widget.setAttribute(FEED_ATTR, JSON.stringify(videos));
    } catch (e) {
      widget.setAttribute(FEED_ERROR_ATTR, String(e && e.message ? e.message : e));
    }
  }
}

/* ------------------------------------------------------------------ parse (transform) */

/** Videos from the stored feed, or [] when there is none. */
function feedVideos(element) {
  const raw = element.getAttribute(FEED_ATTR);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

/** Fallback: the cards the source grid has drawn (de-duplicated by link). */
function domVideos(element) {
  const seen = new Set();
  const videos = [];
  element.querySelectorAll('.recommended-videos .video-card, .recommended-blogs-videos__items .video-card').forEach((card) => {
    const titleLink = card.querySelector('a.detail-title[href]') || card.querySelector('a[href]');
    const title = clean((card.querySelector('.detail-title') || titleLink || {}).textContent);
    const link = titleLink ? clean(titleLink.getAttribute('href')) : '';
    if (!title || !link || seen.has(link)) return;
    seen.add(link);
    // "<span>Personal | </span><span>Pockets</span>" or nested .category / .sub-category spans
    const [category = '', subcategory = ''] = clean((card.querySelector('.detail-category') || {}).textContent)
      .split('|').map((s) => s.trim());
    const img = card.querySelector('img');
    videos.push({ title, link, category, subcategory, image: img ? img.getAttribute('src') : '' });
  });
  return videos;
}

function row(document, video) {
  let imageCell = '';
  if (video.image) {
    const img = document.createElement('img');
    img.src = absolute(video.image);
    img.alt = video.title;
    imageCell = img;
  }
  const body = [];
  const label = [video.category, video.subcategory].filter(Boolean).join(' | ');
  if (label) {
    const p = document.createElement('p');
    p.textContent = label;
    body.push(p);
  }
  const h3 = document.createElement('h3');
  const a = document.createElement('a');
  a.href = absolute(video.link);
  a.textContent = video.title;
  h3.append(a);
  body.push(h3);
  return [imageCell, body];
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;
  const cells = [];

  const search = element.querySelector('.search input[placeholder]');
  const placeholder = search ? clean(search.getAttribute('placeholder')) : '';
  if (placeholder) cells.push(['Search', placeholder]);
  const noResult = clean((element.querySelector('.no-resultFound') || {}).textContent);
  if (noResult) cells.push(['No results', noResult]);

  let videos = feedVideos(element);
  if (!videos.length) {
    videos = domVideos(element);
    console.warn(`cards-video-library: video feed not available (${element.getAttribute(FEED_ERROR_ATTR) || 'no capture'}); `
      + `using the ${videos.length} card(s) in the DOM`);
  }
  videos.forEach((video) => cells.push(row(document, video)));

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Video Library', cells });
  element.replaceWith(block);
}
