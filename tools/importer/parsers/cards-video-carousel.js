/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-video-carousel (ICICI Bank iPlay featured videos).
 * Base: cards. Target block: blocks/cards-video-carousel ("Cards Video Carousel").
 * Selector: .blog-video-article-carousel .video-carousel
 *
 * Slides come from the page: each .swiper-slide card (thumbnail, "Category | Subcategory" line,
 * title link). The source draws them from its JSON feed (data-endpoint) for the video IDs listed
 * in data-videosdetails; IDs missing from the feed are not drawn. When the page has no drawn slides
 * (offline HTML, script not run), preprocess() below has stored the feed entries of those IDs on
 * the widget (FEED_ATTR) and the parser uses them instead. Slides are de-duplicated by link.
 *
 * Rows (blocks/cards-video-carousel/README.md): one per slide:
 *   thumbnail image | <p>Category | Subcategory</p><h3><a href>title</a></h3>.
 * Links and images are absolute source URLs: the video detail pages are not migrated.
 */

const SOURCE_ORIGIN = 'https://www.icici.bank.in';
const FEED_ATTR = 'data-excat-video-feed';
const WIDGET = '[data-component="video-carousel"]';

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function absolute(value) {
  if (!value) return '';
  try { return new URL(value, SOURCE_ORIGIN).href; } catch (e) { return value; }
}

/* ------------------------------------------------------------------ live capture (preprocess) */

/**
 * Live-page step, awaited by the import script's preprocess: resolves the configured video IDs
 * (data-videosdetails) against the widget's feed and stores them, in configured order.
 * @param {Document} document live page document
 */
export async function preprocess(document) {
  const widgets = [...document.querySelectorAll(`${WIDGET}[data-endpoint][data-videosdetails]`)];
  for (const widget of widgets) {
    if (widget.hasAttribute(FEED_ATTR)) continue;
    try {
      const ids = JSON.parse(widget.getAttribute('data-videosdetails')).map((v) => v.videoId).filter(Boolean);
      const endpoint = new URL(widget.getAttribute('data-endpoint'), document.location.href).href;
      const response = await fetch(endpoint, { credentials: 'same-origin' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.json();
      const entries = Array.isArray(json) ? json : (json[widget.getAttribute('data-root-key') || 'Videodata'] || []);
      const videos = ids.map((id) => entries.find((v) => v.videoid === id)).filter(Boolean).map((v) => ({
        title: clean(v.videotitle),
        link: clean(v.detailpagelink),
        category: clean(v.category),
        subcategory: clean(v.subcategory),
        image: clean(v.thumbnailimage),
      }));
      widget.setAttribute(FEED_ATTR, JSON.stringify(videos));
    } catch (e) {
      // the parser then only has the drawn slides
    }
  }
}

/* ------------------------------------------------------------------ parse (transform) */

function domSlides(element) {
  return [...element.querySelectorAll('.swiper-slide, .recommended-blogs-videos__item')]
    .filter((slide, i, all) => !all.some((other) => other !== slide && other.contains(slide)))
    .map((slide) => {
      const titleLink = slide.querySelector('a.detail-title[href]') || slide.querySelector('a[href]');
      const title = clean((slide.querySelector('.detail-title') || titleLink || {}).textContent);
      const [category = '', subcategory = ''] = clean((slide.querySelector('.detail-category') || {}).textContent)
        .split('|').map((s) => s.trim());
      const img = slide.querySelector('img');
      return {
        title,
        link: titleLink ? clean(titleLink.getAttribute('href')) : '',
        category,
        subcategory,
        image: img ? img.getAttribute('src') : '',
      };
    })
    .filter((v) => v.title && v.link);
}

function feedSlides(element) {
  const holder = element.matches(`[${FEED_ATTR}]`) ? element : element.querySelector(`[${FEED_ATTR}]`)
    || element.closest(`[${FEED_ATTR}]`);
  if (!holder) return [];
  try {
    const list = JSON.parse(holder.getAttribute(FEED_ATTR));
    return Array.isArray(list) ? list.filter((v) => v.title && v.link) : [];
  } catch (e) {
    return [];
  }
}

export default function parse(element, { document }) {
  if (!element.isConnected || element.closest('table')) return;

  let slides = domSlides(element);
  if (!slides.length) slides = feedSlides(element);
  const seen = new Set();
  slides = slides.filter((v) => !seen.has(v.link) && seen.add(v.link));

  const cells = slides.map((video) => {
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
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Video Carousel', cells });
  element.replaceWith(block);
}
