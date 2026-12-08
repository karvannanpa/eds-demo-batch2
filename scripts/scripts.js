import {
  buildBlock,
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
} from './aem.js';

/**
 * Resolves a fragment name (e.g. 'nav') to the correct content path.
 * Derives the content root from the current page path so fragments work
 * whether content is served from root (/) or a sub-path (/content/).
 */
export function getContentRoot() {
  // nav and footer live at the content root, never next to pages in subfolders:
  // locally pages are served under /content/ (e.g. /content/personal-banking/loans/home-loan
  // → /content), on aem.page / aem.live they are served from the site root (→ '').
  const { pathname } = window.location;
  return pathname === '/content' || pathname.startsWith('/content/') ? '/content' : '';
}

/** Shared brand logo SVG + text used by header and footer */
export const BRAND_LOGO = `<span class="nav-logo-icon" aria-hidden="true">
  <svg width="100%" height="100%" viewBox="0 0 33 33" preserveAspectRatio="xMidYMid meet">
    <path d="M28,0H5C2.24,0,0,2.24,0,5v23c0,2.76,2.24,5,5,5h23c2.76,0,5-2.24,5-5V5c0-2.76-2.24-5-5-5ZM29,17c-6.63,0-12,5.37-12,12h-1c0-6.63-5.37-12-12-12v-1c6.63,0,12-5.37,12-12h1c0,6.63,5.37,12,12,12v1Z" fill="currentColor"/>
  </svg>
</span><span class="nav-logo-text">WKND<br>Adventures</span>`;

/**
 * Builds hero block and prepends to main in a new section.
 * @param {Element} main The container element
 */
function buildHeroBlock(main) {
  const h1 = main.querySelector('h1');
  const picture = main.querySelector('picture');
  // eslint-disable-next-line no-bitwise
  if (h1 && picture && (h1.compareDocumentPosition(picture) & Node.DOCUMENT_POSITION_PRECEDING)) {
    // Don't auto-build a hero when the h1 or picture is already inside an authored block
    // (e.g. hero, hero-split): blocks are the classed divs directly inside a section.
    const inBlock = (el) => el.closest('.hero, main > div > div[class]');
    if (inBlock(h1) || inBlock(picture)) {
      return; // Don't create a duplicate hero block
    }
    const section = document.createElement('div');
    section.append(buildBlock('hero', { elems: [picture, h1] }));
    main.prepend(section);
  }
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    buildHeroBlock(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');

    // In styled sections (dark/accent), standalone links become buttons
    const styledSection = p.closest('.section.dark, .section.accent');
    if (!strong && !em && !styledSection) return;

    a.title = a.title || text;
    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else if (em) {
      a.classList.add('secondary');
      em.replaceWith(a);
    } else {
      // Bare link in styled section → primary button
      a.classList.add('primary');
    }
  });
}

/**
 * Fix button variants and group adjacent buttons.
 * Runs during eager phase so hero buttons don't shift after first paint.
 * @param {Element} main The main element
 */
function decorateButtonVariants(main) {
  // In dark and accent sections, make the second consecutive button secondary
  main.querySelectorAll(':scope > .section.dark, :scope > .section.accent').forEach((section) => {
    section.querySelectorAll('.default-content-wrapper').forEach((wrapper) => {
      const btnWrappers = [...wrapper.querySelectorAll(':scope > p.button-wrapper')];
      for (let i = 1; i < btnWrappers.length; i += 1) {
        if (btnWrappers[i].previousElementSibling === btnWrappers[i - 1]) {
          const btn = btnWrappers[i].querySelector('a.button.primary');
          if (btn) {
            btn.classList.remove('primary');
            btn.classList.add('secondary');
          }
        }
      }
    });
  });

  // Group adjacent button-wrappers into a flex container
  main.querySelectorAll('p.button-wrapper').forEach((wrapper) => {
    if (wrapper.parentElement.classList.contains('button-group')) return;
    const next = wrapper.nextElementSibling;
    if (next && next.classList.contains('button-wrapper')) {
      const group = document.createElement('div');
      group.className = 'button-group';
      wrapper.parentNode.insertBefore(group, wrapper);
      group.append(wrapper);
      let sibling = group.nextElementSibling;
      while (sibling && sibling.classList.contains('button-wrapper')) {
        const nextSibling = sibling.nextElementSibling;
        group.append(sibling);
        sibling = nextSibling;
      }
    }
  });
}

