/*
 * Cards (redirect): full-surface link tiles, each a title, optional subtitle and an arrow.
 * Rows: one cell per tile: title (heading or <p><strong>), optional subtitle (heading or
 * paragraph), and the tile link as the last paragraph. Option "orange": orange tiles.
 * A tile holding several links (contact tile: title, then label + link paragraphs) is not one
 * whole-tile link: it keeps its links as contact items. Option "dark": the ICICI contact tile look.
 */

const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

/** A paragraph that holds only one link (its text is the link text). */
const linkOnly = (n) => n.tagName === 'P' && n.querySelector('a[href]')
  && text(n) === text(n.querySelector('a[href]'));

/**
 * Contact tile: the title, then contact items (an optional label paragraph + a link paragraph).
 * Bold links (authored <strong>, decorated as buttons) become CTA items, the others text links.
 */
function contactTile(parts) {
  const tile = document.createElement('div');
  tile.className = 'cards-redirect-tile cards-redirect-contact';
  const [titleEl, ...rest] = parts;
  titleEl.classList.add('cards-redirect-title');

  const main = document.createElement('div');
  main.className = 'cards-redirect-contacts-main';
  const aside = document.createElement('div');
  aside.className = 'cards-redirect-contacts-aside';

  let label = null;
  rest.forEach((n) => {
    if (!linkOnly(n)) {
      label = n;
      return;
    }
    const item = document.createElement('div');
    item.className = 'cards-redirect-contact-item';
    const source = n.querySelector('a[href]');
    const cta = source.classList.contains('button') || !!source.closest('strong');
    const a = document.createElement('a');
    a.href = source.href;
    a.textContent = text(source);
    a.className = cta ? 'cards-redirect-cta' : 'cards-redirect-contact-link';
    if (source.target) a.target = source.target;
    if (label) {
      label.className = 'cards-redirect-contact-label';
      item.append(label);
      label = null;
    }
    const p = document.createElement('p');
    p.append(a);
    item.append(p);
    (cta ? aside : main).append(item);
  });

  const contacts = document.createElement('div');
  contacts.className = 'cards-redirect-contacts';
  contacts.append(...[main, aside].filter((col) => col.children.length));
  tile.append(titleEl, contacts);
  return tile;
}

/**
 * @param {Element} block
 */
export default function decorate(block) {
  const list = document.createElement('ul');
  list.className = 'cards-redirect-list';

  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const nodes = cells.flatMap((cell) => [...cell.children]);
    // drop &nbsp;-only paragraphs (\s matches &nbsp;)
    const parts = nodes.filter((n) => text(n));
    if (!parts.length) return;

    const li = document.createElement('li');
    li.className = 'cards-redirect-card';

    if (row.querySelectorAll('a[href]').length > 1) {
      li.append(contactTile(parts));
      list.append(li);
      return;
    }

    // The tile link: a link-only paragraph (last one wins), else the first link anywhere
    const linkParagraph = [...parts].reverse().find(linkOnly);
    const link = (linkParagraph || row).querySelector('a[href]');

    const content = parts.filter((n) => n !== linkParagraph);
    const [titleEl, ...rest] = content.length ? content : [linkParagraph];

    const body = document.createElement('div');
    body.className = 'cards-redirect-body';
    [titleEl, ...rest].forEach((n, i) => {
      // keep the authored element (heading semantics), unwrap links: the tile is the link
      const el = n === linkParagraph ? document.createElement('p') : n;
      if (el !== n) el.textContent = text(n);
      el.querySelectorAll('a').forEach((a) => a.replaceWith(...a.childNodes));
      el.classList.add(i === 0 ? 'cards-redirect-title' : 'cards-redirect-text');
      body.append(el);
    });

    const arrow = document.createElement('span');
    arrow.className = 'cards-redirect-arrow';
    arrow.setAttribute('aria-hidden', 'true');

    if (link) {
      const a = document.createElement('a');
      a.className = 'cards-redirect-tile cards-redirect-link';
      a.href = link.href;
      if (link.target) a.target = link.target;
      if (link.target === '_blank') a.rel = 'noopener noreferrer';
      a.append(body, arrow);
      li.append(a);
    } else {
      const tile = document.createElement('div');
      tile.className = 'cards-redirect-tile';
      tile.append(body);
      li.append(tile);
    }
    list.append(li);
  });

  block.replaceChildren(list);
}
