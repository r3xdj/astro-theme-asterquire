import { z } from 'astro/zod';
const text = z.string().max(100000);
const name = z.string().trim().min(1).max(300);
const path = z
  .string()
  .max(600)
  .refine((s) => !s || (/^\/(?!\/)/.test(s) && !/[\\<>\x00-\x1f]/.test(s) && !s.includes('..')));
export const bookSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,74}$/),
    title: name,
    author: name,
    subtitle: text,
    type: z.enum(['poetry', 'essays', 'novels', 'collections']),
    visibility: z.enum(['draft', 'public']),
    status: z.enum(['ongoing', 'complete']),
    color: z.string().regex(/^#[a-f\d]{6}$/i),
    font: z.enum(['serif', 'pen', 'sans']),
    season: z.enum(['auto', 'spring', 'summer', 'autumn', 'winter', 'none']),
    atmosphere: z.enum(['auto', 'dawn', 'dusk', 'night', 'rain', 'none']),
    cover: path,
    back: path,
    dedication: text,
    preface: text,
    afterword: text,
    sections: z.array(
      z.strictObject({
        title: name,
        works: z.array(z.strictObject({ slug: name, hidden: z.boolean() })),
      }),
    ),
  })
  .refine((b) => {
    const ids = b.sections.flatMap((s) => s.works.map((w) => w.slug));
    return ids.length === new Set(ids).size;
  }, '同一本書不可重複收錄作品');
export const librarySchema = z
  .strictObject({
    version: z.literal(1),
    books: z.array(bookSchema),
    notes: z.array(
      z.strictObject({
        slug: name,
        quotes: z.array(z.string().trim().min(1).max(500)),
        note: text,
        date: z.union([z.literal(''), z.iso.date()]),
        listing: z.enum(['auto', 'show', 'hide']),
      }),
    ),
  })
  .refine(
    (s) =>
      new Set(s.books.map((b) => b.id)).size === s.books.length &&
      new Set(s.notes.map((n) => n.slug)).size === s.notes.length,
    '書籍網址或手記重複',
  );
export type Collection = z.infer<typeof bookSchema>;
export type Catalogue = z.infer<typeof librarySchema>;
export const kinds = { poetry: '詩集', essays: '散文集', novels: '小說', collections: '選集' };
export const libraryPath = 'source/_collections/library.json';
