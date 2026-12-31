// Shared contract for Blog and Asterquire Studio. Keep the two copies aligned.
import { z } from 'zod'

const text = (n: number) =>
  z
    .string()
    .max(n)
    .regex(/^[^\x00-\x1f\x7f]*$/u)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
export function webFontSource(input: string) {
  if (/^studio-[a-f0-9]{24}\.woff2?$/.test(input)) return true
  if (!/^https:\/\/[^\s\\<>"'()#]+$/i.test(input) || input.length > 1024) return false
  try {
    const url = new URL(input)
    return !!url.hostname && !url.username && !url.password && /\.woff2?$/i.test(url.pathname)
  } catch {
    return false
  }
}
const font = z
  .string()
  .max(72)
  .regex(/^[\p{L}\p{M}\p{N} ._-]*$/u)
const px = z.number().int().min(12).max(36)
const tint = z.strictObject({ light: color.optional(), dark: color.optional() })
export const blockNames = {
  def: '定義',
  thm: '定理',
  lem: '引理',
  prop: '命題',
  cor: '推論',
  idea: '想法',
  proof: '證明',
  remark: '備註',
  info: '資訊',
  warning: '警告',
  danger: '危險',
}
export const syntaxNames = {
  h1: '一級標題',
  h2: '二級標題',
  h3: '三級標題',
  h4: '四級標題',
  h5: '五級標題',
  h6: '六級標題',
  link: '連結',
  strong: '粗體',
  em: '斜體',
  del: '刪除線',
  mark: '螢光筆',
  quote: '引用',
  inline: '行內程式碼',
  code: '程式區塊',
  formula: '數學式',
  table: '表格',
  lists: '清單',
  task: '核取方塊',
  keyword: '關鍵字',
  string: '字串',
  number: '數值',
  comment: '程式註解',
  function: '函式',
  operator: '運算子',
}
export const pageNames = {
  articles: '文章',
  map: '文章地圖',
  library: '文庫',
  projects: '專案',
  goals: '目標',
  resources: '資源',
  about: '關於',
  links: '友情連結',
  stickies: '便利貼',
  categories: '分類',
  archives: '歸檔',
}
export const switchNames = {
  search: '全站搜尋按鈕',
  rss: 'RSS 訂閱按鈕',
  theme: '明暗切換按鈕',
  comments: 'Giscus 留言',
  contributions: 'GitHub 貢獻圖',
  timeline: '個人經歷',
  profile: '首頁自介',
  toc: '文章目錄',
  series: '系列導覽',
  backlinks: '反向連結',
  related: '延伸閱讀',
  minutes: '閱讀時間',
  locate: '星圖定位',
  proofOpen: '預設展開證明',
  copy: '複製程式碼',
  zoom: '放大程式碼',
  fold: '摺疊程式碼',
  articleTrail: '標題上的分類路徑',
  articleAuthor: '作者與頭像',
  articleDate: '發布日期',
  articleDeck: '標題下的文章摘要',
  articleWords: '估計字數',
  tocNumbers: '目錄章節編號',
  tocProgress: '目錄閱讀進度',
  tocTop: '桌機目錄回頂端連結',
  seriesOpen: '預設展開系列清單',
  seriesNext: '系列上一篇與下一篇',
  articlePermalink: '文末複製文章連結',
}
export const featureDefault = (key: keyof typeof switchNames) =>
  !['articleWords', 'seriesOpen', 'articlePermalink'].includes(key)
export const fontNames = {
  body: '全站文字',
  heading: '標題',
  article: '文章正文',
  literary: '碎片與文庫',
  code: '程式碼',
  card: '首頁字卡',
}
export const pageIds = Object.keys(pageNames) as (keyof typeof pageNames)[]
const enumeration = <T extends object>(o: T) =>
  z.enum(Object.keys(o) as [Extract<keyof T, string>, ...Extract<keyof T, string>[]])
const typeRule = z.strictObject({
  google: z.boolean().optional(),
  family: font.optional(),
  size: px.optional(),
  mobile: px.optional(),
})
const pageRule = z.strictObject({
  id: enumeration(pageNames),
  label: text(18).optional(),
  nav: z.boolean(),
  enabled: z.boolean(),
})
// Only site-relative images or explicit HTTPS resources may become CSS URLs.
const image = text(512).refine((value) => {
  if (!value) return true
  if (/[\s\\'"()<>]/u.test(value)) return false
  if (/^\/(?!\/)/.test(value)) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}, '請填站內路徑或 HTTPS 圖片網址')
const target = text(240).refine((s) => !!s.trim())
const identifier = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,31}$/, '請用小寫英文字母開頭，可接數字、底線與連字號')
  .refine((v) => !Object.hasOwn(Object.prototype, v), '請換一個名稱')
const required = (max: number) => text(max).refine((s) => !!s.trim(), '請填入文字')
export const moduleSchema = z
  .strictObject({
    id: identifier,
    command: identifier,
    aliases: z.array(identifier).max(12),
    name: required(32),
    label: required(32),
    kind: z.enum(['box', 'proof']),
    numbering: z.enum(['none', 'plus', 'always']),
    group: identifier,
    format: z.enum(['decimal', 'padded', 'roman', 'alpha', 'chinese']),
    start: z.number().int().min(1).max(999),
    pattern: required(100).refine(
      (v) => v.includes('{n}') && !/[{}]/.test(v.replace(/\{(label|n|title)\}/g, '')),
      '編號格式要有 {n}，也可放 {label} 和 {title}',
    ),
    ending: text(20),
  })
  .refine((m) => m.kind !== 'proof' || m.numbering === 'none', '折疊式證明不編號')
export type BlockModule = z.infer<typeof moduleSchema>
const modulesSchema = z
  .array(moduleSchema)
  .max(80)
  .superRefine((modules, ctx) => {
    const commands = new Set<string>(),
      ids = new Set<string>(),
      groups = new Map<string, number>()
    for (const [i, m] of modules.entries()) {
      if (ids.has(m.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: '模組代號重複' })
      ids.add(m.id)
      for (const command of [m.command, ...m.aliases]) {
        if (commands.has(command))
          ctx.addIssue({ code: 'custom', path: [i, 'command'], message: '指令或別名重複 · ' + command })
        commands.add(command)
      }
      if (m.numbering !== 'none') {
        if (groups.has(m.group) && groups.get(m.group) !== m.start)
          ctx.addIssue({ code: 'custom', path: [i, 'start'], message: '同一編號組須使用相同起始值' })
        groups.set(m.group, m.start)
      }
    }
  })
export function resolveModules(settings?: {
  modules?: BlockModule[]
  blocks?: Record<string, { label?: string } | undefined>
}): BlockModule[] {
  if (settings?.modules) return settings.modules
  return Object.entries(blockNames).map(([id, name]) => {
    const numbered = ['def', 'thm', 'lem', 'prop', 'cor'].includes(id)
    return {
      id,
      command: id,
      name,
      aliases: id === 'thm' ? ['theorem'] : [],
      label: settings?.blocks?.[id]?.label?.trim() || name,
      kind: id === 'proof' ? 'proof' : 'box',
      numbering: numbered ? 'plus' : 'none',
      group: id === 'def' ? 'definition' : numbered ? 'theorem' : id,
      start: 1,
      format: 'decimal',
      pattern: '{label} {n}（{title}）',
      ending: id === 'proof' ? '∎' : '',
    }
  })
}
const articleLayout = z.enum(['article', 'reading', 'wide', 'notebook'])
const layoutKey = required(512).refine((v) => !Object.hasOwn(Object.prototype, v), '請換一個路徑')
// Each key matches one Astro slot. The first block remains available as a
// landmark. Main content on interactive pages stays mounted.
export const designPages = {
  about: {
    heading: '關於頁首',
    bio: '個人資料與自介',
    fields: '研究領域',
    github: 'GitHub 貢獻',
    timeline: '個人經歷',
    comments: '留言',
  },
  projects: { heading: '專案頁首', content: '專案與目錄', comments: '留言' },
  goals: { heading: '目標頁首', content: '目標與目錄', comments: '留言' },
  resources: { heading: '資源頁首', content: '資源與目錄', comments: '留言' },
  links: { heading: '友站頁首', orbit: '好友星系', info: '申請說明', comments: '留言' },
  stickies: { heading: '便利貼頁首', content: '便利貼與篩選' },
  library: {
    heading: '文庫頁首',
    filters: '書架分類',
    resume: '繼續閱讀',
    books: '書架',
    leaves: '散落的篇章',
  },
  archives: { heading: '歸檔頁首', content: '文章清單' },
  categories: { heading: '分類頁首', content: '分類與文章' },
  map: { content: '互動星圖' },
  missing: { heading: '找不到頁面', content: '回到文章' },
} as const
export type DesignPage = keyof typeof designPages
export const surfaceNames = { ...pageNames, missing: '404 頁面' }
export const protectedSection = (id: string) => id === 'content'
export const defaultSections = (page: DesignPage) =>
  Object.keys(designPages[page]).map((id) => ({ id, kind: 'section' as const, hidden: false }))
export const paletteKeys = {
  paper: '頁面底色',
  surface: '卡片底色',
  ink: '標題',
  body: '正文',
  muted: '次要文字',
  line: '分隔線',
  star: '星光',
  sunset: '暮色',
}
const palette = z.partialRecord(enumeration(paletteKeys), color)
const themeFields = {
  light: color,
  dark: color,
  daylight: palette.optional(),
  night: palette.optional(),
}
export const boxSchema = z
  .strictObject({
    width: z.number().int().min(25).max(100).optional(),
    x: z.number().int().min(0).max(75).optional(),
    height: z.number().int().min(0).max(2000).optional(),
    gap: z.number().int().min(0).max(320).optional(),
    padding: z.number().int().min(0).max(120).optional(),
    row: identifier.optional(),
    group: identifier.optional(),
    groupName: text(48).optional(),
    alignY: z.enum(['start', 'center', 'end', 'stretch']).optional(),
    span: z.number().int().min(1).max(12).optional(),
    order: z.number().int().min(0).max(31).optional(),
    hidden: z.boolean().optional(),
  })
  .refine((b) => (b.x ?? 0) + (b.width ?? 25) <= 100, '區塊超出欄寬')
const designBlock = z.strictObject({
  box: boxSchema.optional(),
  phone: boxSchema.optional(),
  id: identifier,
  kind: z.enum(['hero', 'feed', 'profile', 'shelf', 'board', 'text', 'divider', 'section']),
  format: z.enum(['plain', 'markdown', 'html']).optional(),
  css: z.string().max(3200).optional(),
  googleFont: font.optional(),
  width: z.number().int().min(25).max(100).optional(),
  hidden: z.boolean(),
  title: text(100).optional(),
  text: z
    .string()
    .max(12000)
    .regex(/^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f]*$/u)
    .optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  tone: z.enum(['plain', 'panel', 'accent']).optional(),
  link: text(48).optional(),
  href: text(512)
    .refine((value) => {
      if (!value) return true
      if (/[\s\\<>"']/u.test(value)) return false
      if (/^\/(?!\/)/.test(value) || /^#.+/.test(value)) return true
      try {
        const url = new URL(value)
        return /^https:\/\//i.test(value) && url.protocol === 'https:' && !url.username && !url.password
      } catch {
        return false
      }
    }, '請填 / 開頭的站內路徑、# 錨點或 HTTPS 網址')
    .optional(),
})
const sidePosition = z.enum(['left', 'right', 'top', 'bottom'])
const phoneSide = z.enum(['top', 'bottom']).optional()
const pageDesign = z.strictObject({
  phoneSide,
  main: z.array(designBlock).max(32),
  sidebar: z.array(designBlock).max(32),
  side: sidePosition,
})
export const designerSchema = z
  .strictObject({
    main: z.array(designBlock).max(32),
    sidebar: z.array(designBlock).max(32),
    side: sidePosition,
    phoneSide,
    pages: z.partialRecord(enumeration(designPages), pageDesign).optional(),
    themes: z
      .array(z.strictObject({ name: required(36), ...themeFields }))
      .max(24)
      .optional(),
    tokens: z.strictObject({
      ...themeFields,
      radius: z.number().int().min(0).max(40),
      gap: z.number().int().min(8).max(56),
      width: z.number().int().min(620).max(1320),
      leading: z.number().min(1.4).max(2.6),
    }),
    article: articleLayout,
    overrides: z.record(layoutKey, articleLayout),
    categories: z.record(layoutKey, articleLayout),
  })
  .superRefine(({ main, sidebar, pages }, ctx) => {
    for (const layout of [{ main, sidebar }, ...Object.values(pages || {})]) {
      const phoneVisible = (b: z.infer<typeof designBlock>) => !(b.phone?.hidden ?? b.hidden)
      if (
        !layout.main.some(phoneVisible) ||
        [...layout.main, ...layout.sidebar].some(
          (b) =>
            !phoneVisible(b) && (b.kind === 'feed' || (b.kind === 'section' && protectedSection(b.id))),
        )
      )
        ctx.addIssue({ code: 'custom', path: ['phone'], message: '手機版需保留主區與必要內容' })
    }
    for (const [page, layout] of Object.entries(pages || {})) {
      const need = new Set(Object.keys(designPages[page as DesignPage]))
      const seen = new Set<string>()
      for (const b of [...layout.main, ...layout.sidebar]) {
        if (
          seen.has(b.id) ||
          (b.kind === 'section'
            ? !need.delete(b.id) || (b.hidden && protectedSection(b.id))
            : b.kind !== 'text' && b.kind !== 'divider') ||
          (b.kind === 'text' && !b.title?.trim() && !b.text?.trim() && !b.href)
        )
          ctx.addIssue({
            code: 'custom',
            path: ['pages', page],
            message: '請檢查頁面區塊、文字內容與必要項目',
          })
        seen.add(b.id)
      }
      if (need.size || !layout.main.some((b) => !b.hidden))
        ctx.addIssue({
          code: 'custom',
          path: ['pages', page],
          message: '請至少保留一個可見主區塊與完整頁面圖層',
        })
    }
    const ids = new Set<string>()
    const remaining = new Set(['hero', 'feed', 'profile', 'shelf', 'board'])
    for (const [zone, items] of [
      ['main', main],
      ['sidebar', sidebar],
    ] as const) {
      for (const [i, b] of items.entries()) {
        const fail = (message: string) => ctx.addIssue({ code: 'custom', path: [zone, i], message })
        if (ids.has(b.id)) fail('區塊代號重複')
        ids.add(b.id)
        if (!['text', 'divider'].includes(b.kind) && !remaining.delete(b.kind))
          fail('區塊重複或位置不正確')
        if (zone === 'sidebar' && (b.kind === 'hero' || b.kind === 'feed'))
          fail('請將封面與文章清單留在主區')
        if (b.kind === 'feed' && b.hidden) fail('請保留文章清單')
        if (b.kind === 'text' && !b.title?.trim() && !b.text?.trim() && !b.href)
          fail('請加入標題、文字或連結')
      }
    }
    if (remaining.size)
      ctx.addIssue({ code: 'custom', path: ['main'], message: '缺少必要區塊，請用隱藏代替刪除' })
  })
export type Designer = z.infer<typeof designerSchema>
export type DesignBlock = z.infer<typeof designBlock>
export type ArticleLayout = z.infer<typeof articleLayout>
export const homeDefaults = {
  board: 'random', note: '', fragments: 'random', story: '', boardLink: true, links: [],
} as const
const heroURL = z.string().trim().min(1).max(1024).refine(value => {
  if (/[\s\\\u0000-\u001f]/.test(value)) return false
  if (/^\/(?!\/)|^#./.test(value)) return true
  try {
    const url = new URL(value)
    return /^https?:\/\//i.test(value) && !url.username && !url.password
  } catch {return false}
}, '請填站內路徑、頁內錨點或完整 HTTP(S) 網址')
const homeSettings = z.strictObject({
  board:z.enum(['latest','fixed','rotate','random','link']),
  note:text(64),
  fragments:z.enum(['latest','fixed','rotate','random','link']),
  story:text(240),
  storyRange:z.strictObject({start:z.number().int().min(1).max(100000),lines:z.number().int().min(1).max(24)}).optional(),
  boardLink:z.boolean(),
  links:z.array(z.strictObject({label:required(36),href:heroURL,newTab:z.boolean()})).max(12),
}).superRefine((v,ctx)=>{
  if (v.board==='fixed' && !v.note) ctx.addIssue({code:'custom',path:['note'],message:'請指定公開便利貼'})
  if (v.fragments==='fixed' && !v.story) ctx.addIssue({code:'custom',path:['story'],message:'請指定公開碎片'})
  if (new Set(v.links.map(x=>x.href)).size!==v.links.length) ctx.addIssue({code:'custom',path:['links'],message:'封面連結重複'})
})

const appearanceFields = z
  .strictObject({
    home: homeSettings.optional(),
    modules: modulesSchema.optional(),
    designer: designerSchema.optional(),
    identity: z
      .strictObject({
        author: required(48).optional(),
        penName: required(36).optional(),
        github: z
          .string()
          .max(39)
          .regex(/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/, '請填寫 GitHub 帳號，不含 @ 或網址')
          .optional(),
        useBrand: z.boolean().optional(),
        feedDescription: required(240).optional(),
      })
      .optional(),
    version: z.literal(1),
    art: z
      .strictObject({
        light: image.optional(),
        dark: image.optional(),
        logo: image.optional(),
        fit: z.enum(['default', 'cover', 'contain']).optional(),
        position: z.number().int().min(0).max(100).optional(),
        veil: z.number().int().min(0).max(90).optional(),
        radius: z.number().int().min(0).max(40).optional(),
        sidebarWidth: z.number().int().min(230).max(390).optional(),
      })
      .optional(),
    googleFonts: z.boolean().optional(),
    webFonts: z
      .array(
        z.strictObject({
          family: font.refine((v) => !!v.trim() && v === v.trim(), '請填寫網站字型名稱'),
          file: z.string().refine(webFontSource, '請指定網站字型或 HTTPS 字型直連'),
        }),
      )
      .max(32)
      .refine(
        (list) => new Set(list.map((item) => item.family.toLowerCase())).size === list.length,
        '字型名稱重複',
      )
      .optional(),
    fonts: z.partialRecord(enumeration(fontNames), typeRule),
    overrides: z
      .array(typeRule.extend({ by: z.enum(['page', 'category']), target }))
      .max(100)
      .refine(
        (rows) => new Set(rows.map((r) => r.by + ' ' + r.target)).size === rows.length,
        '有重複的字型規則',
      ),
    blocks: z.record(
      identifier,
      tint.extend({
        label: text(32).optional(),
        shape: z.enum(['original', 'line', 'tint', 'outline', 'plain']).optional(),
        fill: z.number().int().min(0).max(32).optional(),
      }),
    ),
    syntax: z.partialRecord(
      enumeration(syntaxNames),
      tint.extend({
        scale: z.number().int().min(70).max(220).optional(),
        bold: z.boolean().optional(),
        underline: z.boolean().optional(),
      }),
    ),
    features: z.partialRecord(enumeration(switchNames), z.boolean()),
    pages: z
      .array(pageRule)
      .refine(
        (rows) =>
          rows.length === pageIds.length &&
          new Set(rows.map((r) => r.id)).size === pageIds.length &&
          rows.some((r) => r.id === 'articles' && r.enabled),
        '頁面清單缺漏、重複或首頁已停用',
      ),
    images: z.strictObject({
      enabled: z.boolean(),
      quality: z.number().int().min(1).max(100),
      maxWidth: z.number().int().min(320).max(8192),
    }),
    shelf: z.strictObject({
      mode: z.enum(['auto', 'mixed', 'manual']),
      limit: z.number().int().min(1).max(40),
      label: text(36),
      cards: z
        .array(
          z
            .strictObject({
              source: text(240),
              title: text(80),
              signature: text(60),
              text: z.string().max(1200),
              start: z.number().int().min(1).max(100000),
              lines: z.number().int().min(1).max(24),
            })
            .refine((c) => !!(c.source.trim() || c.text.trim()), '請指定來源或輸入字卡內容'),
        )
        .max(60),
    }),
  })
  .superRefine((data, ctx) => {
    const valid = new Set(resolveModules(data).map((m) => m.id))
    for (const id of Object.keys(data.blocks))
      if (!valid.has(id))
        ctx.addIssue({ code: 'custom', path: ['blocks', id], message: '找不到對應的模組' })
  })
export const appearanceShape = appearanceFields.shape
export const appearanceSchema = appearanceFields
export type Appearance = z.infer<typeof appearanceSchema>
