/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-carousel (ICICI Bank).
 * Base: cards. Target block: blocks/cards-carousel ("Cards Carousel").
 * Selectors:
 *   .blogs-and-videos .tab__content-wrapper:not(.video__blog) .tab__content-carousel
 *   .blog-video-article-carousel .recommended-blogs-videos__wrapper (nriedge "Spotlight")
 *   .promo-carousel .recommended-blogs-videos__wrapper (credit-card / savings offer carousel)
 * Rows: one row per slide: image | body (<h3> title, meta text, CTA link).
 * recommended-blogs-videos slides (.swiper-slide, .swiper-slide-duplicate skipped): <h3> from
 * .detail-title (linked when the title is a link), .detail-desc paragraphs (<br> kept), CTA link
 * from .info a.button-cta; the empty meta line ("mins read |"), "Share" and "Pause" are dropped
 * (the last two are also removed by transformers/icici-cleanup.js).
 * Slides without a title (e.g. the decorative "more" tile) are skipped; the
 * duplicated active-slide panel outside the slides is ignored.
 */

function absoluteUrl(document, value) {
  if (!value) return '';
  try {
    return new URL(value, document.baseURI).href;
  } catch (e) {
    return value;
  }
}

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

/** Inline copy keeping text, links, bold, italics and <br>. */
function copyInline(document, source, target) {
  source.childNodes.forEach((n) => {
    if (n.nodeType === 3) {
      target.append(document.createTextNode(n.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ')));
      return;
    }
    if (n.nodeType !== 1 || n.matches('script, style, button, .sr-only, img, picture')) return;
    if (n.matches('br')) {
      target.append(document.createElement('br'));
      return;
    }
    let el = null;
    if (n.matches('a[href]')) {
      el = document.createElement('a');
      el.href = absoluteUrl(document, n.getAttribute('href'));
    } else if (n.matches('strong, b')) {
      el = document.createElement('strong');
    } else if (n.matches('em, i')) {
      el = document.createElement('em');
    }
    if (el) {
      copyInline(document, n, el);
      if (clean(el.textContent)) target.append(el);
    } else {
      copyInline(document, n, target);
    }
  });
  target.innerHTML = target.innerHTML.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').replace(/\s*<br>\s*/g, '<br>');
  return target;
}

/** One recommended-blogs-videos slide: [image, body] or null. */
function recommendedSlide(document, slide) {
  const titleEl = slide.querySelector('.detail-title');
  const title = clean(titleEl && titleEl.textContent);
  if (!title) return null;
  const titleLink = titleEl.matches('a[href]') ? titleEl : titleEl.querySelector('a[href]');

  let imageCell = '';
  const srcImg = slide.querySelector('.recommended-blogs-videos__image img') || slide.querySelector('img');
  if (srcImg && srcImg.getAttribute('src')) {
    const img = document.createElement('img');
    img.src = absoluteUrl(document, srcImg.getAttribute('src'));
    const alt = clean(srcImg.getAttribute('alt'));
    img.alt = alt && alt !== 'undefined' ? alt : title;
    imageCell = img;
  }

  const body = [];
  const h3 = document.createElement('h3');
  if (titleLink && titleLink.getAttribute('href') !== '#') {
    const a = document.createElement('a');
    a.href = absoluteUrl(document, titleLink.getAttribute('href'));
    a.textContent = title;
    h3.append(a);
  } else {
    h3.textContent = title;
  }
  body.push(h3);

  const desc = slide.querySelector('.detail-desc');
  if (desc) {
    const paras = [...desc.querySelectorAll('p')];
    (paras.length ? paras : [desc]).forEach((p) => {
      const np = copyInline(document, p, document.createElement('p'));
      if (clean(np.textContent)) body.push(np);
    });
  }

  const meta = clean((slide.querySelector('.info .time') || {}).textContent);
  if (meta && !/^\d*\s*mins?\s*read\s*\|?\s*$/i.test(meta)) {
    const p = document.createElement('p');
    p.textContent = meta;
    body.push(p);
  }

  [...slide.querySelectorAll('.info a.button-cta[href], .info .cta__btn a[href]')]
    .filter((a, i, arr) => arr.indexOf(a) === i && clean(a.textContent) && a.getAttribute('href') !== '#')
    .forEach((link) => {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, link.getAttribute('href'));
      a.textContent = clean(link.textContent);
      p.append(a);
      body.push(p);
    });

  return [imageCell, body];
}

export default function parse(element, { document }) {
  if (element.closest('table')) return;

  let slides = [...element.querySelectorAll('.swiper-slide')];
  if (!slides.length) slides = [...element.querySelectorAll('.tab__carousel--slide')];
  if (!slides.length) slides = [...element.querySelectorAll('li')];

  const cells = [];
  slides.forEach((slide) => {
    if (slide.matches('.swiper-slide-duplicate')) return;
    if (slide.matches('.recommended-blogs-videos__item') || slide.querySelector('.recommended-blogs-videos__card')) {
      const row = recommendedSlide(document, slide);
      if (row) cells.push(row);
      return;
    }
    // "More" tile: title/text live in .more-card_title / .more-card_text
    const moreTitle = clean((slide.querySelector('.more-card_title') || {}).textContent);
    if (slide.matches('.more-card') || moreTitle) {
      if (!moreTitle) return;
      const link = slide.querySelector('a[href]');
      const body = [];
      const moreText = clean((slide.querySelector('.more-card_text') || {}).textContent);
      if (moreText) {
        const p = document.createElement('p');
        p.textContent = moreText;
        body.push(p);
      }
      const h3 = document.createElement('h3');
      h3.textContent = moreTitle;
      body.push(h3);
      if (link) {
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.href = absoluteUrl(document, link.getAttribute('href'));
        a.textContent = moreTitle;
        p.append(a);
        body.push(p);
      }
      cells.push(['', body]);
      return;
    }

    const headingLink = slide.querySelector('.content__area__heading a, h2 a, h3 a, h4 a');
    const headingEl = headingLink || slide.querySelector('.content__area__heading, h2, h3, h4');
    const title = clean(headingEl && headingEl.textContent);
    if (!title) return;

    // Image
    let imageCell = '';
    const srcImg = slide.querySelector('.tab__carousel-img img') || slide.querySelector('img');
    if (srcImg && srcImg.getAttribute('src')) {
      const img = document.createElement('img');
      img.src = absoluteUrl(document, srcImg.getAttribute('src'));
      img.alt = clean(srcImg.getAttribute('alt')) || clean(srcImg.getAttribute('title')) || title;
      imageCell = img;
    }

    // Body
    const body = [];
    const h3 = document.createElement('h3');
    h3.textContent = title;
    body.push(h3);

    slide.querySelectorAll('.content__area-text p, .content__area-text').forEach((p) => {
      if (p.matches('.content__area-text') && p.querySelector('p')) return;
      const text = clean(p.textContent);
      if (!text) return;
      const np = document.createElement('p');
      np.textContent = text;
      body.push(np);
    });

    const cta = [...slide.querySelectorAll('.cta__btn a[href], a.button-cta[href]')]
      .find((a) => clean(a.textContent));
    const fallbackHref = headingLink ? headingLink.getAttribute('href') : '';
    const href = cta ? cta.getAttribute('href') : fallbackHref;
    if (href) {
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = absoluteUrl(document, href);
      a.textContent = cta ? clean(cta.textContent) : title;
      p.append(a);
      body.push(p);
    }

    cells.push([imageCell, body]);
  });

  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Carousel', cells });
  element.replaceWith(block);
}
