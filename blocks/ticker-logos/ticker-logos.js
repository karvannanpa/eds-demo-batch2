import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Ticker (logos): partner logo marquee that scrolls continuously.
 * Rows: one logo image per row or per cell (images may also share one cell).
 * The list is duplicated for the seamless loop; the copy is aria-hidden.
 * A pause/play button stops the motion (source .marquee-controls);
 * prefers-reduced-motion stops the animation (static, scrollable row).
 */

function toPicture(img) {
  const url = new URL(img.src, window.location.href);
  if (url.origin === window.location.origin && !/\.svg$/i.test(url.pathname)) {
    return createOptimizedPicture(img.src, img.alt, false, [{ width: '240' }]);
  }
  // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
  const picture = document.createElement('picture');
  picture.append(img);
  return picture;
}

function buildToggle(block) {
  const controls = document.createElement('div');
  controls.className = 'ticker-logos-controls';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ticker-logos-toggle';
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);

  const update = () => {
    const paused = block.classList.contains('paused');
    button.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    icon.className = paused ? 'ticker-logos-icon-play' : 'ticker-logos-icon-pause';
  };
  button.addEventListener('click', () => {
    block.classList.toggle('paused');
    update();
  });
  update();
  controls.append(button);
  return controls;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  const list = document.createElement('ul');
  list.className = 'ticker-logos-list';

  block.querySelectorAll('img').forEach((img) => {
    const li = document.createElement('li');
    li.className = 'ticker-logos-item';
    const link = img.closest('a[href]');
    const picture = toPicture(img);
    if (link) {
      const a = document.createElement('a');
      a.href = link.href;
      a.append(picture);
      li.append(a);
    } else {
      li.append(picture);
    }
    list.append(li);
  });

  if (!list.children.length) {
    block.replaceChildren();
    return;
  }

  const track = document.createElement('div');
  track.className = 'ticker-logos-track';
  const copy = list.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
  track.append(list, copy);

  const viewport = document.createElement('div');
  viewport.className = 'ticker-logos-viewport';
  viewport.append(track);

  // Constant speed: the CSS loop duration is the logo count times a per-logo step
  block.style.setProperty('--ticker-logos-count', list.children.length);
  block.replaceChildren(viewport, buildToggle(block));
}
