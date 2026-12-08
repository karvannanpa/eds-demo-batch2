/*
 * Shared scroll-in reveal (source .scroll-animate, clientlib-site module 69878).
 * A reveal area starts shrunk (scale .8, translateY 10%; opacity untouched) and grows back,
 * once, as soon as 10% of it is visible: 750ms linear keyframes, motion in the first 25%.
 * As on the source, both classes are removed 1s after the start (transform back to none).
 *
 * Content-driven: an area is the section (or the tab group) that holds one of the
 * components the source reveals, whatever the page:
 *  - a loan calculator (source .home-page-loan-calculator / product-eligibility container),
 *    and the "Open an Account" pills when they share a split section with it
 *  - product card carousels (source .card-suggestion-widget / .discover-product-deposits);
 *    the catalogue option (source .tab-card-list-widget) is not revealed on the source
 *  - posters (source .poster / .poster-component-country-variation)
 * Only areas below the fold when the observer is attached start shrunk, so nothing that is
 * already on screen (or the LCP) moves. Does nothing with prefers-reduced-motion: reduce.
 */

const REVEAL_COMPONENTS = [
  '.calculator-loan-emi',
  '.section.split .cards-links',
  '.cards-product:not(.catalogue)',
  '.promo-poster',
];

const DURATION = 1000; // source: classes removed 1s after the reveal starts

/**
 * @param {Element} main The main element
 */
export default function initScrollReveal(main) {
  if (!main || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const areas = new Set();
  main.querySelectorAll(REVEAL_COMPONENTS.join(',')).forEach((component) => {
    const area = component.closest('main > .tabs-container') || component.closest('main > .section');
    if (area) areas.add(area);
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      target.classList.add('scroll-reveal-animating');
      setTimeout(() => target.classList.remove('scroll-reveal', 'scroll-reveal-animating'), DURATION);
    });
  }, { threshold: 0.1 });

  areas.forEach((area) => {
    // skip hidden areas (inactive page tabs) and anything at or above the fold
    if (area.closest('[hidden]') || !area.getClientRects().length) return;
    if (area.getBoundingClientRect().top < window.innerHeight) return;
    area.classList.add('scroll-reveal');
    observer.observe(area);
  });
}
