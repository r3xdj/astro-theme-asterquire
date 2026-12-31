import { pagesUI as msg, pagesLanguage } from './i18n/pages-client';
import { pageCount } from './i18n/pages-count';
const library = document.querySelector('[data-article-library]');
if (library) {
  const input = library.querySelector('#post-search');
  const navigation = library.querySelector('[data-library-navigation]');
  const panel = library.querySelector('[data-article-results]');
  const tabs = [...library.querySelectorAll('[data-category-tab]')];
  const posts = [...panel.querySelectorAll('.entry')];
  const countLabel = library.querySelector('.result-count');
  const emptyState = library.querySelector('.empty-state');
  const pagination = library.querySelector('[data-library-pagination]');
  const pageLinks = [...library.querySelectorAll('[data-library-page]')];
  const pageDirections = [...library.querySelectorAll('[data-page-direction]')];
  const pageSize = Number(library.dataset.pageSize);
  const initialPage = Number(library.dataset.page);
  const pageBase = library.dataset.pageBase;
  const home = library.closest('.home-content');
  const pagefindUrl = import.meta.env.BASE_URL + 'pagefind/pagefind.js';
  // Keep this search on its own history entry, without adding a Back step
  // for each keystroke or sending the query in a URL.
  const saved = performance.getEntriesByType('navigation')[0]?.type === 'back_forward'
    ? history.state?.articleLibrary : null;
  let restoreY = saved?.scrollY;
  let selected = tabs[0];
  let currentPage = initialPage;
  let matches = new Set();
  let searching = false;
  let searchFailed = false;
  let searchRevision = 0;
  let searchTimer;
  const categoryLabels = new Map(tabs.map(tab => [tab.dataset.categoryTab, tab.textContent.toLowerCase()]));
  const articlePath = value => decodeURIComponent(new URL(value, location.origin).pathname).replace(/\/$/, '');
  const paths = new Map(posts.map(post => [post, articlePath(post.dataset.postUrl)]));
  const isFiltered = () => Boolean(selected.dataset.categoryTab || input.value.trim());
  const pageUrl = page => `${page <= 1 ? pageBase : `${pageBase}page/${page}/`}#articles`;

  function remember() {
    history.replaceState({
      ...history.state,
      articleLibrary: { query: input.value, category: selected.dataset.categoryTab, page: currentPage, scrollY: window.scrollY },
    }, '');
  }

  function restoreScroll() {
    if (restoreY == null || searching || document.readyState !== 'complete') return;
    // Let the browser finish its own history and fragment scrolling first.
    requestAnimationFrame(() => {
      if (restoreY != null) window.scrollTo({ top: restoreY, behavior: 'instant' });
      restoreY = null;
    });
  }

  function updateResults() {
    const query = input.value.trim().toLowerCase();
    const category = selected.dataset.categoryTab;
    const matching = posts.filter(post => {
      const matchesCategory = !category || (category === ':literature' ? post.hasAttribute('data-literary') : post.dataset.category === category);
      const matchesText = !query || post.dataset.search.includes(query) ||
        categoryLabels.get(post.dataset.category)?.includes(query) || matches.has(paths.get(post));
      return matchesCategory && matchesText;
    });
    const count = matching.length;
    const total = Math.ceil(count / pageSize);
    // Local matches may only fill one page until Pagefind returns the body matches.
    if (!searching) currentPage = Math.min(currentPage, Math.max(total, 1));
    const start = (currentPage - 1) * pageSize;
    const visible = new Set(matching.slice(start, start + pageSize));
    for (const post of posts) post.hidden = !visible.has(post);
    if (pagination) {
      pagination.hidden = total <= 1;
      for (const link of pageLinks) {
        const number = Number(link.dataset.libraryPage);
        link.hidden = number > total;
        if (number === currentPage) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      for (const link of pageDirections) {
        const target = currentPage + Number(link.dataset.pageDirection);
        link.hidden = target < 1 || target > total;
        link.href = pageUrl(target);
      }
    }
    countLabel.textContent = searching ? msg.pgSearching : pageCount(count, 'posts', pagesLanguage);
    emptyState.textContent = searchFailed ? msg.pgUnavailable : msg.pgEmptySearch;
    emptyState.hidden = searching || (count > 0 && !searchFailed);
  }

  function searchResults(resetPage = true) {
    const query = input.value.trim();
    if (resetPage) {
      currentPage = isFiltered() ? 1 : initialPage;
      home?.style.removeProperty('min-height');
    }
    const revision = ++searchRevision;
    clearTimeout(searchTimer);
    matches = new Set();
    searchFailed = false;
    searching = Boolean(query);
    updateResults();
    if (!query) return;
    searchTimer = setTimeout(async () => {
      try {
        const pagefind = await import(/* @vite-ignore */ pagefindUrl);
        const { results } = await pagefind.search(query, { filters: { kind: 'article' } });
        if (revision !== searchRevision) return;
        const found = await Promise.all(results.map(result => result.data()));
        if (revision !== searchRevision) return;
        matches = new Set(found.map(result => articlePath(result.url)));
      } catch {
        if (revision === searchRevision) searchFailed = true;
      } finally {
        if (revision === searchRevision) {
          searching = false;
          updateResults();
          restoreScroll();
        }
      }
    }, 150);
  }

  function activateTab(tab) {
    selected.setAttribute('aria-selected', 'false');
    selected.tabIndex = -1;
    selected = tab;
    selected.setAttribute('aria-selected', 'true');
    selected.tabIndex = 0;
    panel.setAttribute('aria-labelledby', selected.id);
  }

  function selectTab(tab) {
    const scrollTop = window.scrollY;
    home?.style.removeProperty('min-height');
    activateTab(tab);
    currentPage = isFiltered() ? 1 : initialPage;
    updateResults();
    if (home) {
      // Reserve only the height needed to keep the current scroll position reachable.
      const page = document.documentElement;
      const missing = Math.ceil(scrollTop + page.clientHeight - page.scrollHeight);
      if (missing > 0) home.style.minHeight = `${home.offsetHeight + missing}px`;
      if (window.scrollY !== scrollTop) window.scrollTo({ top: scrollTop, behavior: 'instant' });
    }
  }

  panel.setAttribute('role', 'tabpanel');
  activateTab(tabs.find(tab => tab.dataset.categoryTab === saved?.category) ?? tabs[0]);
  if (saved) {
    input.value = saved.query;
    currentPage = saved.page;
    window.addEventListener('pageshow', restoreScroll, { once: true });
    const cancelRestore = () => { restoreY = null; };
    for (const event of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
      window.addEventListener(event, cancelRestore, { once: true, passive: true });
    }
  }
  panel.addEventListener('click', event => {
    if (event.target.closest('a[href]') && !event.defaultPrevented && !event.metaKey &&
        !event.ctrlKey && !event.shiftKey && !event.altKey) remember();
  });
  panel.tabIndex = 0;
  navigation.hidden = false;
  library.querySelector('[data-search-field]').hidden = false;
  pagination?.addEventListener('click', event => {
    const link = event.target.closest('[data-library-page], [data-page-direction]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = Number(link.dataset.libraryPage ?? currentPage + Number(link.dataset.pageDirection));
    if (target === currentPage) return;
    currentPage = target;
    updateResults();
    panel.focus({ preventScroll: true });
    library.scrollIntoView({ block: 'start' });
  });
  for (const tab of tabs) tab.addEventListener('click', () => selectTab(tab));
  navigation.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const nextIndex = {
      Home: 0, End: tabs.length - 1,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    tabs[nextIndex].focus({ preventScroll: true });
    selectTab(tabs[nextIndex]);
  });
  input.addEventListener('input', event => {
    if (!event.isComposing) searchResults();
  });
  input.addEventListener('compositionend', () => searchResults());
  searchResults(false);
  if (!saved && location.hash === '#post-search') input.focus();
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    input.focus();
  });
}
