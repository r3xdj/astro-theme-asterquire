import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { catalog } from './lib/profile-icons';
import { projectIconKind } from './lib/project-icon';
import { articleLoader } from './lib/article-loader';
import { protectedManifest } from './lib/content-paths.mjs';

const articleMetadata = z.object({
  title: z.string().min(1), date: z.union([z.string(), z.date()]).optional(),
  description: z.string().nullish(), cover: z.string().nullish(),
  categories: z.union([z.array(z.string()), z.string()]).nullish(),
});
const articleSchema = articleMetadata.extend({
  tags: z.union([z.array(z.string().trim().min(1).max(32)), z.string().trim().min(1).max(32)]).nullish(),
  pinned: z.boolean().optional(),
  novel: z.object({
    status: z.enum(['serial', 'complete']),
    next: z.string().optional(),
    scenes: z.array(z.enum(['auto','rain','night','dusk','dawn','none'])).optional(),
  }).optional(),
  work: z.object({
    title: z.string().trim().min(1),
    label: z.string().trim().min(1).max(40).optional(),
    creator: z.string().optional(),
    links: z.record(z.string().min(1), z.url({ protocol: /^https?$/ })).optional(),
  }).optional(),
  writtenAt: z.string().trim().transform(value =>
    value.replace(/^(\d{4})[.-](\d{1,2})[.-](\d{1,2})/, (_, y, m, d) =>
      [y, m.padStart(2, '0'), d.padStart(2, '0')].join('-')).replace(' ', 'T')
  ).pipe(z.union([z.iso.date(), z.iso.datetime({ local: true, precision: -1 })])).optional(),
  fragment: z.enum(['postcard','poem','carousel','photo','essay']).optional(),
  poemAlign: z.enum(['left','center','right']).optional(),
  series: z.string().trim().min(1).optional(),
  order: z.number().int().nonnegative().optional(),
  draft: z.boolean().optional(), published: z.boolean().optional(),
  password: z.never().optional(), encrypt: z.literal(false).optional(),
});
const articles = defineCollection({ loader: articleLoader(), schema: articleSchema });

const protectedArticles = defineCollection({
  loader: file(protectedManifest),
  schema: articleMetadata.pick({ title: true, date: true, categories: true }).extend({
    slug: z.string(), pinned: z.boolean().optional(), listed: z.boolean(), prompt: z.string().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ base: './source', pattern: '{projects,goals,resources,links}/index.md',
    generateId: ({ entry }) => entry.split('/')[0] }),
  schema: z.object({
    title: z.string(),
    // Older Studio versions wrote unquoted Taipei wall times. The YAML
    // loader reads them as UTC Dates, so retain the original clock digits.
    updated: z.union([z.string(), z.date().transform(d => d.toISOString().slice(0, 19).replace('T', ' '))]).optional(),
  }),
});

const about = defineCollection({
  loader: glob({ base: './source/about', pattern: 'index.md', generateId: () => 'about' }),
  schema: z.object({
    title: z.string(), name: z.string(), handle: z.string(), headline: z.string(), avatar: z.string(), summary: z.string(),
    skills: z.array(z.union([z.string().trim().min(1).max(80), z.object({
      name: z.string().trim().min(1).max(80),
      icon: z.string().trim().min(1).max(80).optional(),
      symbol: z.string().trim().min(1).max(16).optional(),
      color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      image: z.string().max(400).regex(/^\/img\/(?!.*(?:\.\.|\/\/))[\p{L}\p{M}\p{N}_ .()/-]+\.(?:png|webp|gif|jpe?g|svg|avif)$/iu).optional(),
    }).passthrough()])),
    fields: z.array(z.union([z.string().trim().min(1).max(80), z.object({
      name: z.string().trim().min(1).max(80),
      icon: z.string().trim().min(1).max(80).optional(),
      symbol: z.string().trim().min(1).max(16).optional(),
      color: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      image: z.string().max(400).regex(/^\/img\/(?!.*(?:\.\.|\/\/))[\p{L}\p{M}\p{N}_ .()/-]+\.(?:png|webp|gif|jpe?g|svg|avif)$/iu).optional(),
    }).passthrough()])),
    socials: z.object({ GitHub: z.string(), YouTube: z.string(), Instagram: z.string(), LinkedIn: z.string() }),
  }),
});

const tags = z.array(z.string().trim().min(1).max(40)).default([]);
const entry = z.object({
  date: z.string(), title: z.string(), tags,
  category: z.string().trim().min(1).max(40).optional(),
}).passthrough();
const timelineFilters = z.object({
  category: z.boolean().optional(),
  tag: z.boolean().optional(),
}).passthrough().optional();
const timeline = defineCollection({
  loader: glob({ base: './source/about', pattern: 'timeline.yml' }),
  schema: z.object({
    filters: timelineFilters,
    groups: z.array(z.object({
      title: z.string().trim().min(1).max(40), items: z.array(entry),
      filters: timelineFilters,
    }).passthrough()).default([]),
    certificate: z.array(entry).default([]),
    competition: z.array(entry).default([]),
    activity: z.array(entry).default([]),
  }).passthrough(),
});

const groups = <T extends z.ZodType>(item: T) => z.object({ groups: z.array(z.object({
  id: z.string(), title: z.string(), items: z.array(item),
})) });

const projects = defineCollection({
  loader: glob({ base: './source/projects', pattern: 'projects.yml' }),
  schema: groups(z.object({
    title: z.string(), kind: z.string(), description: z.string(), details: z.string().optional(),
    relatedArticles: z.array(z.string().trim().min(1).max(255).regex(/^[^/\\?#\u0000-\u001f]+$/u))
      .refine(items => new Set(items).size === items.length, 'Duplicate article slug').optional(),
    icon: z.string().trim().max(400).refine(value => !!projectIconKind(value, catalog),
      'Use a built-in icon, one symbol or an image under /img/.').optional(),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]), note: z.string().optional(),
  })),
});

const resources = defineCollection({
  loader: glob({ base: './source/resources', pattern: 'resources.yml' }),
  schema: groups(z.object({
    title: z.string(), url: z.string(), kind: z.string(), badge: z.string().optional(),
    description: z.string().optional(), note: z.string().optional(),
  })),
});

const progress = z.object({ completed: z.number().int().nonnegative(), total: z.number().int().positive() });
const goals = defineCollection({
  loader: glob({ base: './source/goals', pattern: 'goals.yml' }),
  schema: groups(z.object({
    title: z.string(), period: z.string(), status: z.string(), achieved: z.boolean().optional(), tags,
    progress: progress.refine(({ completed, total }) => completed <= total).optional(),
    tasks: z.array(progress.extend({ title: z.string() })
      .refine(({ completed, total }) => completed <= total)).optional(),
  })),
});

const links = defineCollection({
  loader: glob({ base: './source/links', pattern: 'friends.yml' }),
  schema: z.object({ friends: z.array(z.object({
    name: z.string().min(1), link: z.string(), avatar: z.string().optional(), descr: z.string().optional(),
  })) }),
});

export const collections = { articles, protectedArticles, pages, about, timeline, projects, resources, goals, links };
