import type { reading } from './reader-language';

type Position = {
  id: string; version: string; block: number; offset: number; progress: number;
};
const limit = 40;
const fraction = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;
const digest = (value: unknown) => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);

// No key means no consent. An empty array means enabled, with no saved articles.
// Keep the format independent from the novel reader and its existing bookmarks.
export function decodePositions(raw: string | null): Position[] | null {
  if (raw === null) return null;
  const list = JSON.parse(raw);
  if (!Array.isArray(list) || list.length > limit || !list.every(p => p &&
    digest(p.id) && digest(p.version) && Number.isSafeInteger(p.block) && p.block >= 0 &&
    fraction(p.offset) && fraction(p.progress) && Object.keys(p).length === 5)) {
    throw Error('Invalid reading position');
  }
  return list;
}

export function replacePosition(list: Position[], id: string, next?: Position): Position[] {
  const rest = list.filter(p => p.id !== id);
  return next ? [next, ...rest].slice(0,limit) : rest;
}

export function initReadingPosition(controls: HTMLElement, article: HTMLElement, t: typeof reading) {
  const id = controls.dataset.readingPosition!;
  const version = controls.dataset.version!;
  const key = document.documentElement.dataset.readerKey + 'positions:v1:' + import.meta.env.BASE_URL;
  const resume = controls.querySelector<HTMLButtonElement>('[data-resume]')!;
  const clear = controls.querySelector<HTMLButtonElement>('[data-clear]')!;
  const toggle = controls.querySelector<HTMLButtonElement>('[data-switch]')!;
  const info = controls.querySelector<HTMLElement>('[role=status]')!;
  let saved: Position | undefined;
  let enabled = false;
  let armed = false;
  let timer = 0;
  let stopRestore: (() => void) | undefined;

  function pause() {
    armed = false;
    stopRestore?.();
    clearTimeout(timer);
    timer = 0;
  }
  function draw(list: Position[] | null, message?: string) {
    enabled = !!list;
    saved = list?.find(p => p.id === id && p.version === version);
    resume.hidden = clear.hidden = !saved;
    if (saved) resume.textContent = t.rResume + ' · ' + Math.round(saved.progress * 100) + '%';
    toggle.textContent = enabled ? t.rForgetProgress : t.rRememberProgress;
    const note = message ?? (enabled ? t.rProgressOn : t.rProgressScope);
    if (info.textContent !== note) info.textContent = note;
    toggle.hidden = false;
    controls.hidden = false;
  }
  function unavailable() {
    pause();
    // Even when storage is full or damaged, allow removing this feature's
    // key without touching novel bookmarks or other preferences.
    let canClear = false;
    try { canClear = localStorage.getItem(key) !== null; } catch {}
    draw(canClear ? [] : null,t.rProgressUnavailable);
    toggle.hidden = !canClear;
  }
  function read() {
    return decodePositions(localStorage.getItem(key));
  }
  function write(list: Position[] | null) {
    if (list) localStorage.setItem(key,JSON.stringify(list));
    else localStorage.removeItem(key);
  }
  function refresh(initial = false) {
    pause();
    try {
      const list = read();
      const old = list?.find(p => p.id === id);
      if (initial && list && old && old.version !== version) {
        const cleaned = replacePosition(list,id);
        write(cleaned);
        draw(cleaned,t.rProgressChanged);
      } else draw(list);
    } catch { unavailable(); }
  }

  toggle.onclick = () => {
    pause();
    try {
      const next = enabled ? null : [];
      write(next);
      draw(next,next ? t.rProgressOn : t.rProgressOff);
      armed = enabled;
    } catch { unavailable(); }
  };
  clear.onclick = () => {
    pause();
    try {
      const list = read();
      if (!list) return draw(null);
      const next = replacePosition(list,id);
      write(next);
      draw(next,t.rProgressClear);
      toggle.focus({preventScroll:true});
    } catch { unavailable(); }
  };

  const clearance = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  function flush() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    if (!armed || !enabled) return;
    const edge = clearance();
    const box = article.getBoundingClientRect();
    const distance = edge - box.top;
    const length = box.height - innerHeight + edge;
    if (distance < 24 || length <= 0 || box.bottom < edge) return;
    // Save a block and a relative offset so resizing text or rotating a phone
    // still lands near the same passage. Use overall progress as a fallback.
    const children = article.children;
    let low = 0, high = children.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (children[mid].getBoundingClientRect().bottom <= edge) low = mid + 1;
      else high = mid;
    }
    const rect = children[low]?.getBoundingClientRect();
    const offset = rect?.height ? Math.min(1,Math.max(0,(edge-rect.top)/rect.height)) : 0;
    const progress = Math.min(1,distance/length);
    try {
      const list = read();
      if (!list || list.some(p => p.id === id && p.version !== version)) return pause();
      const next = replacePosition(list,id,{id,version,block:low,offset,progress});
      write(next);
      draw(next);
    } catch { unavailable(); }
  }

  resume.onclick = () => {
    const place = saved;
    if (!place) return;
    pause();
    const block = article.children[place.block] as HTMLElement | undefined;
    const jump = () => {
      const edge = clearance();
      const box = article.getBoundingClientRect();
      const rect = block?.getBoundingClientRect();
      const length = Math.max(0,box.height-innerHeight+edge);
      const relative = rect?.height ? rect.top-box.top + rect.height*place.offset : place.progress*length;
      window.scrollTo({top:scrollY + box.top - edge + Math.min(length,relative),behavior:'instant'});
    };
    const target = block ?? article;
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1;
      target.addEventListener('blur',() => target.removeAttribute('tabindex'),{once:true});
    }
    target.focus({preventScroll:true});
    jump();
    // Images and fonts may still be settling. Never override a subsequent
    // user gesture, history restoration or in-page link.
    const observer = new ResizeObserver(jump);
    observer.observe(article);
    const deadline = window.setTimeout(() => stopRestore?.(),1200);
    stopRestore = () => {
      observer.disconnect();
      clearTimeout(deadline);
      stopRestore = undefined;
    };
  };

  function arm() {
    stopRestore?.();
    armed = enabled;
  }
  for (const event of ['wheel','touchmove','pointerdown']) {
    window.addEventListener(event,arm,{passive:true});
  }
  window.addEventListener('keydown',event => {
    if ([' ','PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(event.key)) arm();
  });
  window.addEventListener('scroll',() => {
    if (!armed) return;
    clearTimeout(timer);
    timer = window.setTimeout(flush,350);
  },{passive:true});
  window.addEventListener('hashchange',pause);
  window.addEventListener('popstate',pause);
  window.addEventListener('pagehide',() => { flush(); pause(); });
  window.addEventListener('pageshow',event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden) flush(); });
  window.addEventListener('storage',event => {
    if (event.key === null || event.key === key) refresh();
  });
  refresh(true);
}
