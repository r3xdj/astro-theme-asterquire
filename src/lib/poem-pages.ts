import type { CheerioAPI } from 'cheerio/slim';

// Keep stanzas together. Split oversized stanzas only at top-level line breaks
// so inline emphasis, links and math remain intact.
export function poemPages($: CheerioAPI) {
  const pages: string[] = [];
  const limit = 8;
  let used = 0;
  for (const stanza of $.root().children('p').toArray()) {
    const lines = [''];
    for (const node of $(stanza).contents().toArray()) {
      if ($(node).is('br')) lines.push('');
      else lines[lines.length - 1] += $.html(node);
    }
    // A numbered stanza gets its own page. Its title is separate from the verse.
    const title = lines.length > 1 && $(stanza).children().first().hasClass('stanza-title')
      ? lines.shift() + '<br>' : '';
    if (title) used = 0;
    for (let i = 0; i < lines.length; i += limit) {
      const chunk = lines.slice(i, i + limit);
      if (!used || used + 1 + chunk.length > limit) {
        pages.push('');
        used = 0;
      }
      pages[pages.length - 1] += '<p>' + (i === 0 ? title : '') + chunk.join('<br>') + '</p>';
      used += chunk.length + Number(used > 0);
    }
  }
  return pages;
}
