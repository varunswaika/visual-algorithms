import './style.css';
import { arrangeDemo, type DemoEntry } from './demos/layout';
import { ALL_DEMOS, sectionOf } from './demos/registry';
import { FIRST_DEMO, SITE_TITLE, mountHome, mountNotFound, type Home } from './home';
import { button, el } from './ui/dom';
import { hashParams, hashRoute } from './ui/url';

function required<T extends HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Page shell is missing ${selector}`);
  return node;
}

const main = required('#main');

// The skip link must not change the hash, which is the route.
required('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

// --- Keyboard shortcuts ---

const SHORTCUTS: readonly (readonly [string, string])[] = [
  ['/', 'Search demos'],
  ['Space or K', 'Play or pause'],
  ['→ or .', 'Step forward'],
  ['← or ,', 'Step back'],
  ['R', 'Restart'],
  ['[ and ]', 'Slower and faster'],
  ['N and P', 'Next and previous demo'],
  ['H', 'Home'],
  ['?', 'Show this list'],
];
const help = el(
  'dialog',
  { class: 'help', 'aria-label': 'Keyboard shortcuts' },
  el('h2', { text: 'Keyboard shortcuts' }),
  el(
    'dl',
    {},
    ...SHORTCUTS.flatMap(([keys, what]) => [el('dt', { text: keys }), el('dd', { text: what })]),
  ),
  el('form', { method: 'dialog' }, el('button', { class: 'px-key pk-btn', text: 'Close' })),
);
document.body.append(help);

/** The button that opens the list of shortcuts, shown beside the index and under each demo. */
function helpButton(): HTMLButtonElement {
  const node = button('Keyboard shortcuts', () => help.showModal(), 'quiet');
  return node;
}

/** Set while the home page is showing: it holds the search box. */
let home: Home | undefined;

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))
  ) {
    return;
  }
  const key = event.key.toLowerCase();
  if (key === '/') {
    event.preventDefault();
    if (home) home.focusSearch();
    else window.location.hash = '#/?search';
  } else if (key === '?') help.showModal();
  else if (key === 'h') window.location.hash = '#/';
  else if (key === 'n' || key === 'p') {
    const index = ALL_DEMOS.findIndex((d) => d.id === hashRoute());
    const next = ALL_DEMOS[index + (key === 'n' ? 1 : -1)];
    if (index >= 0 && next) window.location.hash = `#/${next.id}`;
  }
});

// --- Demo page chrome ---

/** Copies the address, which already holds the demo's settings and input. */
function copyLinkButton(): HTMLButtonElement {
  const copy = button(
    'Copy link',
    () => {
      // Wait a moment for a pending write of the settings into the URL.
      window.setTimeout(() => {
        navigator.clipboard?.writeText(window.location.href).then(
          () => flash('Copied'),
          () => flash('Copy failed'),
        );
      }, 250);
    },
    'quiet',
  );
  const flash = (text: string) => {
    copy.textContent = text;
    window.setTimeout(() => (copy.textContent = 'Copy link'), 1500);
  };
  return copy;
}

function demoFooter(entry: DemoEntry): HTMLElement {
  const index = ALL_DEMOS.indexOf(entry);
  const link = (demo: DemoEntry | undefined, label: string) =>
    demo
      ? el(
          'a',
          { href: `#/${demo.id}`, class: label.toLowerCase() },
          el('span', { text: label }),
          demo.title,
        )
      : el('span');
  return el(
    'nav',
    { class: 'pager', 'aria-label': 'Neighbouring demos' },
    link(ALL_DEMOS[index - 1], 'Previous'),
    link(ALL_DEMOS[index + 1], 'Next'),
  );
}

/** Loads a demo's code and mounts it into `body`. Returns its teardown, or undefined if the visitor moved on. */
async function mountDemo(
  entry: DemoEntry,
  body: HTMLElement,
  isCurrent: () => boolean,
): Promise<(() => void) | undefined> {
  try {
    const { mount } = await entry.load();
    if (!isCurrent()) return undefined; // the visitor moved on while the code loaded
    const teardown = mount(body, entry);
    arrangeDemo(body);
    return teardown;
  } catch (error) {
    if (!isCurrent()) return undefined;
    body.append(
      el('p', {
        class: 'note error',
        text: `${entry.title} failed to load: ${error instanceof Error ? error.message : String(error)}`,
      }),
    );
    return undefined;
  }
}

// --- Router ---

let cleanup: (() => void) | undefined;
let first = true;
let visit = 0;

async function route() {
  const entry = ALL_DEMOS.find((d) => d.id === hashRoute());
  const mine = ++visit;
  const isCurrent = () => mine === visit;

  cleanup?.();
  cleanup = undefined;
  home = undefined;
  main.replaceChildren();
  const missing = !entry && hashRoute() !== '';
  document.title = entry
    ? `${entry.title} · ${SITE_TITLE}`
    : missing
      ? `Not found · ${SITE_TITLE}`
      : SITE_TITLE;

  if (missing) {
    mountNotFound(main, hashRoute());
  } else if (!entry) {
    // Home: the first demo, already run, then the index of every demo under it.
    const params = hashParams();
    home = mountHome(main, params.get('q') ?? '', helpButton());
    const featured = ALL_DEMOS.find((d) => d.id === FIRST_DEMO);
    if (featured) cleanup = await mountDemo(featured, home.demo, isCurrent);
  } else {
    const section = sectionOf(entry.id);
    const body = el('div');
    main.append(body);
    cleanup = await mountDemo(entry, body, isCurrent);
    if (!isCurrent()) return;
    // Where this demo sits, and the link to it, come after the demo rather than before it.
    main.append(
      el(
        'div',
        { class: 'crumbs' },
        el(
          'p',
          {},
          el('a', { href: '#/', text: 'All demos' }),
          ` / ${section?.title ?? ''} / ${entry.title}`,
        ),
        el('div', { class: 'crumb-tools' }, copyLinkButton(), helpButton()),
      ),
      demoFooter(entry),
    );
  }
  if (!isCurrent()) return;

  // After a navigation, move focus to the new content so keyboard and
  // screen-reader users land on it. Not on first load, to leave the page top alone.
  if (!first) main.focus({ preventScroll: true });
  first = false;
  window.scrollTo(0, 0);
  // "/" pressed on a demo page comes here to search.
  if (home && hashParams().has('search')) home.focusSearch();
}

// Demos rewrite their own parameters with replaceState, which does not fire
// hashchange; a hashchange with the same route is the user editing parameters
// by hand, and a remount is the simplest way to honour them.
window.addEventListener('hashchange', () => void route());
void route();
