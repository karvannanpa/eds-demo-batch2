import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Cards (video carousel): full-width video slides (thumbnail left, text right)
 * that rotate every 5 seconds, with Previous / Pause / Next controls.
 * Rows: [image, body] per slide. Body: category line ("Personal | Pockets"),
 * heading with the title link, optional text.
 *
 * Autoplay pauses while the pointer is over the carousel or focus is inside it,
 * stops when the visitor presses Pause, and never starts by itself under
 * prefers-reduced-motion (the visitor can still start it with the Play button).
 * The heart button saves a video in localStorage; the key is shared with
 * cards-video-library, whose Favourites filter shows the same videos.
 */

const DELAY = 5000;
const FAVOURITES_KEY = 'icici-video-favourites';
const FAVOURITES_EVENT = 'icici-video-favourites-change';

let instanceCount = 0;

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

const videoId = (href) => {
  try {
    return new URL(href, window.location.href).pathname.replace(/\/$/, '');
  } catch {
    return href;
  }
};

function readFavourites() {
  try {
    const list = JSON.parse(window.localStorage.getItem(FAVOURITES_KEY) || '[]');
    return new Set(Array.isArray(list) ? list : []);
  } catch {
    return new Set();
  }
}

function writeFavourites(set) {
  try {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify([...set]));
  } catch {
    // storage full or disabled: the heart still toggles for this page view
  }
  window.dispatchEvent(new CustomEvent(FAVOURITES_EVENT));
}

function optimizeImage(cell) {
  const img = cell.querySelector('img');
  if (!img) return;
  let picture = img.closest('picture');
  // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
  if (!picture) {
    picture = document.createElement('picture');
    picture.append(img);
  }
  cell.replaceChildren(picture);
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
  picture.replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
}

/** Classifies the body cell; returns the title link (if any). */
function decorateBody(body) {
  const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
  const children = [...body.children];
  const headingIndex = heading ? children.findIndex((c) => c.contains(heading)) : -1;
  let category = null;
  children.forEach((child, i) => {
    if (child.tagName !== 'P') return;
    if (!text(child) && !child.querySelector('img')) {
      child.remove();
      return;
    }
    // first plain paragraph before the heading is the category line
    const beforeHeading = headingIndex < 0 || i < headingIndex;
    if (!category && beforeHeading && !child.querySelector('a')) {
      category = child;
      child.classList.add('cards-video-carousel-category');
      return;
    }
    child.classList.add('cards-video-carousel-text');
  });
  if (heading) heading.classList.add('cards-video-carousel-title');
  return (heading && heading.querySelector('a[href]')) || body.querySelector('a[href]');
}

function favouriteButton(id, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'cards-video-carousel-favourite';
  button.setAttribute('aria-label', `Save to favourites: ${title}`);
  button.setAttribute('aria-pressed', String(readFavourites().has(id)));
  button.dataset.video = id;
  button.addEventListener('click', () => {
    const favourites = readFavourites();
    if (favourites.has(id)) favourites.delete(id);
    else favourites.add(id);
    writeFavourites(favourites);
  });
  return button;
}

