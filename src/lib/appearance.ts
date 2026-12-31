import { titleFor, site, locale } from './site';
import { googleStyles } from './font-catalog'
import raw from './appearance.json'
import { appearanceSchema, featureDefault, pageNames, type Appearance } from './appearance-schema'
export const design = appearanceSchema.parse(raw)
export const feature = (key: keyof Appearance['features']) => design.features[key] ?? featureDefault(key)
export const navigation = design.pages
  .filter((p) => p.enabled && p.nav)
  .map((p) => [
    p.id === 'articles' ? '/#articles' : '/' + p.id + '/',
    p.label?.trim() || site.titles[p.id] || (locale === 'zh-TW' ? pageNames[p.id] : titleFor(p.id)),
  ])

const targets = {
  body: 'body',
  heading: ':is(h1,h2,h3,h4,h5,h6)',
  article: '.reading-main:not(.fragment-page) #article-content',
  literary:
    ':is(.fragment-paper,.fragment-page .prose,.fragment-note,.novel-paper,.chapter-copy,.novel-paper .prose,.slip p)',
  code: ':is(pre,code,.code-block code)',
  card: '.home-note .slip p',
}
const syntax = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  link: 'a',
  strong: 'strong',
  em: 'em',
  del: 's,del',
  mark: 'mark',
  quote: 'blockquote',
  inline: ':not(pre)>code',
  code: 'pre>code',
  formula: '.katex',
  table: 'table',
  lists: 'li',
  task: 'input[type=checkbox]',
  keyword: '.token.keyword',
  string: '.token.string',
  number: '.token.number',
  comment: '.token.comment',
  function: '.token.function',
  operator: '.token.operator',
}
const entries = <T extends object>(o: T) =>
  Object.entries(o) as [keyof T & string, NonNullable<T[keyof T]>][]
const both = ['light', 'dark'] as const
const clean = (s: string) =>
  s
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .normalize('NFC')
const font = (name: string) =>
  /^(serif|sans-serif|monospace|system-ui|cursive)$/.test(name) ? name : '"' + name + '"'

