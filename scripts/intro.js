/*
 * Page load intro (source body.animate-banner, measured on icici.bank.in at 1440 and 390).
 * scripts.js has already put the orange layer (.intro-overlay) over the page and set
 * html.intro-playing; this module runs the timeline on the real header logo and ends it.
 *
 * Timeline from the moment the header logo is ready (styles: "Page load intro" in styles.css):
 *  0 - 0.5s     logo scales 0 -> 1 near the middle of the screen (linear)
 *  1.0 - 2.0s   logo flies into its header slot (linear: shrink 1.5 -> 1 by 1.3s, pause, glide)
 *  1.75 - 2.0s  header slides down from translateY(-86px) (linear)
 *  3.1s         the layer is removed at once; the hero text and search/chips then fade in
 *               (hero-photo.css). The source removes it 2.5s after DOMContentLoaded, which
 *               lands about 3.1s after its logo animation starts.
 * scripts.js also removes it after 6s whatever happens, and a keyboard Tab ends it at once
 * so focus never lands on content hidden under the layer.
 */

const END_MS = 3100;
// start without waiting any longer for a slow header (the layer still ends on time)
const LOGO_WAIT_MS = 1000;

/** Resolves once the decorated header shows its logo image (or never, if there is none). */
function logoReady() {
  return new Promise((resolve) => {
    const header = document.querySelector('header');
    if (!header) return;
    const check = () => {
      const img = header.querySelector('.header[data-block-status="loaded"] .nav-brand-link img');
      if (!img) return false;
      img.decode().catch(() => {}).then(resolve);
      return true;
    };
    if (check()) return;
    const observer = new MutationObserver(() => {
      if (check()) observer.disconnect();
    });
    observer.observe(header, { subtree: true, childList: true, attributes: true });
  });
}

/**
 * Runs the intro and calls finish() when it is over.
 * @param {Function} finish removes the layer and the intro classes (idempotent)
 */
export default async function runIntro(finish) {
  let endTimer;
  const listeners = new AbortController();
  const end = () => {
    clearTimeout(endTimer);
    listeners.abort();
    finish();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') end();
  }, { signal: listeners.signal });

  await Promise.race([
    logoReady(),
    new Promise((resolve) => { setTimeout(resolve, LOGO_WAIT_MS); }),
  ]);
  if (!document.documentElement.classList.contains('intro-playing')) return;
  document.documentElement.classList.add('intro-run');
  endTimer = setTimeout(end, END_MS);
}
