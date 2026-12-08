/* eslint-disable */
/* global WebImporter */

/**
 * Parser for quote-review (ICICI Bank).
 * Base: quote. Target block: blocks/quote-review ("Quote Review").
 * Selector: .reviews-widget .common-slider__card (all cards of one slider list become one block)
 * Rows: [quotation], [attribution: avatar initial, reviewer name, rating as
 * separate paragraphs]. The decorative SVG avatar circle is dropped (the block
 * renders the initial itself); screen-reader-only "Rating:" / "stars" labels
 * are not content.
 * Several cards: one row per review, quotation | attribution.
 */

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function para(document, text) {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
}

function readCard(card, document) {
  const quoteSrc = card.querySelector('.common-slider__complaint, blockquote, .review-text');
  const quoteParas = quoteSrc
    ? [...quoteSrc.querySelectorAll('p')].map((p) => clean(p.textContent)).filter(Boolean)
    : [];
  if (!quoteParas.length && quoteSrc && clean(quoteSrc.textContent)) quoteParas.push(clean(quoteSrc.textContent));

  const initial = clean((card.querySelector('.common-slider__avatar-letter') || {}).textContent);
  const nameEl = card.querySelector('.common-slider__name, h3, h4');
  const name = clean(nameEl && nameEl.textContent);
  const ratingEl = card.querySelector('.common-slider__rating');
  const rating = clean(ratingEl && ratingEl.textContent);

  if (!quoteParas.length && !name) return null;

  const attribution = [];
  if (initial) attribution.push(para(document, initial.charAt(0)));
  if (name) attribution.push(para(document, name));
  if (rating) attribution.push(para(document, rating));

  return {
    quote: quoteParas.length ? quoteParas.map((t) => para(document, t)) : '',
    attribution: attribution.length ? attribution : '',
  };
}

/**
 * Review cards are <li> items of a slider list. Replacing each <li> with a table leaves tables
 * directly inside a <ul> (invalid markup that merges them), so the whole list becomes one block:
 * a single review gives the two-row form, several reviews give one row per review
 * (quotation | attribution). Later cards of an already replaced list are no longer in the page.
 */
export default function parse(element, { document }) {
  if (element.closest('table') || !element.isConnected) return;

  const isCard = element.matches('.common-slider__card, li');
  const list = isCard ? element.closest('ul, ol') : null;
  const scope = list || element;
  const cards = isCard && !list
    ? [element]
    : [...scope.querySelectorAll('.common-slider__card')];
  if (!cards.length) return;

  const reviews = cards.map((card) => readCard(card, document)).filter(Boolean);
  if (!reviews.length) return;

  const cells = reviews.length === 1
    ? [[reviews[0].quote], [reviews[0].attribution]]
    : reviews.map((r) => [r.quote, r.attribution]);

  scope.replaceWith(WebImporter.Blocks.createBlock(document, { name: 'Quote Review', cells }));
}
