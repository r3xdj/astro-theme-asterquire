import { t } from './site';
import { load } from 'cheerio/slim';
import { librarySchema, type Collection } from './library-schema';
import { connectNotes } from './notes';
import { workSources } from './work-source.mjs';
import { poemAlignment } from './article-loader';
import { isDraft } from './article-source.mjs';
import { assetUrl, renderMarkdown } from './markdown.mjs';
import { getLinkResolver } from './content';
import { getPosts, type Post } from './content';
import { workHash } from './work-link';
import { bookChapters } from './fiction';

const config = import.meta.glob('../../source/_collections/library.json', {
  eager: true,
  import: 'default',
});
const data = librarySchema.parse(Object.values(config)[0] ?? { version: 1, books: [], notes: [] });
const studio = import.meta.env.DEV && process.env.ASTERQUIRE_LIBRARY === '1';
export const workNote = (slug: string) => data.notes.find((n) => n.slug === slug);
export const bookUrl = (id: string) => '/library/collections/' + id + '/';
export const readingDate = (p: Post) => p.writtenAt?.slice(0, 10) || p.date;
export const workKind = (p: Post) =>
  p.novel
    ? t.novels
    : p.fragment === 'poem'
      ? t.rPoem
      : p.fragment === 'photo'
        ? t.rPhoto
        : p.fragment === 'essay'
          ? t.rEssay
          : t.rNote;
export const literary = (p: Post) => {
  const mode = workNote(p.slug)?.listing;
  return (
    !p.locked &&
    p.listed &&
    !p.draft &&
    mode !== 'hide' &&
    (mode === 'show' || !!p.novel || (!p.work && ['poem', 'essay'].includes(p.fragment || '')))
  );
};
export const passages = (p: Post) => {
  if (!workNote(p.slug)?.quotes.length) return [];
  const $ = load(p.html, {}, false);
  const text = $.root().text().replace(/\s/g, '');
  return (workNote(p.slug)?.quotes || []).filter((q) => text.includes(q.replace(/\s/g, '')));
};
let cache: Promise<Post[]> | undefined;
export function manuscripts() {
  return (cache ??= loadManuscripts());
}
async function loadManuscripts(): Promise<Post[]> {
  const resolve = await getLinkResolver();
  const drafts: Post[] = Array.from(workSources(), ({ data, slug, body, genre }) => {
    const { html, headings } = renderMarkdown(body, slug, resolve);
    const words = body.match(/\p{Script=Han}|[A-Za-z0-9]+/gu)?.length ?? 0;
    return {
      title: String(data.title),
      slug,
      url: '',
      listed: false,
      draft: isDraft(data),
      date: '',
      publishedAt: '',
      writtenAt: data.writtenAt ? String(data.writtenAt) : undefined,
      poemAlign: poemAlignment(data.poemAlign, slug),
      categories: [],
      words,
      minutes: Math.max(1, Math.ceil(words / 280)),
      description: String(data.description ?? ''),
      cover: assetUrl(slug, data.cover),
      fragment:
        data.fragment ?? (genre === 'poetry' ? 'poem' : genre === 'essays' ? 'essay' : undefined),
      novel: data.novel ?? (genre === 'fiction' ? { status: 'complete' } : undefined),
      html,
      headings: headings.map((h) => ({ ...h, id: String(h.id) })),
    };
  });
  // Only resolve outbound citations. A manuscript has no stand-alone URL.
  if (drafts.length) connectNotes(drafts, await getPosts(false));
  return drafts;
}
export async function library() {
  const posts = (await getPosts(studio)).filter(
    (p) => (studio || !p.draft) && !p.locked && p.listed,
  );
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  for (const work of await manuscripts()) {
    if (bySlug.has(work.slug)) throw Error('作品與文章代號重複 · ' + work.slug);
    bySlug.set(work.slug, work);
  }
  const volumes = data.books
    .filter((b) => studio || b.visibility === 'public')
    .map((book) => {
      const items = book.sections.flatMap((section, sectionIndex) =>
        section.works.flatMap((w) => {
          const work = bySlug.get(w.slug);
          if (
            w.hidden ||
            !work ||
            (work.draft && book.visibility !== 'draft')
          )
            return [];
          return [{ section: section.title, sectionIndex, work }];
        }),
      );
      return { book, items, url: bookUrl(book.id) };
    })
    .filter((v) => v.items.length > 0);
  return {
    volumes,
    works: posts.filter(literary).sort((a, b) => readingDate(b).localeCompare(readingDate(a))),
  };
}
export type Volume = Awaited<ReturnType<typeof library>>['volumes'][number];
// One link per work, in shelf order. Studio can also preview unpublished books.
export function publicPieces(volumes: Volume[]) {
  const pieces = new Map<string, Post>();
  for (const { book, url, items } of volumes) {
    if (book.visibility !== 'public') continue;
    for (const { work } of items) {
      if (work.draft || work.locked || pieces.has(work.slug)) continue;
      pieces.set(work.slug, work.listed ? work : { ...work, url: url + workHash(work.slug) });
    }
  }
  return [...pieces.values()];
}
export function timelineWorks(works: Post[], volumes: Volume[]) {
  const extra = publicPieces(volumes).filter(p => !p.listed && workNote(p.slug)?.listing !== 'hide');
  return [...works, ...extra].sort((a,b) => readingDate(b).localeCompare(readingDate(a)));
}
export const fontOf = (b: Pick<Collection, 'font'>) =>
  b.font === 'pen'
    ? '"LXGW WenKai TC",serif'
    : b.font === 'sans'
      ? 'system-ui,sans-serif'
      : '"Noto Serif TC",PMingLiU,serif';
// Standalone Studio previews have no volume ID. Prefer the first visible
// membership in shelf order without filtering out unpublished manuscripts.
export function manuscriptFont(post: Post) {
  const book = data.books.find(b => b.sections.some(s =>
    s.works.some(w => w.slug === post.slug && !w.hidden)));
  return book ? fontOf(book) : post.fragment === 'poem' ? fontOf({font:'pen'}) : undefined;
}
export function asPost(v: Volume): Post {
  const { book, items } = v;
  const words = items.reduce((total, x) => total + x.work.words, 0);
  return {
    slug: 'library/' + book.id,
    title: book.title,
    url: v.url,
    words,
    minutes: Math.max(1, Math.ceil(words / 280)),
    date: '',
    publishedAt: '',
    description: book.subtitle,
    cover: book.cover,
    draft: false,
    listed: false,
    html: '',
    headings: [],
    categories: [],
    novel: { status: book.status === 'complete' ? 'complete' : 'serial' },
  };
}
export function volumeChapters(v: Volume) {
  return v.items.map(({ work, section }, i) => {
    const $ = load(work.html, {}, false);
    // Avoid collisions between heading and footnote anchors in different works.
    $('[id]').each((_, el) => {
      const id = $(el).attr('id');
      $(el).attr('id', 'part-' + i + '-' + id);
    });
    $('a[href^="#"]').each((_, el) => {
      $(el).attr('href', '#part-' + i + '-' + $(el).attr('href')!.slice(1));
    });
    return {
      title: work.title,
      body: $.html(),
      number: String(i + 1).padStart(2, '0'),
      section,
      work,
      light: v.book.atmosphere === 'auto' ? bookChapters(work)[0].light : v.book.atmosphere,
    };
  });
}
