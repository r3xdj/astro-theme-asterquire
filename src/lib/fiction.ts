import { load } from 'cheerio';
import type { Post } from './content';

export function bookChapters(post: Post) {
  const $ = load(post.html, null, false);
  const headings = $.root().children('h2').toArray();
  const sections = headings.length
    ? headings.map((el, i) => ({
        title: $(el).text(),
        body: (i === 0 ? $(el).prevAll().toArray().reverse() : [])
          .concat($(el).nextUntil('h2').toArray())
          .map((node) => $.html(node))
          .join('\n'),
      }))
    : [{ title: post.title, body: post.html }];
  return sections.map(({ title, body }, i) => {
    const scene = post.novel?.scenes?.[i] || 'auto';
    const words = title + ' ' + load(body).text();
    const light =
      scene !== 'auto'
        ? scene
        : /雨|傘|潮濕/.test(words)
          ? 'rain'
          : /晨|黎明|天亮|日出/.test(words)
            ? 'dawn'
            : /夕陽|黃昏|日落|晚霞/.test(words)
              ? 'dusk'
              : 'night';
    return { title, body, light, number: String(i + 1).padStart(2, '0') };
  });
}
