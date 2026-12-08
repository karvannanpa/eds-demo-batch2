import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Cards (carousel): image + title + link cards shown one at a time with prev/next arrows.
 * Rows: [image, body] per card (image cell optional).
 * @param {Element} block
 */
export default function decorate(block) {
  const track = document.createElement('ul');
  track.className = 'cards-carousel-track';

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-carousel-card';
    [...row.children].forEach((cell) => {
      const hasImage = cell.querySelector('picture') || cell.querySelector(':scope > p > img, :scope > img');
      if (hasImage && !cell.textContent.trim()) {
        cell.className = 'cards-carousel-card-image';
        // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
        const img = cell.querySelector('img');
        if (img && !img.closest('picture')) {
          const pic = document.createElement('picture');
          pic.append(img);
          cell.replaceChildren(pic);
        }
      } else {
        cell.className = 'cards-carousel-card-body';
      }
      li.append(cell);
    });
    if (li.textContent.trim() || li.querySelector('img')) track.append(li);
  });

  track.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  const slides = [...track.children];
  block.replaceChildren(track);
  if (slides.length < 2) return;

  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  slides.forEach((slide, i) => {
    slide.setAttribute('aria-roledescription', 'slide');
    slide.setAttribute('aria-label', `${i + 1} of ${slides.length}`);
  });

  const nav = document.createElement('div');
  nav.className = 'cards-carousel-nav';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'cards-carousel-prev';
  prev.setAttribute('aria-label', 'Previous');
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'cards-carousel-next';
  next.setAttribute('aria-label', 'Next');
  nav.append(prev, next);
  block.append(nav);

  let index = 0;
  const update = () => {
    prev.disabled = index <= 0;
    next.disabled = index >= slides.length - 1;
    slides.forEach((slide, i) => slide.setAttribute('aria-hidden', i === index ? 'false' : 'true'));
  };
  const goTo = (i) => {
    index = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: 'smooth' });
    update();
  };

  prev.addEventListener('click', () => goTo(index - 1));
  next.addEventListener('click', () => goTo(index + 1));

  // Keep index in sync with swipe / scroll-snap
  let scrollTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      // slides are narrower than the track (next card peeks in): step = slide + gap
      const step = (slides[1].offsetLeft - slides[0].offsetLeft) || track.clientWidth || 1;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
      index = atEnd ? slides.length - 1 : Math.round(track.scrollLeft / step);
      update();
    }, 100);
  }, { passive: true });

  update();
}
