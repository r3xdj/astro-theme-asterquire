import { t } from './site'
import { z } from 'astro/zod'
import { readYaml } from './article-source.mjs'
import { getRoutedPosts } from './content'
export const stickies = z.object({
  intro: z.string().max(300),
  notes: z.array(z.object({
    id: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v, '請使用有效日期'),
    state: z.enum(['draft', 'public', 'archived']),
    text: z.string().max(5000).refine(s => !!s.trim(), '請寫一點內容'),
    title: z.string().max(100).optional(),
    label: z.string().max(40).optional(),
    pinned: z.boolean().optional(),
    color: z.enum(['violet','sky','rose','mint','sand']).optional()
  }).strict()).refine(rows => new Set(rows.map(n=>n.id)).size === rows.length, '便利貼 ID 不可重複')
}).strict()

// This module is only imported by Astro frontmatter. Drafts never enter hydrated props.
const files = import.meta.glob('../../source/stickies/stickies.yml', {query:'?raw',eager:true,import:'default'})
const raw = Object.values(files)[0]
// Older practice copies have no board yet. Never silently accept a malformed one.
const board = stickies.parse(raw === undefined ? { intro: '', notes: [] } : readYaml(String(raw)))
export const intro = board.intro
export const published = board.notes.filter(n=>n.state==='public')
  .sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.date.localeCompare(a.date))

export async function boardCards() {
  const locked = (await getRoutedPosts())
    .filter(p=>!p.listed && p.locked && /^stickies\/[^/]+$/.test(p.slug))
    .map(p=>({
      id: 'locked-' + p.locked!.payloadUrl.split('/').pop()!.split('.')[0],
      date: p.date, title: p.title, pinned: p.pinned, label: t.pgLocked, color: 'rose',
      lock: p.locked!, url: p.url,
    }))
  return [...published,...locked].sort((a,b)=>
    Number(!!b.pinned)-Number(!!a.pinned)||b.date.localeCompare(a.date))
}
