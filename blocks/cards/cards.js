import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * A paragraph whose only content is one link (e.g. "DETAILS", "View Interest Rate").
 * @param {Element} p
 * @returns {boolean}
 */
function isCtaParagraph(p) {
  const links = p.querySelectorAll('a');
  return links.length === 1 && p.textContent.trim() === links[0].textContent.trim();
}

/**
 * Wraps the whole card in its link so the full surface is clickable,
 * unwrapping the original link to avoid nested anchors.
 * @param {Element} li
 * @param {Element} link
 */
function wrapCardInLink(li, link) {
  const wrapper = document.createElement('a');
  wrapper.href = link.href;
  wrapper.className = 'cards-card-link';
  const parent = link.parentElement;
  while (link.firstChild) parent.insertBefore(link.firstChild, link);
  link.remove();
  while (li.firstChild) wrapper.append(li.firstChild);
  li.append(wrapper);
}

export default function decorate(block) {
  const isFeature = block.classList.contains('cards-feature');
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1
        && (div.querySelector('picture') || div.querySelector(':scope > p > img'))) {
        div.className = 'cards-card-image';
      } else {
        div.className = 'cards-card-body';
        const tag = div.querySelector(':scope > p:first-child');
        if (tag && !tag.querySelector('a, img')) tag.classList.add('tag-pill');
      }
    });

    if (isFeature) {
      // Feature cards: a call-to-action paragraph stays a visible link;
      // a linked heading makes the whole tile clickable (with arrow icon).
      const ctas = [...li.querySelectorAll('.cards-card-body > p')].filter(isCtaParagraph);
      ctas.forEach((p) => p.classList.add('cards-card-cta'));
      if (ctas.length) li.classList.add('cards-card-has-cta');
      const headingLink = li.querySelector('.cards-card-body :is(h2, h3, h4, h5, h6) a');
      if (headingLink && !ctas.length) {
        li.classList.add('cards-card-linked');
        wrapCardInLink(li, headingLink);
      }
    } else {
      // Wrap entire card in its link for full-surface clickability
      const link = li.querySelector('.cards-card-body a');
      if (link) wrapCardInLink(li, link);
    }
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => {
    const optimizedPic = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    img.closest('picture').replaceWith(optimizedPic);
  });
  if (isFeature && ul.querySelector('.cards-card-has-cta')) block.classList.add('cards-feature-cta');
  block.textContent = '';
  block.append(ul);
}
