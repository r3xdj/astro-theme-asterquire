import { z } from 'zod'
import settings from './site.json'
import coreZh from './i18n/zh-TW.json'
import coreEn from './i18n/en.json'
import pagesZh from './i18n/pages.zh-TW.json'
import pagesEn from './i18n/pages.en.json'
import readingZh from './i18n/reading.zh-TW.json'
import readingEn from './i18n/reading.en.json'
import intros from './page-intros.json'
import pkg from '../../package.json'

const zh = { ...coreZh, ...pagesZh, ...readingZh }
const en = { ...coreEn, ...pagesEn, ...readingEn }
const catalogs = { 'zh-TW': zh, en } satisfies Record<string, typeof zh>
const text = z.string().trim().max(300).default('')
export const site = z.strictObject({
  $schema: z.string().optional(),
  language: z.enum(['zh-TW', 'en']).default('zh-TW'),
  tags: z.boolean().default(false),
  includeCollectionWorksInTimeline: z.boolean().default(false),
  includeCollectionWorks: z.boolean().default(false),
  homePageSize: z.number().int().positive().default(8),
  archivePageSize: z.number().int().positive().default(10),
  titles: z.record(z.string(), z.string().trim().max(80)).default({}),
  homeTitle: text, hero: text, subtitle: text, description: text,
  feedLanguage: z.string().regex(/^(?:[a-zA-Z]{2,8}(?:-[a-zA-Z0-9]{1,8})*)?$/).default(''),
  feedTitle: text, feedDescription: text, feedAuthor: text,
}).parse(settings)
export const themeVersion = pkg.asterquire.version
export const locale = site.language
export const t = catalogs[locale]
export const feedLanguage = site.feedLanguage || locale

// Shipped labels follow the locale. Explicit overrides can even pin the old default.
export function titleFor(key: keyof typeof zh, original?: string) {
  return site.titles[key] || (original?.trim() && original.trim() !== zh[key] ? original : t[key])
}
export function heroLink(key: 'articleLink'|'mapLink'|'fragmentsLink'|'libraryLink', label: string) {
  return label === zh[key] ? t[key] : label
}
const translated: Partial<Record<keyof typeof intros, string>> = {
  library:'Some memories belong between the covers of a book.',
  timeline:'Works without a writing date use the publication date.',
  map:'Select a point to locate it. Select again to open it.',
  mouse:'Drag stars or categories. Scroll to zoom.',
  touch:'Pan with one finger and pinch to zoom.',
  orbit:'Choose the star for a random friend. Select their planet or name to visit.',
  friends:'Select a friend to visit their site.',
  resources:'Updated regularly',
}
export const copy = structuredClone(intros)
if (locale === 'en') for (const key of Object.keys(translated) as (keyof typeof intros)[]) {
  if (copy[key].text === copy[key].default) copy[key].text = translated[key]!
}