function controlButton(className, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  instanceCount += 1;
  const id = `cards-video-carousel-${instanceCount}`;

  const track = document.createElement('ul');
  track.className = 'cards-video-carousel-track';
  track.id = `${id}-track`;

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-video-carousel-slide';
    let image = null;
    let body = null;
    [...row.children].forEach((cell) => {
      const hasImage = cell.querySelector('picture, img');
      if (hasImage && !text(cell) && !image) {
        image = cell;
        cell.className = 'cards-video-carousel-image';
        optimizeImage(cell);
      } else if (!body) {
        body = cell;
        cell.className = 'cards-video-carousel-body';
      } else {
        // extra cells: merge into the body
        body.append(...cell.childNodes);
        return;
      }
      li.append(cell);
    });
    if (!text(li) && !li.querySelector('img')) return;

    const link = body ? decorateBody(body) : null;
    if (link && image && !image.querySelector('a')) {
      // thumbnail opens the same video; keep a single tab stop per slide
      const a = document.createElement('a');
      a.href = link.href;
      a.tabIndex = -1;
      a.setAttribute('aria-hidden', 'true');
      a.append(...image.childNodes);
      image.append(a);
    }
    if (link && body) {
      const actions = document.createElement('div');
      actions.className = 'cards-video-carousel-actions';
      actions.append(favouriteButton(videoId(link.href), text(link)));
      body.append(actions);
    }
    track.append(li);
  });

  const slides = [...track.children];
  block.replaceChildren(track);

  const syncFavourites = () => {
    const favourites = readFavourites();
    block.querySelectorAll('.cards-video-carousel-favourite').forEach((button) => {
      button.setAttribute('aria-pressed', String(favourites.has(button.dataset.video)));
    });
  };
  window.addEventListener(FAVOURITES_EVENT, syncFavourites);
  window.addEventListener('storage', (e) => {
    if (e.key === FAVOURITES_KEY) syncFavourites();
  });

  if (slides.length < 2) return;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  if (!block.hasAttribute('aria-label')) block.setAttribute('aria-label', 'Featured videos');
  slides.forEach((slide, i) => {
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
  });

  // controls come first in reading order (rotation control before the slides)
  const nav = document.createElement('div');
  nav.className = 'cards-video-carousel-nav';
  const prev = controlButton('cards-video-carousel-prev', 'Previous slide');
  const toggle = controlButton('cards-video-carousel-toggle', 'Pause autoplay');
  const next = controlButton('cards-video-carousel-next', 'Next slide');
  [prev, toggle, next].forEach((b) => b.setAttribute('aria-controls', track.id));
  nav.append(prev, toggle, next);
  block.prepend(nav);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let timer = null;
  let stopped = reducedMotion.matches; // pressed Pause, or reduced motion
  let hovered = false;
  let focused = false;

  const playing = () => !stopped && !hovered && !focused && !document.hidden;

  const render = () => {
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle('cards-video-carousel-slide-active', active);
      slide.inert = !active;
    });
    toggle.setAttribute('aria-label', stopped ? 'Start autoplay' : 'Pause autoplay');
    toggle.classList.toggle('cards-video-carousel-toggle-paused', stopped);
    // announce slide changes only when they are not automatic
    track.setAttribute('aria-live', stopped ? 'polite' : 'off');
  };

  const goTo = (i, smooth = true) => {
    index = (i + slides.length) % slides.length;
    const behavior = smooth && !reducedMotion.matches ? 'smooth' : 'auto';
    track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior });
    render();
  };

  const schedule = () => {
    clearTimeout(timer);
    timer = null;
    if (!playing()) return;
    timer = setTimeout(() => {
      goTo(index + 1);
      schedule();
    }, DELAY);
  };

  prev.addEventListener('click', () => {
    goTo(index - 1);
    schedule();
  });
  next.addEventListener('click', () => {
    goTo(index + 1);
    schedule();
  });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    render();
    schedule();
  });

  // mouse only: a touch tap fires pointerenter without a matching pointerleave
  block.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = true;
    schedule();
  });
  block.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    hovered = false;
    schedule();
  });
  // keyboard focus pauses; a mouse click on Next must not stop the rotation
  block.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;
    focused = true;
    schedule();
  });
  block.addEventListener('focusout', (e) => {
    if (block.contains(e.relatedTarget)) return;
    focused = false;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stopped = true;
    render();
    schedule();
  });

  // keep index in sync with swipe / scroll-snap
  let scrollTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const step = track.clientWidth || 1;
      const current = Math.round(track.scrollLeft / step);
      if (current !== index && current >= 0 && current < slides.length) {
        index = current;
        render();
        schedule();
      }
    }, 100);
  }, { passive: true });

  render();
  schedule();
}