/**
 * Splits `split` sections into two columns, whatever the order of their content.
 * The second column starts at the second top-level h2 of the section; everything
 * before it goes in the first column. Sections that do not hold exactly two
 * h2-led groups are left as a single column (a plain card).
 * Also marks, inside the columns, standalone text links (`split-link`) and the
 * short label row between a heading and a block (`split-label`, a tab pill).
 * Runs after decorateBlocks so the new column divs are not mistaken for blocks.
 * @param {Element} main The main element
 */
function decorateSplitSections(main) {
  main.querySelectorAll(':scope > .section.split').forEach((section) => {
    const headings = [...section.querySelectorAll(':scope > .default-content-wrapper > h2')];
    // Without two h2 groups, a section made of exactly two blocks (e.g. two redirect tiles whose
    // titles live in the blocks) splits at the second block
    const blockWrappers = [...section.children]
      .filter((el) => !el.classList.contains('default-content-wrapper'));
    const blocksOnly = headings.length === 0 && blockWrappers.length === 2
      && blockWrappers.length === section.children.length;
    if (headings.length !== 2 && !blocksOnly) return;
    const pivot = blocksOnly ? blockWrappers[1] : headings[1];
    let asideStart = blocksOnly ? pivot : pivot.parentElement;
    if (!blocksOnly && pivot.previousElementSibling) {
      // the heading shares a wrapper with first-column content: split the wrapper
      const rest = document.createElement('div');
      rest.className = 'default-content-wrapper';
      let node = pivot;
      while (node) {
        const next = node.nextSibling;
        rest.append(node);
        node = next;
      }
      asideStart.after(rest);
      asideStart = rest;
    }
    const children = [...section.children];
    const index = children.indexOf(asideStart);
    const columns = [children.slice(0, index), children.slice(index)].map((items, i) => {
      const column = document.createElement('div');
      column.className = `split-column ${i ? 'split-aside' : 'split-main'}`;
      column.append(...items);
      return column;
    });
    section.append(...columns);

    section.querySelectorAll('.default-content-wrapper > p').forEach((p) => {
      const links = p.querySelectorAll('a');
      const text = p.textContent.trim();
      if (links.length === 1 && !links[0].classList.contains('button')
        && links[0].textContent.trim() === text) {
        p.classList.add('split-link');
      } else if (!links.length && !p.querySelector('img, picture') && text
        && text.split(/\s+/).length <= 6
        && p.previousElementSibling?.tagName === 'H2' && !p.nextElementSibling
        && p.parentElement.nextElementSibling?.querySelector(':scope > .block')) {
        p.classList.add('split-label');
      }
    });
  });
}

/**
 * Marks default-content lists whose items all start with an icon and hold a heading
 * (icon + title + text) so they render as a grid of feature cards (`icon-cards`).
 * @param {Element} main The main element
 */
function decorateIconLists(main) {
  main.querySelectorAll('.default-content-wrapper > ul').forEach((ul) => {
    const items = [...ul.children];
    const isIconCard = (li) => {
      const first = li.firstElementChild;
      return first?.tagName === 'P' && first.querySelector('picture, img')
        && !first.textContent.trim() && li.querySelector(':scope > h3, :scope > h4');
    };
    if (items.length && items.every(isIconCard)) ul.classList.add('icon-cards');
  });
}

