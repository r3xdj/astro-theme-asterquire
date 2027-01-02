import { workHash, workId } from './work-link';
import { reading } from './reader-language';
type Position = { chapter: number; paragraph: number };
type Memory = {
  last?: Position;
  mark?: Position;
  marks: Position[];
  works?: string[];
  touched?: number;
  manual: number[];
  light: string;
  strength: number;
  read: number[];
  full: boolean;
  size: number;
  spacing: number;
  paper: string;
};
const novel = document.querySelector<HTMLElement>('[data-novel]');
if (novel) init(novel);

function init(root: HTMLElement) {
  const find = <E extends HTMLElement = HTMLElement>(q: string) => root.querySelector<E>(q)!;
  const all = (q: string) => Array.from(root.querySelectorAll<HTMLElement>(q));
  const chapters = all('.novel-chapter');
  const lines = chapters.map((c) => Array.from(c.querySelectorAll('p')));
  const stars = all('.chapter-sky a');
  const index = all('.reader-index .chapter-row a');
  const intro = root.querySelector<HTMLElement>('.volume-intro');
  const preface = root.querySelector<HTMLElement>('.volume-preface');
  const afterword = root.querySelector<HTMLElement>('.volume-afterword');
  // Front and back matter never take a chapter number or replace a reading position.
  const pages = [intro, preface, afterword].filter((page): page is HTMLElement => !!page);
  const pageFor = (hash: string) => pages.find(page => '#' + page.id === hash);
  let separatePage = intro;
  const paper = find('.novel-paper');
  const bar = find('.reader-bar');
  const panel = find<HTMLDialogElement>('dialog');
  const prev = find<HTMLAnchorElement>('.story-prev');
  const next = find<HTMLAnchorElement>('.story-next');
  const mark = find('.toggle-mark');
  const sky = find('.book-sky');
  const strength = find<HTMLInputElement>('#story-strength');
  const toggle = find('.light-toggle');
  const light = find<HTMLSelectElement>('#light-mode');
  const toggles = all('.read-switch');
  const mode = find<HTMLSelectElement>('#story-mode');
  const size = find<HTMLInputElement>('#story-size');
  const spacing = find<HTMLInputElement>('#story-leading');
  const theme = find<HTMLSelectElement>('#story-paper');
  const persist = !root.hasAttribute('data-preview-reader') && window.top === window &&
    !new URLSearchParams(location.search).has('studio-chapter');
  const key = document.documentElement.dataset.readerKey! + root.dataset.novel!;
  const defaults = (): Memory => ({
    marks: [],
    manual: [],
    light: 'on',
    strength: 85,
    read: [],
    full: false,
    size: 20,
    spacing: 2.1,
    paper: 'auto',
  });
  const state = defaults();
  try {
    if (persist) Object.assign(state, JSON.parse(localStorage.getItem(key) || '{}'));
  } catch {}
  if (!['on', 'still', 'off'].includes(state.light)) state.light = 'on';
  if (!Number.isFinite(state.strength)) state.strength = 85;
  if (!Array.isArray(state.read)) state.read = [];
  // The collection can be reordered or expanded without invalidating existing marks.
  if (chapters[0]?.dataset.work) {
    const works = chapters.map((c) => c.dataset.work!);
    const before = state.works;
    if (Array.isArray(before)) {
      const move = (i: number) => works.indexOf(before[i]);
      for (const p of [state.last, ...(Array.isArray(state.marks) ? state.marks : [])])
        if (p) p.chapter = move(p.chapter);
      state.read = state.read.map(move).filter((i) => i >= 0);
      if (Array.isArray(state.manual)) state.manual = state.manual.map(move).filter((i) => i >= 0);
    }
    state.works = works;
  }
  const valid = (p?: Position): p is Position =>
    !!p && Number.isInteger(p.chapter) && !!chapters[p.chapter] && Number.isInteger(p.paragraph);
  if (!valid(state.last)) delete state.last;
  if (!Array.isArray(state.manual)) state.manual = [];
  state.marks = Array.isArray(state.marks) ? state.marks.filter(valid) : [];
  if (valid(state.mark)) state.marks.push(state.mark);
  delete state.mark;
  let active = 0,
    timer = 0,
    frame = 0,
    notice = 0;
  const code = (n: number) => String(n + 1).padStart(2, '0');
  const workSlugs = chapters.map(c => intro ? c.dataset.work : undefined);
  const hash = (n: number) => workSlugs[n] ? workHash(workSlugs[n]) : '#chapter-' + (n + 1);
  function chapterFor(fragment: string) {
    let id: string;
    try { id = decodeURIComponent(fragment.slice(1)); } catch { return -1; }
    return chapters.findIndex((c,i) => c.id === id || (workSlugs[i] && workId(workSlugs[i]!) === id));
  }
  const currentHash = () => chapterFor(location.hash);
  const at = (n: number): Position => ({ chapter: n, paragraph: -1 });
  function store() {
    if (!persist) return false;
    try {
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function feedback(text: string) {
    clearTimeout(notice);
    const out = find('.reader-status');
    out.textContent = text;
    out.hidden = false;
    notice = window.setTimeout(() => (out.hidden = true), 2000);
  }
  function nextPosition() {
    const last = state.last;
    if (!last || !state.read.includes(last.chapter)) return last;
    const next = chapters.findIndex((_, i) => i > last.chapter && !state.read.includes(i));
    if (next >= 0) return at(next);
    const unread = chapters.findIndex((_, i) => !state.read.includes(i));
    return at(unread >= 0 ? unread : 0);
  }
  function updateCover() {
    const resume = nextPosition();
    const finished = chapters.every((_, i) => state.read.includes(i));
    if (preface) find<HTMLAnchorElement>('.open-story').href =
      !resume || finished ? '#preface' : hash(resume.chapter);
    find('.open-story span').textContent = finished
      ? reading.rRestart
      : resume
        ? chapters.length > 1
          ? reading.rResume + ' · ' + code(resume.chapter)
          : reading.rResume
        : reading.rStart;
    toggles.forEach((button) => {
      const i = Number(button.dataset.idx),
        read = state.read.includes(i);
      const action = read ? reading.rUnreadMark : reading.rReadMark;
      button.textContent = button.closest('.chapter-row') ? (read ? '✓ ' + reading.rRead : reading.rUnread) : action;
      button.title = action;
      button.setAttribute('aria-label', code(i) + ' ' + action);
      button.setAttribute('aria-pressed', String(read));
    });
    stars.forEach((a, i) => a.classList.toggle('read', state.read.includes(i)));
  }
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  function setSky() {
    const scene = chapters[active].querySelector<HTMLElement>('.scene')?.dataset.light || 'none';
    const enabled = state.light !== 'off' && scene !== 'none';
    sky.dataset.sky = scene;
    sky.dataset.tone =
      state.paper === 'auto'
        ? document.documentElement.dataset.theme === 'dark'
          ? 'night'
          : 'light'
        : state.paper;
    sky.dataset.motion =
      visible && !document.hidden && !quiet.matches && enabled && state.light === 'on' ? 'on' : 'off';
    sky.style.setProperty('--sky-opacity', enabled ? String(+strength.value / 100) : '0');
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = scene === 'none' ? reading.rPlainChapter : enabled ? reading.rDisable : reading.rActivate;
    toggle.setAttribute('aria-label', toggle.title);
    (toggle as HTMLButtonElement).disabled = scene === 'none';
    strength.disabled = state.light === 'off';
    find('#strength-value').textContent = strength.value + '%';
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    setSky();
  }).observe(paper);
  new MutationObserver(setSky).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  quiet.addEventListener('change', setSky);
  document.addEventListener('visibilitychange', setSky);
  function render() {
    const opening = !!preface && separatePage === preface;
    const ending = !!afterword && separatePage === afterword;
    root.toggleAttribute('data-contents', !!intro && separatePage === intro);
    root.toggleAttribute('data-matter', !!separatePage);
    for (const page of pages) page.hidden = page !== separatePage;
    for (const link of all('.reader-index .volume-index')) {
      if (separatePage && link.getAttribute('href') === '#' + separatePage.id)
        link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    root.style.setProperty('--story-font', size.value + 'px');
    root.style.setProperty('--story-spacing', spacing.value);
    root.dataset.paper = state.paper;
    setSky();
    chapters.forEach((el, i) => {
      el.hidden = !!separatePage || (!state.full && i !== active);
      for (const a of [stars[i], index[i]]) {
        if (!a) continue;
        if (!separatePage && i === active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      }
    });
    const final = state.full || active === chapters.length - 1;
    find('.story-end').hidden = afterword ? !ending : !!separatePage || !final;
    prev.hidden = state.full && !separatePage && !preface;
    const previous = ending ? chapters.length - 1 : state.full || opening ? -1 : active - 1;
    if (previous < 0 && preface && !opening) {
      prev.href = '#preface';
      prev.textContent = '← ' + find('#preface-title').textContent;
    } else {
      prev.href = previous < 0 ? '#cover' : hash(previous);
      prev.textContent = '← ' + (previous < 0 ? reading.rCover : intro ? reading.rPrevious : reading.rPrevChapter);
    }
    if (opening) {
      next.href = hash(0);
      next.textContent = reading.rNext + ' →';
    } else if (ending || (final && !afterword)) {
      next.href = '#cover';
      next.textContent = reading.rReturnCover + ' ↑';
    } else if (final) {
      next.href = '#afterword';
      next.textContent = reading.rAfterword + ' →';
    } else {
      next.href = hash(active + 1);
      next.textContent = intro ? reading.rNext + ' →'
        : reading.rNextChapter + '　' + index[active + 1].lastChild?.textContent + ' →';
    }
    if (intro && !separatePage && !state.full) {
      for (const [link, i] of [[prev,active-1],[next,active+1]] as const) {
        if (!chapters[i]) continue;
        const title = document.createElement('span');
        title.className = 'turn-title';
        title.textContent = chapters[i].querySelector('.scene h2')!.textContent;
        link.append(' ', title);
      }
    }
    updateCover();
  }
  function controls() {
    light.value = state.light;
    strength.value = String(state.strength);
    mode.value = state.full ? 'full' : 'parts';
    size.value = String(state.size);
    spacing.value = String(state.spacing);
    theme.value = state.paper;
  }
  function position(): Position {
    const cutoff = bar.offsetHeight + 45;
    const list = lines[active];
    let lo = 0,
      hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (list[mid].getBoundingClientRect().top > cutoff) hi = mid;
      else lo = mid + 1;
    }
    return { chapter: active, paragraph: lo - 1 };
  }
  function track() {
    frame = 0;
    if (paper.getBoundingClientRect().top > 1) return;
    if (separatePage) return;
    if (state.full) {
      let chapter = 0;
      chapters.forEach((c, i) => {
        if (c.getBoundingClientRect().top < bar.offsetHeight + Math.min(240, innerHeight * 0.26))
          chapter = i;
      });
      if (active !== chapter) {
        active = chapter;
        if (!location.hash || currentHash() >= 0) history.replaceState(null, '', hash(active));
        render();
      }
    }
    const bounds = chapters[active].getBoundingClientRect();
    // First screen starts at zero. Don't count a short chapter as read on entry.
    const distance = Math.max(0, bar.offsetHeight - bounds.top);
    const part = Math.min(1, distance / Math.max(1, bounds.height - innerHeight + bar.offsetHeight));
    const percent = Math.floor(((active + part) / chapters.length) * 100);
    find('.story-progress').textContent =
      code(active) + ' / ' + code(chapters.length - 1) + '　' + percent + '%';
    root.style.setProperty('--read', percent + '%');
    if (part >= 0.98 && distance > 2 && !state.manual.includes(active) && !state.read.includes(active))
      state.read.push(active);
    state.last = position();
    state.touched = Date.now();
    const here = state.marks.some((m) => m.chapter === active && m.paragraph === state.last?.paragraph);
    mark.setAttribute('aria-pressed', String(here));
    mark.title = here ? reading.rNoBookmark : reading.rBookmark;
    mark.setAttribute('aria-label', mark.title);
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      store();
      updateCover();
    }, 250);
  }
  function showPage(page: HTMLElement, push = true) {
    if (panel.open) panel.close();
    const target = '#' + page.id;
    if (push && location.hash !== target) history.pushState(null, '', target);
    separatePage = page;
    render();
    page.scrollIntoView({ block: 'start', behavior: 'instant' });
    page.focus({ preventScroll: true });
  }
  function navigate(p?: Position, push = true) {
    if (panel.open) panel.close();
    if (push && location.hash !== (p ? hash(p.chapter) : '#cover'))
      history.pushState(null, '', p ? hash(p.chapter) : '#cover');
    if (!p) {
      separatePage = intro;
      render();
      store();
      updateCover();
      window.scrollTo(0, 0);
      return;
    }
    separatePage = null;
    active = p.chapter;
    render();
    const line = lines[active][p.paragraph];
    const y =
      (line || chapters[active]).getBoundingClientRect().top +
      scrollY -
      bar.offsetHeight -
      (line ? 12 : 0);
    window.scrollTo({
      top: Math.max(paper.getBoundingClientRect().top + scrollY, y),
      behavior: 'instant',
    });
    chapters[active].querySelector('h2')?.focus({ preventScroll: true });
    track();
  }
  controls();
  render();
  // History API navigation does not update the CSS :target pseudo-class.
  root.setAttribute('data-reader-ready', '');
  root.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const page = pageFor(link.hash);
    if (page) {
      e.preventDefault();
      showPage(page);
      return;
    }
    const idx = chapterFor(link.hash);
    if (idx < 0 && link.hash !== '#cover') return;
    e.preventDefault();
    navigate(idx < 0 ? undefined : link.matches('.open-story') ? (nextPosition() ?? at(idx)) : at(idx));
  });
  function listMarks() {
    const list = find('.mark-list');
    list.replaceChildren();
    if (!state.marks.length) list.textContent = reading.rHint;
    for (const m of state.marks) {
      const row = document.createElement('div');
      row.className = 'chapter-row';
      const jump = document.createElement('button');
      const line =
        lines[m.chapter][m.paragraph]?.textContent ||
        chapters[m.chapter].querySelector('h2')!.textContent ||
        '';
      jump.textContent = code(m.chapter) + '　' + line.slice(0, 32) + (line.length > 32 ? '…' : '');
      jump.onclick = () => navigate(m);
      const remove = document.createElement('button');
      remove.textContent = reading.rRemove;
      remove.onclick = () => {
        state.marks = state.marks.filter((p) => p !== m);
        store();
        listMarks();
        track();
      };
      row.append(jump, remove);
      list.append(row);
    }
  }
  toggles.forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.idx);
        if (state.read.includes(i)) {
          state.read = state.read.filter((j) => j !== i);
          state.manual.push(i);
        } else {
          state.manual = state.manual.filter((j) => j !== i);
          state.read.push(i);
        }
        updateCover();
        store();
      }),
  );
  mark.onclick = () => {
    const p = position();
    const idx = state.marks.findIndex((m) => m.chapter === p.chapter && m.paragraph === p.paragraph);
    if (idx >= 0) state.marks.splice(idx, 1);
    else state.marks.push(p);
    feedback(store() ? (idx < 0 ? reading.rAdded : reading.rRemoved) : reading.rCannotSave);
    track();
    updateCover();
  };
  function openPanel(style: boolean, bookmarks = false) {
    updateCover();
    listMarks();
    find('.reader-index').hidden = style;
    find('.reader-options').hidden = !style;
    find('form strong').textContent = style ? reading.rSettings : intro ? reading.rBookmarks : reading.rSection;
    panel.showModal();
    panel.scrollTop = 0;
    if (style) return;
    panel.style.setProperty('--dialog-head', find('.reader-dialog form').offsetHeight + 'px');
    if (bookmarks) {
      const heading = find('.marks-heading');
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start'});
      return;
    }
    const current = panel.querySelector<HTMLElement>('[aria-current="location"]');
    if (!current) return;
    const heading = current.closest('.index-group')?.querySelector<HTMLElement>('.volume-section');
    const top = find('.reader-dialog form').getBoundingClientRect().bottom;
    const bottom = panel.getBoundingClientRect().bottom - 16;
    const row = current.getBoundingClientRect();
    if (row.bottom <= bottom) return;
    const start = heading?.getBoundingClientRect().top;
    panel.scrollTop = start && row.bottom - start < bottom - top - 12
      ? start - top - 8
      : row.top - top - Math.max(0, (bottom - top - row.height + (heading?.offsetHeight ?? 0)) / 2);
  }
  root.querySelector('.show-marks')?.addEventListener('click', () => openPanel(false, true));
  all('.show-index').forEach((b) => (b.onclick = () => openPanel(false)));
  find('.reader-style').onclick = () => openPanel(true);
  find('.finish-reader').onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      panel.close();
  };
  let preferred = state.light === 'still' ? 'still' : 'on';
  toggle.onclick = () => {
    state.light = state.light === 'off' ? preferred : 'off';
    light.value = state.light;
    setSky();
    store();
    feedback(state.light === 'off' ? reading.rOff : reading.rOn);
  };
  function apply() {
    const saved = position();
    Object.assign(state, {
      light: light.value,
      strength: +strength.value,
      full: mode.value === 'full',
      size: +size.value,
      spacing: +spacing.value,
      paper: theme.value,
    });
    if (state.light !== 'off') preferred = state.light;
    render();
    if (separatePage) {
      store();
      return;
    }
    const line = lines[active][saved.paragraph];
    const y =
      (line || chapters[active]).getBoundingClientRect().top +
      scrollY -
      bar.offsetHeight -
      (line ? 12 : 0);
    window.scrollTo(0, Math.max(paper.getBoundingClientRect().top + scrollY, y));
    track();
    store();
  }
  strength.oninput = () => {
    state.strength = +strength.value;
    setSky();
    store();
  };
  light.oninput = () => {
    state.light = light.value;
    if (state.light !== 'off') preferred = state.light;
    setSky();
    store();
  };
  theme.oninput = () => {
    state.paper = theme.value;
    root.dataset.paper = state.paper;
    setSky();
    store();
  };
  [mode, size, spacing].forEach((el) => (el.oninput = apply));
  find('.reset-reader').onclick = () => {
    const { read, marks, manual, ...prefs } = defaults();
    Object.assign(state, prefs);
    controls();
    apply();
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!frame) frame = requestAnimationFrame(track);
    },
    { passive: true },
  );
  window.addEventListener('pagehide', store);
  window.addEventListener('popstate', () => {
    const page = pageFor(location.hash);
    if (page) showPage(page, false);
    else navigate(currentHash() < 0 ? undefined : at(currentHash()), false);
  });
  const restart = location.hash === '#begin';
  const previewPoem = !intro && root.hasAttribute('data-preview-reader') &&
    chapters[0].dataset.format === 'poem' && location.hash !== '#cover';
  const initial = restart || previewPoem ? 0 : currentHash();
  const missing = intro && location.hash.startsWith('#work-') && initial < 0;
  const initialPage = missing ? intro : restart && preface ? preface : pageFor(location.hash);
  if (missing) feedback(reading.rWorkMissing);
  if (initialPage) {
    if (restart) history.replaceState(null, '', '#preface');
    requestAnimationFrame(() => showPage(initialPage, false));
  } else if (initial >= 0) {
    const target =
      !restart && state.last?.chapter === initial && !location.search.includes('studio-chapter')
        ? state.last
        : at(initial);
    if (restart) history.replaceState(null, '', hash(0));
    requestAnimationFrame(() => navigate(target, false));
  }
}
