// The official script sends a page view as soon as it executes. Only a failed
// script download can be retried safely. A slow response may still arrive.
(() => {
  const hint = document.head.querySelector('link#asterquire-counter');
  if (!hint || hint.dataset.started) return;
  hint.dataset.started = 'true';

  const cards = Array.from(document.querySelectorAll('dl.site-stats[data-pagefind-ignore]'), root => ({
    status: root.querySelector('[data-counter-status]'),
    text: root.querySelector('[role="status"]'),
    retry: root.querySelector('button'),
    counts: root.querySelector('[data-counts]'),
    uv: root.querySelector('[data-uv]'),
    pv: root.querySelector('[data-pv]'),
  })).filter(card => Object.values(card).every(Boolean));
  let slow, timeout;
  function message(state, retry = false) {
    for (const card of cards) {
      card.status.hidden = false;
      card.text.textContent = card.text.dataset[state];
      card.retry.hidden = !retry;
    }
  }
  function stopTimers() {
    clearTimeout(slow);
    clearTimeout(timeout);
  }
  function pending() {
    message('loading');
    slow = setTimeout(() => message('slow'), 4000);
    timeout = setTimeout(() => message('failed'), 20000);
  }
  function load() {
    const script = document.createElement('script');
    script.src = hint.href;
    script.async = true;
    script.onerror = () => {
      script.remove();
      stopTimers();
      message('failed', true);
    };
    document.head.append(script);
  }
  if (cards.length) {
    // One pair of provider IDs for the whole document, including layouts
    // with several profile blocks. Never display half a result or a fake zero.
    const result = document.createElement('div');
    result.hidden = true;
    const [uv, pv] = ['uv', 'pv'].map(key => {
      const field = document.createElement('span');
      field.id = 'busuanzi_value_site_' + key;
      result.append(field);
      return field;
    });
    document.body.append(result);
    const observer = new MutationObserver(() => {
      if (![uv, pv].every(field => /^\d+$/.test(field.textContent))) return;
      observer.disconnect();
      stopTimers();
      for (const card of cards) {
        card.uv.textContent = uv.textContent;
        card.pv.textContent = pv.textContent;
        card.status.hidden = true;
        card.counts.hidden = false;
      }
    });
    observer.observe(result, { childList: true, subtree: true, characterData: true });
    for (const { retry } of cards) retry.addEventListener('click', () => {
      if (retry.hidden) return;
      pending();
      load();
    });
    pending();
  }
  // Article pages count too, even when there is no profile card.
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', load, { once: true });
})();
