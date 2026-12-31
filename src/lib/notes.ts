import { bodyLinksSpanned } from '@osdlc/markdown-link';
import { load } from 'cheerio/slim';
import { esc, slugify } from './markdown.mjs';
import { liveSite } from './content-paths.mjs';
import type { Post } from './content';

export function chapters(posts: Post[], post: Post) {
  if (!post.series) return [];
  return posts.filter(item => item.series === post.series)
    .sort((a,b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug));
}

function excerpt(html: string, id: string | undefined, url: string, prefix: string) {
  const $ = load(html, {}, false);
  if (id?.startsWith('note-block-')) {
    const block = $('#'+id).closest('.math-block');
    if (!block.length) return '';
    $.root().html(block.toString());
  } else if (id) {
    const start = $(':header').filter((_, h) => h.attribs.id === id).first();
    if (!start.length) return '';
    const level = Number(start[0].tagName[1]);
    const stop = Array.from({length:level}, (_,i) => 'h'+(i+1)).join(',');
    const section = start.nextUntil(stop);
    if (!section.length) return '';
    $.root().html(section.toString());
  }
  // Embedded references remain links. Never recursively expand a cycle.
  $('[id]').each((_, el) => { el.attribs.id = prefix + el.attribs.id; });
  $('a[href^="#"]').each((_, el) => { el.attribs.href = url + el.attribs.href; });
  $('label[for]').each((_, el) => { el.attribs.for = prefix + el.attribs.for; });
  return $.html();
}

export function connectNotes(posts: Post[], targets: Post[] = posts) {
  // Explicit article links can point to a public lock screen. Only readable
  // articles participate in title lookup and transclusion.
  const listed = targets.filter(p => p.listed && !p.draft);
  const routes = new Set(listed.map(p => p.slug));
  const published = listed.filter(p => !p.locked);
  const slugs = new Map(published.map(p => [p.slug, p]));
  const titles = new Map<string, Post | null>();
  for (const post of published) titles.set(post.title, titles.has(post.title) ? null : post);
  const embeds: { post: Post; marker: string; target: Post; id?: string; label: string; href: string }[] = [];
  for (const post of posts) {
    if (!post.html.includes('[[') && !post.html.includes('<a ')) continue;
    const $ = load(post.html, {}, false);
    const refs = new Set<string>();
    let repaired = false;
    $('a[href]').each((_, a) => {
      try {
        const url = new URL(a.attribs.href, liveSite + post.url);
        if (url.origin !== liveSite) return;
        const slug = decodeURIComponent(url.pathname).replace(/^\/|\/$/g, '');
        if (slug !== post.slug && routes.has(slug)) refs.add(slug);
        // Legacy headings can be double-encoded or have different punctuation and case.
        const target = slugs.get(slug);
        if (!target || !url.hash) return;
        const hash = decodeURIComponent(url.hash.slice(1));
        if (target.headings.some(h => h.id === hash)) return;
        const key = slugify(decodeURIComponent(hash)).toLowerCase();
        const matches = target.headings.filter(h => h.id.toLowerCase() === key);
        if (matches.length === 1) {
          a.attribs.href = a.attribs.href.split('#')[0] + '#' + encodeURIComponent(matches[0].id);
          repaired = true;
        }
      } catch { /* Ignore malformed external URLs. */ }
    });
    if (post.html.includes('[[')) {
      $('*').contents().each((_, node) => {
        if (node.type !== 'text' || !node.data.includes('[[') ||
          $(node).parents('a,code,pre,script,style,textarea,.katex,.code-toolbar').length) return;
        let out = '', cursor = 0;
        for (const ref of bodyLinksSpanned(node.data)) {
          if (ref.kind !== 'wikilink' && ref.kind !== 'embed') continue;
          const key = ref.target.replace(/\.md$/, '');
          const target = slugs.get(key) ?? titles.get(key);
          if (!target) continue;
          const heading = target.headings.find(h => h.text === ref.heading || h.id === ref.heading);
          let id = heading?.id;
          if (ref.heading && !id) {
            const doc = load(target.html, {}, false);
            id = doc('.math-label').filter((_,el) => doc(el).text().trim() === ref.heading).first().attr('id');
            if (!id) {
              const previous = doc('.math-label[data-module-before]').filter((_,el) => el.attribs['data-module-before'] === ref.heading);
              if (previous.length === 1) id = previous.attr('id');
            }
            if (!id) continue;
          }
          const label = esc(ref.alias || ref.heading || target.title);
          const href = target.url + (id ? '#' + encodeURIComponent(id) : '');
          if (post !== target) refs.add(target.slug);
          out += esc(node.data.slice(cursor, ref.start));
          const marker = 'note-' + embeds.length;
          const embed = ref.kind === 'embed' && $(node).parent().is('p') && $(node).parent().text().trim() === node.data.slice(ref.start, ref.end);
          if (embed) embeds.push({post, marker, target, id, label, href});
          out += '<a class="wiki-link" href="' + esc(href) + '"' + (embed ? ' data-embed="'+marker+'"' : '') + '>' + label + '</a>';
          cursor = ref.end;
        }
        if (cursor) $(node).replaceWith(out + esc(node.data.slice(cursor)));
      });
    }
    if (repaired || post.html.includes('[[')) post.html = $.html();
    post.references = [...refs];
  }
  const sources = new Map(published.map(p => [p.slug, p.html]));
  for (const {post, marker, target, id, label, href} of embeds) {
    const $ = load(post.html, {}, false);
    const fragment = excerpt(sources.get(target.slug)!, id, target.url, marker + '-');
    if (!fragment) continue;
    $('a[data-embed="'+marker+'"]').parent().replaceWith(
      '<details class="note-embed" data-pagefind-ignore><summary>'+label+'</summary>' +
      '<div class="note-excerpt">'+fragment+'</div><a class="note-source" href="'+esc(href)+'">'+esc(target.title)+' ↗</a></details>');
    post.html = $.html();
  }
}