// Only fixed selectors, checked font names, enums, hex colours and numeric
// values reach the inline stylesheet. User labels stay in escaped markup.
export function pageTheme(path: string, categories: string[]) {
  const css: string[] = []
  const rule = (selector: string, values: string) => {
    if (values) css.push(selector + '{' + values + '}')
  }
  for(const {family,file} of design.webFonts ?? []) {
    const src = /^https:/i.test(file) ? file : '/fonts/' + file
    const format = src.split('?')[0].split('.').pop()!.toLowerCase()
    css.push('@font-face{font-family:"'+family+'";src:url("'+src+'") format("'+format+'");font-display:swap;}')
  }
  const art = design.art
  if (art) {
    for (const mode of both) {
      const image = art[mode]
      if (image) rule('html[data-theme=' + mode + ']', '--landscape:url("' + image + '");')
    }
    rule(
      'html:root .hero-art',
      (art.fit && art.fit !== 'default' ? 'background-size:' + art.fit + ';' : '') +
        (art.position != null ? 'background-position:' + art.position + '% center;' : '') +
        (art.veil != null ? 'opacity:' + (1 - art.veil / 100) + ';' : ''),
    )
    if (art.radius != null)
      rule(
        'html:root :is(.side-deck,.home-profile,.entry,.code-block,.work-card,.fragment-note,.math-block)',
        'border-radius:' + art.radius + 'px;',
      )
    if (art.sidebarWidth) {
      const rail = 'minmax(185px,' + art.sidebarWidth + 'px)'
      css.push(
        '@media(min-width:1050px){.home-content[data-sidebar=left]{grid-template-columns:' +
          rail +
          ' minmax(0,1fr)}.home-content[data-sidebar=right]{grid-template-columns:minmax(0,1fr) ' +
          rail +
          '}}',
      )
    }
  }
  function typography(
    selector: string,
    item: NonNullable<Appearance['fonts']['body']>,
    variable?: string,
  ) {
    const family = item.family?.trim()
    if (family && variable)
      rule(
        'html:root body',
        variable +
          ':' +
          font(family) +
          ',' +
          (variable === '--mono' ? 'monospace' : variable === '--serif' ? 'serif' : 'sans-serif') +
          ';',
      )
    const face = family
      ? 'font-family:' +
        font(family) +
        ',' +
        (variable === '--mono' ? 'monospace' : 'var(--font)') +
        '!important;'
      : ''
    rule('html:root ' + selector, face + (item.size ? 'font-size:' + item.size + 'px!important;' : ''))
    if (item.mobile)
      css.push(
        '@media(max-width:760px){html:root ' +
          selector +
          '{font-size:' +
          item.mobile +
          'px!important}}',
      )
  }
  for (const role of ['body', 'heading', 'article', 'literary', 'code', 'card'] as const) {
    const item = design.fonts[role]
    if (item)
      typography(
        targets[role],
        item,
        role === 'body'
          ? '--font'
          : role === 'heading'
            ? '--serif'
            : role === 'code'
              ? '--mono'
              : undefined,
      )
  }
  const names = categories.map((_, i) =>
    categories
      .slice(0, i + 1)
      .join('/')
      .normalize('NFC'),
  )
  const pages = clean(decodeURI(path))
  const rules = design.overrides.filter((r) =>
    r.by === 'category' ? names.includes(clean(r.target)) : pages === clean(r.target),
  )
  rules.sort(
    (a, b) =>
      (a.by === 'page' ? Infinity : names.indexOf(clean(a.target))) -
      (b.by === 'page' ? Infinity : names.indexOf(clean(b.target))),
  )
  for (const r of rules)
    typography(
      'body :is(#main,.studio-page),html:root body :is(#main,.studio-page) :is(#article-content,.prose,.novel-paper,.chapter-copy,.fragment-paper,.fragment-note,.entry,.entry h3,.slip p)',
      r,
    )
  for (const [kind, b] of entries(design.blocks)) {
    for (const mode of both) {
      const c = b[mode]
      const sel = 'html[data-theme=' + mode + '] .math-block[data-module="' + kind + '"]'
      if (c) {
        rule(
          sel,
          '--lb:' + c + ';--bar:' + c + ';border-color:color-mix(in srgb,' + c + ' 48%,var(--line));',
        )
        rule(sel + ' > :is(summary,.math-label)', 'color:' + c + ';')
      }
      const ink = c || 'var(--lb,var(--accent))'
      if (b.shape && b.shape !== 'original') {
        const edge =
          b.shape === 'line'
            ? 'border-left:3px solid ' + ink + ';border-radius:0;'
            : b.shape === 'outline'
              ? 'border:1px solid ' + ink + ';'
              : ''
        rule(sel, 'border:0;background:none;' + edge)
      }
      if (b.fill != null || b.shape === 'tint' || (c && (!b.shape || b.shape === 'original')))
        rule(sel, 'background:color-mix(in srgb,' + ink + ' ' + (b.fill ?? 9) + '%,transparent);')
    }
  }
  for (const [key, s] of entries(design.syntax)) {
    for (const m of both) {
      const sel =
        'html[data-theme=' + m + '] :is(.prose,.novel-paper,#article-content) :is(' + syntax[key] + ')'
      const property = key === 'task' ? 'accent-color' : key === 'mark' ? 'background-color' : 'color'
      rule(
        sel,
        (s[m] ? property + ':' + s[m] + '!important;' : '') +
          (s.scale ? 'font-size:' + s.scale + '%!important;' : '') +
          (s.bold ? 'font-weight:700!important;' : '') +
          (s.underline ? 'text-decoration:underline!important;' : ''),
      )
    }
  }
  if (design.designer) {
    const t = design.designer.tokens
    for (const mode of both) {
      const colors=mode==='light'?t.daylight:t.night
      const css=Object.entries({...colors,accent:t[mode]}).map(([key,value])=>'--'+key+':'+value+';').join('')
      rule('html:root[data-theme=' + mode + '] body', css)
      rule('html:root[data-theme=' + mode + '] .article-world-page', css)
    }
    rule(
      'html:root body',
      '--design-gap:' + t.gap + 'px;--design-radius:' + t.radius + 'px;--read-leading:' + t.leading + ';',
    )
  }
  return { css:css.join('\n'), styles:googleStyles(design,path,rules) }
}
