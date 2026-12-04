const names = { all: 'All collections', archive: 'Archive', directory: 'Directory', library: 'Library', shop: 'Shop' };
const pageSize = 24;
const search = document.querySelector('#search');
const category = document.querySelector('#category');
const sort = document.querySelector('#sort');
const grid = document.querySelector('#grid');
const count = document.querySelector('#count');
const more = document.querySelector('#more');
const empty = document.querySelector('#empty');
const template = document.querySelector('#card');
const detail = document.querySelector('#detail');
const viewLinks = document.querySelectorAll('[data-view]');
const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const searchIndex = new Map(entries.map(entry => [
  entry.id,
  normalize([entry.title, entry.creator, entry.description, names[entry.kind], ...entry.categories, ...(entry.tags || [])].join(' '))
]));
let view;
let shown = 0;

function updateCategories(wanted) {
  const relevant = entries.filter(entry => view === 'all' || view === entry.kind);
  const options = [...new Set(relevant.flatMap(entry => entry.categories))].sort((a, b) => a.localeCompare(b));
  category.replaceChildren(new Option('All categories', ''), ...options.map(value => new Option(value, value)));
  category.value = options.includes(wanted) ? wanted : '';
  document.querySelector('#shop-info').hidden = view !== 'shop';
  for (const link of viewLinks) {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function readLocation() {
  const params = new URLSearchParams(location.search);
  const requested = params.get('view');
  view = Object.hasOwn(names, requested) ? requested : 'all';
  search.value = params.get('q') || '';
  sort.value = params.get('sort') === 'title' ? 'title' : 'curated';
  updateCategories(params.get('category'));
  render();
}

function syncLocation(push = false) {
  const url = new URL(location.href);
  const values = { view: view === 'all' ? '' : view, q: search.value.trim(), category: category.value, sort: sort.value === 'title' ? 'title' : '' };
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (push) url.hash = 'catalogue';
  if (url.href !== location.href) history[push ? 'pushState' : 'replaceState'](null, '', url);
}

function showEntry(entry) {
  const image = document.querySelector('#detail-image');
  image.hidden = !entry.image;
  if (entry.image) image.src = entry.image;
  else image.removeAttribute('src');
  document.querySelector('#detail-kind').textContent = names[entry.kind] + ' · ' + entry.categories.join(' / ');
  document.querySelector('#detail-title').textContent = entry.title;
  document.querySelector('#detail-meta').textContent = [entry.creator, entry.meta].filter(Boolean).join(' · ');
  document.querySelector('#detail-description').textContent = entry.description;
  const link = document.querySelector('#detail-link');
  link.href = entry.url;
  link.textContent = entry.action + ' ↗';
  detail.showModal();
}

function createCard(entry) {
  const fragment = template.content.cloneNode(true);
  if (entry.image) {
    const image = new Image();
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = entry.image;
    fragment.querySelector('.art').append(image);
  }
  fragment.querySelector('.card-kind').textContent = names[entry.kind] + ' · ' + entry.categories[0];
  fragment.querySelector('h3 button').textContent = entry.title;
  fragment.querySelector('.card-meta').textContent = [entry.creator, entry.meta].filter(Boolean).join(' · ');
  fragment.querySelector('button').addEventListener('click', () => showEntry(entry));
  return fragment;
}

function render(append = false) {
  const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  const matches = entries.filter(entry =>
    (view === 'all' || entry.kind === view) &&
    (!category.value || entry.categories.includes(category.value)) &&
    words.every(word => searchIndex.get(entry.id).includes(word))
  );
  if (sort.value === 'title') matches.sort((a, b) => a.title.localeCompare(b.title));
  if (!append) {
    grid.replaceChildren();
    shown = 0;
  }
  const next = matches.slice(shown, shown + pageSize);
  const fragment = document.createDocumentFragment();
  for (const entry of next) fragment.append(createCard(entry));
  const firstNew = fragment.querySelector('button');
  grid.append(fragment);
  shown += next.length;
  count.textContent = matches.length + (matches.length === 1 ? ' entry' : ' entries');
  empty.hidden = matches.length > 0;
  more.hidden = shown >= matches.length;
  if (append) firstNew?.focus();
}

for (const link of viewLinks) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    view = link.dataset.view;
    updateCategories(category.value);
    syncLocation(true);
    render();
    document.querySelector('#catalogue').scrollIntoView();
  });
}
search.addEventListener('input', () => { syncLocation(); render(); });
category.addEventListener('change', () => { syncLocation(); render(); });
sort.addEventListener('change', () => { syncLocation(); render(); });
document.querySelector('#reset').addEventListener('click', () => {
  search.value = '';
  category.value = '';
  sort.value = 'curated';
  syncLocation();
  render();
  search.focus();
});
more.addEventListener('click', () => render(true));
window.addEventListener('popstate', readLocation);
readLocation();
