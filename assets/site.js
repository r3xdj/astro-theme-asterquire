(()=>{
  const root=document.documentElement;
  const toggle=document.querySelector('.theme-toggle');
  // Set just the active source. Do not reload playback on a same-URL switch.
  function syncEmbeds(scope = document) {
    const mode = root.dataset.theme === 'dark' ? 'dark' : 'light';
    for (const frame of scope.querySelectorAll('iframe.theme-embed[data-light]')) {
      const value = (frame.dataset[mode] || frame.dataset.light || '').trim();
      if (!/^(?:https:\/\/|\/(?!\/))/i.test(value) || value.includes('\\')) continue;
      let target;
      try { target = new URL(value, location.href); } catch { continue; }
      if (target.username || target.password || (target.protocol !== 'https:' && target.origin !== location.origin)) continue;
      if (frame.classList.contains('keep-ratio')) {
        const w = Number(frame.width), h = Number(frame.height);
        if (w > 0 && h > 0) frame.style.aspectRatio = w + ' / ' + h;
      }
      if (frame.src !== target.href) frame.src = target.href;
    }
  }
  const syncTheme=()=>{
    syncEmbeds();
    const isDark=root.dataset.theme==='dark';
    if(toggle){toggle.querySelector('.theme-icon').textContent=isDark?'☀':'☾';toggle.setAttribute('aria-label',root.lang==='en'?(isDark?'Use light theme':'Use dark theme'):(isDark?'切換淺色模式':'切換深色模式'));}
  };
  syncTheme();
  toggle?.addEventListener('click',()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem(document.documentElement.dataset.themeKey,root.dataset.theme)}catch{}
    syncTheme();
  });
  const hero = document.querySelector('.hero');
  if (hero && root.dataset.sky === 'animated') {
    const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    hero.addEventListener('pointermove', event => {
      if (!pointerMotion.matches) return;
      const bounds = hero.getBoundingClientRect();
      hero.style.setProperty('--mist-x', ((event.clientX - bounds.left) / bounds.width - .5) * 75 + 'px');
      hero.style.setProperty('--mist-y', ((event.clientY - bounds.top) / bounds.height - .5) * 42 + 'px');
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      hero.style.removeProperty('--mist-x');
      hero.style.removeProperty('--mist-y');
    });
  }
  for (const avatar of document.querySelectorAll('.friend-avatar img')) {
    avatar.addEventListener('error', () => { avatar.hidden = true; }, { once: true });
    if (avatar.complete && !avatar.naturalWidth) avatar.hidden = true;
  }
  const englishReader = root.lang === 'en';
  const toolbar = englishReader
    ? { close:'Close', code:'Code', fold:'Collapse', open:'Expand', zoom:'Enlarge', copied:'Copied', copy:'Copy', manual:'Copy manually', copiedLink:'Link copied', manualLink:'Copy the article link manually' }
    : { close:'關閉', code:'程式碼', fold:'收起', open:'展開', zoom:'放大', copied:'已複製', copy:'複製', manual:'請手動複製', copiedLink:'連結已複製', manualLink:'請手動複製文章連結' };
  let codeSample = 0;
  let codeDialog;
  function openCode(pre, title) {
    if (!codeDialog) {
      codeDialog = document.createElement('dialog');
      codeDialog.className = 'prose code-preview';
      codeDialog.setAttribute('aria-labelledby', 'code-preview-title');
      codeDialog.innerHTML = `<div class="code-block">
        <div class="code-toolbar"><strong id="code-preview-title"></strong>
          <form method="dialog"><button type="submit" class="code-toggle" autofocus>${toolbar.close}</button></form>
        </div></div>`;
      codeDialog.addEventListener('close', () => codeDialog.querySelector('pre')?.remove());
      document.body.append(codeDialog);
    }
    const sample = pre.cloneNode(true);
    sample.removeAttribute('id');
    sample.hidden = false;
    codeDialog.querySelector('#code-preview-title').textContent = title;
    codeDialog.querySelector('.code-block').append(sample);
    codeDialog.showModal();
  }
  function initCodeControls(scope) {
    scope.querySelectorAll('.code-toggle').forEach(button => {
      const block = button.closest('.code-block');
      const pre = block?.querySelector('pre');
      if (!pre || pre.id) return;
      pre.id = 'code-sample-' + ++codeSample;
      const label = block.querySelector('.code-toolbar > span');
      const title = label?.textContent || toolbar.code;
      const fold = document.createElement('div');
      fold.className = 'code-fold';
      pre.replaceWith(fold);
      const clip = document.createElement('div');
      fold.append(clip);
      clip.append(pre);
      button.setAttribute('aria-controls', pre.id);
      if (label && !root.hasAttribute('data-no-fold')) button.replaceChildren(label);
      button.hidden = root.hasAttribute('data-no-fold');
      function setExpanded(open) {
        fold.inert = !open;
        button.setAttribute('aria-expanded', String(open));
        button.title = (open ? toolbar.fold : toolbar.open) + ' ' + title;
        button.setAttribute('aria-label', button.title);
      }
      setExpanded(true);
      button.addEventListener('click', () => setExpanded(fold.inert));
      const expand = document.createElement('button');
      expand.type = 'button';
      expand.className = 'code-toggle';
      expand.textContent = toolbar.zoom;
      expand.setAttribute('aria-haspopup', 'dialog');
      expand.addEventListener('click', () => openCode(pre, title));
      if (!root.hasAttribute('data-no-zoom')) button.after(expand);
      block.querySelector('.code-toolbar').prepend(button);
    });
    if (root.hasAttribute('data-no-copy')) return scope.querySelectorAll('.copy-code').forEach(button=>button.remove());
    scope.querySelectorAll('.copy-code').forEach(button=>button.addEventListener('click',async()=>{
      const code=button.closest('.code-block')?.querySelector('code')?.textContent||'';
      try{await navigator.clipboard.writeText(code);button.textContent=toolbar.copied;setTimeout(()=>button.textContent=toolbar.copy,1400);}
      catch{button.textContent=toolbar.manual;}
    }));
  }
  const permalink = document.querySelector('.reading-column > .article-end > .article-permalink');
  if (permalink) {
    const label = permalink.textContent;
    let reset;
    permalink.hidden = false;
    permalink.addEventListener('click', async () => {
      const url = location.origin + location.pathname;
      try {
        await navigator.clipboard.writeText(url);
        permalink.textContent = toolbar.copiedLink;
        clearTimeout(reset);
        reset = setTimeout(() => permalink.textContent = label, 2200);
      } catch {
        const input = document.createElement('input');
        input.readOnly = true;
        input.value = url;
        input.setAttribute('aria-label', toolbar.manualLink);
        permalink.replaceWith(input);
        input.focus();
        input.select();
        input.addEventListener('blur', () => input.replaceWith(permalink), {once:true});
      }
    });
  }
  initCodeControls(document);
  document.addEventListener('article-unlocked', event => {
    initCodeControls(event.target);
    syncEmbeds(event.target);
  });
  const content=document.querySelector('#article-content');
  if(content){
    const tocLinks=[...document.querySelectorAll('[data-toc-id]')];
    const headings=[...content.querySelectorAll('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]')];
    let scheduled=false;
    const update=()=>{
      scheduled=false;
      const rect=content.getBoundingClientRect(),pct=Math.round(Math.min(100,Math.max(0,(-rect.top+86)/Math.max(1,rect.height-innerHeight+86)*100)));
      document.querySelectorAll('.read-percent').forEach(label=>{label.textContent=pct+'%'});
      document.querySelectorAll('.toc-progress span').forEach(bar=>{bar.style.width=pct+'%'});
      let active=headings[0];
      for(const h of headings){if(h.getBoundingClientRect().top<=110)active=h;else break;}
      tocLinks.forEach(a=>{const selected=a.dataset.tocId===active?.id;a.classList.toggle('active',selected);if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    };
    const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update)}};
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);update();
    const drawer = document.querySelector('.mobile-toc-drawer');
    const toggleToc = document.querySelector('.mobile-toc-toggle');
    if (drawer && toggleToc) {
      toggleToc.hidden = false;
      toggleToc.addEventListener('click', () => {
        drawer.showModal();
        toggleToc.setAttribute('aria-expanded', 'true');
        drawer.querySelector('[aria-current="location"]')?.scrollIntoView({ block: 'nearest' });
      });
      drawer.addEventListener('close', () => toggleToc.setAttribute('aria-expanded', 'false'));
      drawer.addEventListener('click', event => {
        if (event.target === drawer || event.target.closest('.mobile-toc-close, [data-toc-id]')) drawer.close();
      });
      matchMedia('(max-width: 850px)').addEventListener('change', event => {
        if (!event.matches && drawer.open) drawer.close();
      });
    }
  }
})();