/**
 * Page-level tabs (e.g. "Get started / Explore all / Manage card" under the hero).
 * Authoring: every section of a page-level tab gets a "Page Tab" row in its Section Metadata
 * whose value is the tab label (Page Tab | Get started). Consecutive sections with the same label
 * form one tab panel; a run of consecutive sections that all have a Page Tab forms one tab set,
 * with its tab bar rendered right before the first of them. The first tab is active.
 * The sections stay direct children of main (all section styles keep applying); the sections of
 * inactive tabs get the `hidden` attribute. Independent of the per-section `tabs` style
 * (decorateTabSections), which can be used inside a page tab.
 * Runs in the eager phase (before the sections load) so hidden panels never flash.
 * @param {Element} main The main element
 */
function decoratePageTabs(main) {
  const sections = [...main.querySelectorAll(':scope > .section[data-page-tab]')];
  // Tab sets: runs of consecutive page-tab sections
  const sets = [];
  sections.forEach((section) => {
    const set = sets[sets.length - 1];
    const prev = set && set[set.length - 1];
    if (prev && prev.nextElementSibling === section) set.push(section);
    else sets.push([section]);
  });

  sets.forEach((set, si) => {
    // Tabs in order of first appearance: { label, sections }
    const tabs = [];
    set.forEach((section) => {
      const label = section.dataset.pageTab.trim();
      let tab = tabs.find((t) => t.label === label);
      if (!tab) {
        tab = { label, sections: [] };
        tabs.push(tab);
      }
      tab.sections.push(section);
    });
    if (tabs.length < 2) return;

    const bar = document.createElement('div');
    bar.className = 'page-tabs';
    const list = document.createElement('div');
    list.className = 'page-tabs-list';
    list.setAttribute('role', 'tablist');
    bar.append(list);

    const select = (index, focus) => {
      tabs.forEach((tab, ti) => {
        const active = ti === index;
        tab.button.setAttribute('aria-selected', active);
        tab.button.tabIndex = active ? 0 : -1;
        tab.sections.forEach((section) => { section.hidden = !active; });
      });
      if (focus) tabs[index].button.focus();
    };

    tabs.forEach((tab, ti) => {
      const slug = tab.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `${ti + 1}`;
      const id = `page-tab-${si + 1}-${slug}`;
      // `tabs` sections become panels of their own tab widget (decorateTabSections)
      const panels = tab.sections.filter((s) => !s.classList.contains('tabs'));
      tab.sections.forEach((section) => section.classList.add('page-tab-panel'));
      panels.forEach((section, pi) => {
        if (!section.id) section.id = `${id}-panel-${pi + 1}`;
        section.setAttribute('role', 'tabpanel');
        section.setAttribute('aria-labelledby', id);
      });
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-tabs-tab';
      button.id = id;
      button.textContent = tab.label;
      button.setAttribute('role', 'tab');
      if (panels.length) button.setAttribute('aria-controls', panels.map((s) => s.id).join(' '));
      button.addEventListener('click', () => select(ti, false));
      tab.button = button;
      list.append(button);
    });

    list.addEventListener('keydown', (e) => {
      const index = tabs.findIndex((t) => t.button === e.target);
      if (index < 0) return;
      const last = tabs.length - 1;
      const next = {
        ArrowRight: index === last ? 0 : index + 1,
        ArrowLeft: index === 0 ? last : index - 1,
        Home: 0,
        End: last,
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(next, true);
    });

    // First tab active, unless the URL hash points into another tab
    const { hash } = window.location;
    let target = null;
    try {
      target = hash ? document.getElementById(decodeURIComponent(hash.substring(1))) : null;
    } catch { /* malformed hash */ }
    const hashTab = target ? tabs.findIndex((t) => t.sections.some((s) => s.contains(target))) : -1;
    select(Math.max(hashTab, 0), false);
    set[0].before(bar);
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
  decorateButtonVariants(main);
  decorateIconLists(main);
  decorateSplitSections(main);
  decoratePageTabs(main);

  // Tag pills: first <p> in dark/accent sections (eyebrow labels)
  main.querySelectorAll(':scope > .section.dark > div > p:first-child, :scope > .section.accent > div > p:first-child').forEach((p) => {
    if (!p.querySelector('a, img') && !p.classList.contains('button-wrapper')) {
      p.classList.add('tag-pill');
    }
  });
}

// the intro is always removed after this long, even if scripts/intro.js or the header fail
const INTRO_SAFETY_MS = 6000;

/**
 * Page load intro (source body.animate-banner): an orange layer covers the page while the
 * header logo flies into place, see scripts/intro.js and the "Page load intro" styles.
 * Content-driven: as on the source, it plays on every visit of a page whose first block is
 * the home-style hero (hero-photo; source .hero-banner-v5), never with reduced motion.
 * The layer is added before the first paint so the page never flashes underneath it.
 * @param {Element} main The main element
 */
function startIntro(main) {
  if (!main.querySelector('.block')?.classList.contains('hero-photo')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  const overlay = document.createElement('div');
  overlay.className = 'intro-overlay';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.prepend(overlay);
  root.classList.add('intro-playing');

  let safety;
  const finish = () => {
    clearTimeout(safety);
    if (!overlay.isConnected) return;
    overlay.remove();
    root.classList.remove('intro-playing', 'intro-run');
    root.classList.add('intro-played');
  };
  safety = setTimeout(finish, INTRO_SAFETY_MS);
  import('./intro.js')
    .then(({ default: runIntro }) => runIntro(finish))
    .catch(finish);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    startIntro(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 1024 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Decorates consecutive sections with style=tabs into a tabbed container.
 * Each tabs section becomes a tab panel; the first heading in each becomes the tab label.
 * Runs after all sections are loaded so blocks inside panels are fully decorated.
 * @param {Element} main The main element
 */
function decorateTabSections(main) {
  const sections = [...main.querySelectorAll(':scope > .section.tabs')];
  if (!sections.length) return;

  // Group consecutive .tabs sections (of the same page-level tab, see decoratePageTabs)
  const groups = [];
  let current = [];
  sections.forEach((section) => {
    const prev = current[current.length - 1];
    if (prev && (prev.nextElementSibling !== section
      || prev.dataset.pageTab !== section.dataset.pageTab)) {
      groups.push(current);
      current = [];
    }
    current.push(section);
  });
  if (current.length) groups.push(current);

  groups.forEach((group) => {
    // Find the section heading that precedes the tab group
    // (e.g., "Browse by Activity" in a default-content-wrapper right before the first tab section)
    const firstTab = group[0];

    // Create tabs container
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'tabs-container';

    // Insert before the first tab section
    firstTab.parentNode.insertBefore(tabsContainer, firstTab);

    // Check for a heading section immediately before the tab group
    const prevSection = tabsContainer.previousElementSibling;
    if (prevSection && prevSection.classList.contains('section')
      && !prevSection.classList.contains('tabs')) {
      // Check if this section only has a heading (section title for the tabs)
      const wrappers = prevSection.querySelectorAll(':scope > .default-content-wrapper');
      const blocks = prevSection.querySelectorAll(':scope > [class*="-wrapper"]:not(.default-content-wrapper)');
      if (wrappers.length === 1 && blocks.length === 0) {
        const h2 = wrappers[0].querySelector('h2');
        if (h2 && wrappers[0].children.length === 1) {
          tabsContainer.append(wrappers[0]);
          prevSection.remove();
        }
      }
    }

    // Build tab list
    const tablist = document.createElement('div');
    tablist.className = 'tabs-list';
    tablist.setAttribute('role', 'tablist');

    // Sliding indicator (hidden until first interaction, CSS box-shadow handles default)
    const indicator = document.createElement('div');
    indicator.className = 'tabs-indicator';

    function moveIndicator(targetBtn) {
      const listRect = tablist.getBoundingClientRect();
      const btnRect = targetBtn.getBoundingClientRect();
      indicator.style.left = `${btnRect.left - listRect.left + tablist.scrollLeft}px`;
      indicator.style.right = `${listRect.width - (btnRect.left - listRect.left + tablist.scrollLeft + btnRect.width)}px`;
    }

    function activatePanels(button) {
      tabsContainer.querySelectorAll('[role=tabpanel]').forEach((panel) => {
        panel.setAttribute('aria-hidden', 'true');
      });
      tablist.querySelectorAll('[role=tab]').forEach((btn) => {
        btn.setAttribute('aria-selected', 'false');
        btn.setAttribute('tabindex', '-1');
      });
      button.setAttribute('aria-selected', 'true');
      button.setAttribute('tabindex', '0');
      button.focus();

      const panelId = button.getAttribute('aria-controls');
      const panel = tabsContainer.querySelector(`#${panelId}`);
      if (panel) panel.setAttribute('aria-hidden', 'false');
    }

    function selectTab(button) {
      // On first interaction, snap indicator to current tab, enable transition, then animate
      if (!tablist.classList.contains('tabs-animated')) {
        tablist.classList.add('tabs-animated');
        const prev = tablist.querySelector('[aria-selected="true"]');
        if (prev) moveIndicator(prev);
        // Wait one frame so the snap paints, then enable transition and move
        requestAnimationFrame(() => {
          indicator.style.transition = 'left 0.3s ease, right 0.3s ease';
          activatePanels(button);
          moveIndicator(button);
        });
        return;
      }

      activatePanels(button);
      moveIndicator(button);
    }

    // Build tab panels
    group.forEach((section, i) => {
      const heading = section.querySelector(':scope > .default-content-wrapper > h2, :scope > .default-content-wrapper > h3');
      const label = heading ? heading.textContent.trim() : `Tab ${i + 1}`;
      const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (heading) heading.remove();

      const button = document.createElement('button');
      button.className = 'tabs-tab';
      button.id = `tab-${id}`;
      button.textContent = label;
      button.setAttribute('aria-controls', `tabpanel-${id}`);
      button.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      button.setAttribute('role', 'tab');
      button.setAttribute('type', 'button');
      button.setAttribute('tabindex', i === 0 ? '0' : '-1');
      button.addEventListener('click', () => selectTab(button));
      tablist.append(button);

      section.setAttribute('role', 'tabpanel');
      section.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
      section.setAttribute('aria-labelledby', `tab-${id}`);
      section.id = `tabpanel-${id}`;
      section.classList.add('tabs-panel');
      tabsContainer.append(section);
    });

    // Keyboard navigation: arrow keys, Home, End
    tablist.addEventListener('keydown', (e) => {
      const tabs = [...tablist.querySelectorAll('[role=tab]')];
      const idx = tabs.indexOf(e.target);
      if (idx < 0) return;

      let next;
      switch (e.key) {
        case 'ArrowRight': next = (idx + 1) % tabs.length; break;
        case 'ArrowLeft': next = (idx - 1 + tabs.length) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      e.preventDefault();
      selectTab(tabs[next]);
    });

    tablist.append(indicator);

    // Insert tablist after heading wrapper (if present), otherwise at the start
    const headingWrapper = tabsContainer.querySelector(':scope > .default-content-wrapper');
    if (headingWrapper) {
      headingWrapper.after(tablist);
    } else {
      tabsContainer.prepend(tablist);
    }
  });
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  // Post-load decorations
  decorateTabSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();

  // scroll-in reveal of below-the-fold areas (after the tab groups are built)
  import('./scroll-reveal.js')
    .then(({ default: initScrollReveal }) => initScrollReveal(main))
    // eslint-disable-next-line no-console
    .catch((error) => console.error('Scroll reveal failed', error));
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  // eslint-disable-next-line import/no-cycle
  window.setTimeout(() => import('./delayed.js'), 3000);
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
