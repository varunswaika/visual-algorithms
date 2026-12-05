import { ALL_DEMOS, SECTIONS, searchDemos } from './demos/registry';
import type { DemoEntry } from './demos/layout';
import { el } from './ui/dom';

export const SITE_TITLE = 'Visual algorithms';

/** The demo the home page opens with, already run, so the first view shows a real result. */
export const FIRST_DEMO = 'sorting';

export interface Home {
  /** Where the first demo is mounted, under the page's one sentence. */
  demo: HTMLElement;
  /** Shows only the demos matching the query and records it in the URL. */
  filter(query: string): void;
  focusSearch(): void;
}

function link(demo: DemoEntry): HTMLLIElement {
  return el('li', {}, el('a', { href: `#/${demo.id}`, title: demo.summary, text: demo.title }));
}

/**
 * The home page: the title and one sentence, the first demo already run, then
 * every demo by name, grouped, with a search box that filters the list.
 */
export function mountHome(root: HTMLElement, query: string, extra?: HTMLElement): Home {
  const count = el('p', { class: 'count', role: 'status' });
  const empty = el('p', { class: 'note', text: 'No demo matches. Try a shorter word.' });
  empty.hidden = true;

  const search = el('input', {
    type: 'search',
    id: 'search',
    placeholder: 'Search demos',
    'aria-label': 'Search demos',
    autocomplete: 'off',
    value: query,
  });

  const sections = SECTIONS.map((section) => {
    const items = section.demos.map((demo) => ({ demo, node: link(demo) }));
    const node = el(
      'section',
      { class: 'group', 'aria-labelledby': `heading-${section.id}` },
      el('h3', { id: `heading-${section.id}`, text: section.title }),
      el('ul', { class: 'names' }, ...items.map((i) => i.node)),
    );
    return { node, items };
  });

  const filter = (text: string) => {
    const wanted = text.trim();
    const found = new Set(searchDemos(wanted));
    for (const { node, items } of sections) {
      let shown = 0;
      for (const item of items) {
        item.node.hidden = !found.has(item.demo);
        if (!item.node.hidden) shown++;
      }
      node.hidden = shown === 0;
    }
    empty.hidden = found.size > 0;
    count.textContent = wanted
      ? `${found.size} of ${ALL_DEMOS.length} demos match "${wanted}".`
      : '';
    const url = `${window.location.pathname}${window.location.search}#/${
      wanted ? `?q=${encodeURIComponent(wanted)}` : ''
    }`;
    window.history.replaceState(null, '', url);
  };

  search.addEventListener('input', () => filter(search.value));
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const target = searchDemos(search.value)[0];
      if (target) window.location.hash = `#/${target.id}`;
    } else if (event.key === 'Escape') {
      search.value = '';
      filter('');
    }
  });

  const demo = el('div', { class: 'featured', 'data-level': '2' });
  root.append(
    el('h1', { text: SITE_TITLE }),
    el('p', {
      class: 'lede',
      text: `${ALL_DEMOS.length} algorithms, each drawn at work on an example. Sorting has just run below; replay it, or pick another demo from the list under it.`,
    }),
    demo,
    el(
      'section',
      { class: 'index', 'aria-labelledby': 'all-demos' },
      el(
        'div',
        { class: 'index-head' },
        el('h2', { id: 'all-demos', text: `All ${ALL_DEMOS.length} demos` }),
        el('div', { class: 'search' }, search),
        extra,
      ),
      count,
      empty,
      el('div', { class: 'groups' }, ...sections.map((s) => s.node)),
    ),
  );

  if (query) filter(query);
  return {
    demo,
    filter,
    focusSearch() {
      search.focus({ preventScroll: false });
      search.select();
    },
  };
}

/** Shown for an address that names no demo. */
export function mountNotFound(root: HTMLElement, route: string): void {
  // Any demo that shares a word with the address, so a mistyped or outdated link still leads somewhere.
  const words = route.split(/[^a-z0-9]+/i).filter((word) => word.length > 2);
  const near = [...new Set(words.flatMap((word) => searchDemos(word)))].slice(0, 5);
  root.append(
    el(
      'div',
      { class: 'missing' },
      el('h1', { text: 'No such demo' }),
      el('p', { class: 'lede', text: `Nothing here is called "${route}".` }),
      near.length > 0 && el('p', { text: 'Perhaps one of these:' }),
      near.length > 0 &&
        el(
          'ul',
          {},
          ...near.map((d) => el('li', {}, el('a', { href: `#/${d.id}`, text: d.title }))),
        ),
      el('p', {}, el('a', { href: '#/', text: 'See all the demos' })),
    ),
  );
}
