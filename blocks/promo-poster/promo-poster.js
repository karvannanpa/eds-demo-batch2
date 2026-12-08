import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Promo (poster): centred app-download / brand poster with a gradient-text heading,
 * optional text, an optional QR code image (desktop) and app store badge links (mobile).
 * Rows: heading | text (optional) | QR image + store badge links (optional, any cells).
 * More than two image links (e.g. country flags) make a labelled link list instead,
 * with the standalone image as an illustration (source .poster__country).
 */

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

function toPicture(img) {
  const url = new URL(img.src, window.location.href);
  if (url.origin === window.location.origin && !/\.svg$/i.test(url.pathname)) {
    return createOptimizedPicture(img.src, img.alt, false, [{ width: '400' }]);
  }
  // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
  const picture = img.closest('picture') || document.createElement('picture');
  if (!picture.contains(img)) picture.append(img);
  return picture;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  // heading and text become direct children: the block itself is the flex layout
  const content = [];
  const badges = document.createElement('ul');
  badges.className = 'promo-poster-badges';
  let qr = null;

  [...block.children].forEach((row) => {
    // Store badges: links wrapping an image
    row.querySelectorAll('a[href]').forEach((a) => {
      const img = a.querySelector('img');
      if (!img) return;
      const li = document.createElement('li');
      a.classList.add('promo-poster-badge');
      a.replaceChildren(toPicture(img));
      if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', img.alt || text(a) || 'Download the app');
      li.append(a);
      badges.append(li);
    });

    // QR code: a standalone (unlinked) image
    row.querySelectorAll('img').forEach((img) => {
      if (img.closest('a') || qr) return;
      qr = document.createElement('div');
      qr.className = 'promo-poster-qr';
      qr.append(toPicture(img));
    });

    [...row.children].forEach((cell) => {
      [...cell.children].forEach((child) => {
        if (/^H[1-6]$/.test(child.tagName)) {
          child.classList.add('promo-poster-heading');
          content.push(child);
        } else if (text(child) && !child.querySelector('img')) {
          child.classList.add('promo-poster-text');
          content.push(child);
        }
      });
      // Text authored directly in the cell (no <p>)
      if (!cell.children.length && text(cell)) {
        const p = document.createElement('p');
        p.className = 'promo-poster-text';
        p.textContent = text(cell);
        content.push(p);
      }
    });
  });

  // Link list (source .poster__country, e.g. flags of the overseas branches): more than two
  // image links. Each link shows its image alt as a visible label, and the standalone
  // image is a decorative illustration beside the heading instead of a QR code.
  if (badges.children.length > 2) {
    badges.className = 'promo-poster-links';
    badges.querySelectorAll('a').forEach((a) => {
      const img = a.querySelector('img');
      const label = document.createElement('span');
      label.className = 'promo-poster-link-label';
      label.textContent = (img && img.alt) || a.getAttribute('aria-label') || '';
      if (img) img.alt = '';
      a.removeAttribute('aria-label');
      a.classList.replace('promo-poster-badge', 'promo-poster-link');
      a.append(label);
    });
    if (qr) qr.className = 'promo-poster-illustration';
    block.classList.add('promo-poster-list');
    block.replaceChildren(...content, ...(qr ? [qr] : []), badges);
    return;
  }

  const children = [...content];
  if (qr) {
    block.classList.add('promo-poster-has-qr');
    children.push(qr);
  }
  if (badges.children.length) children.push(badges);
  // app-download poster (QR and/or store badges) vs. plain heading + text statement
  if (qr || badges.children.length) block.classList.add('promo-poster-cta');
  block.replaceChildren(...children);
}
