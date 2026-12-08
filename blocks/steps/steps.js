import { createOptimizedPicture } from '../../scripts/aem.js';
import { groupRowsByTab, buildTabList } from '../../scripts/block-tabs.js';

/*
 * Steps: orange numbered stepper (How to apply / Steps to use) with an optional
 * image and CTA. Optional "Tab | label" rows split the steps into tabs
 * (same convention as calculator-loan-emi). Rows before the first Tab row are shared.
 */

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

const isLinkOnly = (row) => {
  const links = [...row.querySelectorAll('a[href]')];
  return links.length > 0 && links.map(text).join(' ') === text(row);
};

function buildMedia(row) {
  const img = row.querySelector('img');
  const media = document.createElement('div');
  media.className = 'steps-media';
  const url = new URL(img.src, window.location.href);
  if (url.origin === window.location.origin && !/\.svg$/i.test(url.pathname)) {
    media.append(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  } else {
    // EDS leaves <img> inside <p> unwrapped: wrap it in <picture>
    const picture = img.closest('picture') || document.createElement('picture');
    if (!picture.contains(img)) picture.append(img);
    media.append(picture);
  }
  return media;
}

function buildCta(row) {
  const cta = document.createElement('p');
  cta.className = 'steps-cta';
  row.querySelectorAll('a[href]').forEach((a) => {
    a.classList.add('button');
    cta.append(a);
  });
  return cta;
}

function trackProgress(items) {
  if (!items.length || !window.IntersectionObserver) return;
  const setActive = (index) => {
    items.forEach((item, i) => {
      item.classList.toggle('steps-item-done', i < index);
      item.classList.toggle('steps-item-active', i === index);
    });
  };
  setActive(0);
  // A step becomes active when it crosses the middle of the viewport
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActive(items.indexOf(entry.target));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  items.forEach((item) => observer.observe(item));
}

/** Builds the content of one stepper (one tab or the whole block). */
function buildStepper(rows) {
  const fragment = document.createElement('div');
  fragment.className = 'steps-panel';
  const list = document.createElement('ol');
  list.className = 'steps-list';
  const extras = [];

  rows.forEach((row) => {
    if (!text(row) && !row.querySelector('img')) return;
    if (row.querySelector('img') && !text(row)) {
      extras.push(buildMedia(row));
      return;
    }
    if (isLinkOnly(row)) {
      extras.push(buildCta(row));
      return;
    }
    const item = document.createElement('li');
    item.className = 'steps-item';
    const marker = document.createElement('span');
    marker.className = 'steps-marker';
    marker.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    body.className = 'steps-text';
    [...row.children].forEach((cell) => body.append(...cell.childNodes));
    item.append(marker, body);
    list.append(item);
  });

  if (list.children.length) fragment.append(list);
  fragment.append(...extras);
  trackProgress([...list.children]);
  return fragment;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  const { shared, tabs } = groupRowsByTab([...block.children]);
  const children = [];

  if (tabs.length) {
    const panels = tabs.map((tab) => buildStepper(tab.rows));
    block.classList.add('steps-tabbed');
    children.push(buildTabList('steps', tabs.map((t) => t.label), panels), ...panels);
    if (shared.length) {
      const common = buildStepper(shared);
      common.classList.add('steps-shared');
      children.push(common);
    }
  } else {
    children.push(buildStepper(shared));
  }
  block.replaceChildren(...children);
}
