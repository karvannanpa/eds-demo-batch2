import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Returns the authored image of a cell as a <picture>.
 * EDS only wraps images that are direct children of a div, so a bare
 * <img> inside a <p> is wrapped in a new <picture> here.
 * @param {Element} cell
 * @returns {Element|null}
 */
function extractPicture(cell) {
  const picture = cell.querySelector('picture');
  if (picture) return picture;
  const img = cell.querySelector('img');
  if (!img) return null;
  const pic = document.createElement('picture');
  pic.append(img);
  return pic;
}

function optimizePicture(picture) {
  const img = picture.querySelector('img');
  if (!img) return picture;
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return picture;
  const optimized = createOptimizedPicture(img.src, img.alt, true, [
    { media: '(min-width: 900px)', width: '1200' },
    { width: '750' },
  ]);
  picture.replaceWith(optimized);
  return optimized;
}

/**
 * Hero (split): text column + side image column on a coloured band.
 * Rows: [image], [content]. Either order is accepted; missing image is fine.
 * @param {Element} block
 */
export default function decorate(block) {
  const cells = [...block.children].map((row) => row.querySelector(':scope > div') || row);

  let picture = null;
  let content = null;
  cells.forEach((cell) => {
    const hasText = cell.textContent.trim().length > 0;
    if (!picture && (cell.querySelector('picture, img')) && !hasText) {
      picture = extractPicture(cell);
    } else if (!content && hasText) {
      content = cell;
    } else if (!picture && cell.querySelector('picture, img')) {
      // image authored inside the content cell
      picture = extractPicture(cell);
    }
  });

  const contentCol = document.createElement('div');
  contentCol.className = 'hero-split-content';
  if (content) contentCol.append(...content.childNodes);

  // Breadcrumb: a plain-link paragraph (not a button) authored before the heading
  const heading = contentCol.querySelector('h1, h2');
  const firstP = contentCol.querySelector(':scope > p');
  const beforeHeading = heading && firstP
    && [...contentCol.children].indexOf(firstP) < [...contentCol.children].indexOf(heading);
  if (beforeHeading && firstP.querySelector('a') && !firstP.querySelector('strong, em, img')) {
    firstP.classList.add('hero-split-breadcrumb');
    firstP.classList.remove('button-container');
    firstP.querySelectorAll('a').forEach((a) => a.classList.remove('button', 'primary', 'secondary'));
  }

  // Feature line: "A | B | C" -> one span per item (separators drawn in CSS)
  const features = [...contentCol.querySelectorAll(':scope > p')]
    .find((p) => !p.querySelector('a, img') && p.textContent.includes('|'));
  if (features) {
    features.classList.add('hero-split-features');
    const items = features.textContent.split('|').map((t) => t.trim()).filter(Boolean);
    features.replaceChildren(...items.map((text) => {
      const span = document.createElement('span');
      span.className = 'hero-split-feature';
      span.textContent = text;
      return span;
    }));
  }

  // Description: plain paragraphs between the heading and the feature line are
  // collapsed behind a "Know more" toggle at the end of the feature line (source behaviour)
  if (features && heading) {
    const kids = [...contentCol.children];
    const from = kids.indexOf(heading);
    const to = kids.indexOf(features);
    const desc = kids.slice(from + 1, to).filter((el) => el.tagName === 'P'
      && !el.classList.contains('hero-split-breadcrumb') && !el.querySelector('a, img'));
    if (desc.length) {
      const descId = `hero-split-desc-${Math.random().toString(36).slice(2, 8)}`;
      const descWrap = document.createElement('div');
      descWrap.className = 'hero-split-description';
      descWrap.id = descId;
      descWrap.hidden = true;
      desc[0].before(descWrap);
      descWrap.append(...desc);

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'hero-split-toggle';
      toggle.setAttribute('aria-controls', descId);
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Know more';
      toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', String(!expanded));
        toggle.textContent = expanded ? 'Know more' : 'Read less';
        descWrap.hidden = expanded;
      });
      features.append(toggle);
    }
  }

  // CTA row: reuse the global .button-group (or group the CTA paragraphs ourselves)
  const group = contentCol.querySelector(':scope > .button-group');
  if (group) {
    group.classList.add('hero-split-actions');
  } else {
    const ctas = [...contentCol.querySelectorAll(':scope > p')]
      .filter((p) => !p.classList.contains('hero-split-breadcrumb')
        && (p.classList.contains('button-wrapper') || p.classList.contains('button-container')
          || p.querySelector(':scope > strong > a, :scope > em > a')));
    if (ctas.length) {
      const actions = document.createElement('div');
      actions.className = 'hero-split-actions';
      ctas[0].before(actions);
      actions.append(...ctas);
    }
  }

  const children = [contentCol];
  if (picture) {
    const media = document.createElement('div');
    media.className = 'hero-split-media';
    media.append(optimizePicture(picture));
    children.push(media);
  } else {
    block.classList.add('hero-split-no-image');
  }
  block.replaceChildren(...children);
}
