import type { Appearance, DesignPage } from './appearance-schema'
export const groups = ['繁中', '日韓', '無襯線', '襯線', '等寬', '手寫', '展示'] as const
type Group = (typeof groups)[number]
type Spec = { family: string; group: Group; styles: string; keywords: string }
const picks = (group: Group, rows: [string, string?, string?][]): Spec[] =>
  rows.map(([family, keywords = '', styles = 'wght@400;700']) => ({ family, group, styles, keywords }))

export const catalog = [
  ...picks('繁中', [
    ['Noto Sans TC', '思源黑體 中文 黑體', 'wght@400;500;700'],
    ['Noto Serif TC', '思源宋體 明體 中文', 'wght@400;600;700'],
    ['Chocolate Classical Sans', '昭源黑體 中文', ''],
    ['Chiron Hei HK', '昭源黑體 香港 中文'],
    ['Chiron Sung HK', '昭源宋體 香港 中文'],
    ['Iansui', '芫荽 楷書 手寫 中文', ''],
    ['Huninn', '粉圓 圓體 中文', ''],
    ['LXGW WenKai Mono TC', '霞鶩文楷 等寬 中文', ''],
    ['Noto Sans HK', '香港 中文'],
  ]),
  ...picks('日韓', [
    ['Noto Sans JP', '日文 黑體'],
    ['Noto Serif JP', '日文 明體'],
    ['Zen Maru Gothic', '日文 圓體'],
    ['Shippori Mincho', '日文 宋體'],
    ['Klee One', '日文 手寫', 'wght@400;600'],
    ['Noto Sans KR', '韓文'],
    ['Noto Serif KR', '韓文'],
  ]),
  ...picks('無襯線', [
    ['Inter'],
    ['Roboto'],
    ['Open Sans'],
    ['Lato'],
    ['Montserrat'],
    ['Poppins'],
    ['Nunito'],
    ['Source Sans 3'],
    ['IBM Plex Sans'],
    ['DM Sans'],
    ['Work Sans'],
    ['Rubik'],
    ['Ubuntu'],
    ['Raleway'],
    ['Space Grotesk'],
  ]),
  ...picks('襯線', [
    ['Merriweather'],
    ['Lora'],
    ['Playfair Display'],
    ['Source Serif 4'],
    ['Crimson Pro'],
    ['EB Garamond'],
    ['Libre Baskerville'],
    ['Bitter'],
    ['Roboto Slab'],
  ]),
  ...picks('等寬', [
    ['JetBrains Mono', '程式碼', 'ital,wght@0,400;0,700;1,400'],
    ['Fira Code'],
    ['Source Code Pro'],
    ['IBM Plex Mono'],
    ['Roboto Mono'],
    ['Inconsolata'],
    ['Space Mono'],
    ['Ubuntu Mono'],
  ]),
  ...picks('手寫', [
    ['Caveat'],
    ['Dancing Script'],
    ['Pacifico', '', ''],
    ['Indie Flower', '', ''],
    ['Kalam'],
  ]),
  ...picks('展示', [
    ['Oswald'],
    ['Bebas Neue', '', ''],
    ['Anton', '', ''],
    ['Abril Fatface', '', ''],
    ['Cinzel'],
    ['Unbounded'],
  ]),
]
export const stockGoogle = ['JetBrains Mono', 'Noto Sans TC', 'Noto Serif TC']
export const findFont = (name?: string) => catalog.find((f) => f.family === name)
export function googleCSS(names: Iterable<string>) {
  const wanted = new Set(names)
  const params = catalog
    .filter((f) => wanted.has(f.family))
    .map((f) => 'family=' + f.family.replaceAll(' ', '+') + (f.styles ? ':' + f.styles : ''))
  return params.length ? 'https://fonts.googleapis.com/css2?' + params.join('&') + '&display=swap' : ''
}

export function specimenURL(name: string) {
  const f = findFont(name)
  return f ? 'https://fonts.google.com/specimen/' + f.family.replaceAll(' ', '+') : undefined
}
export const cardFamily = (css = '') => {
  let family = ''
  for (const line of css.split(';')) {
    const match = /^\s*font-family\s*:\s*([^,]+)/i.exec(line)
    if (match) family = match[1].trim().replace(/^["']|["']$/g, '')
  }
  return family
}

// Use only catalogue entries explicitly selected for this page. A previous
// system font with the same name must never start making external requests.
export function googleStyles(data: Appearance, path: string, rules: Appearance['overrides']) {
  if (data.googleFonts === false) return []
  const files = new Set(data.webFonts?.map((f) => f.family.toLowerCase()))
  const builtin = stockGoogle.filter((name) => !files.has(name.toLowerCase()))
  const extra = new Set<string>()
  const add = (name?: string) => {
    if (name && !builtin.includes(name) && !files.has(name.toLowerCase())) extra.add(name)
  }
  const page = path.replace(/^\/+|\/+$/g, '')
  const home = !page || /^page\/\d+$/.test(page)
  for (const [key, rule] of Object.entries(data.fonts)) {
    if (rule?.google && (key !== 'card' || home)) add(rule.family)
  }
  for (const r of rules) if (r.google) add(r.family)
  const key = (page === '404.html' ? 'missing' : page.split('/')[0]) as DesignPage
  const layout = home ? data.designer : data.designer?.pages?.[key]
  if (layout?.main && layout.sidebar)
    for (const block of [...layout.main, ...layout.sidebar]) {
      if (
        block.kind === 'text' &&
        !(block.hidden && (block.phone?.hidden ?? true)) &&
        block.googleFont === cardFamily(block.css)
      )
        add(block.googleFont)
    }
  return [googleCSS(builtin), googleCSS(extra)].filter(Boolean)
}
