import type { DesignBlock, Designer } from './appearance-schema'
export type Box = NonNullable<DesignBlock['box']>
type Layout = Pick<Designer, 'main' | 'sidebar' | 'phoneSide'>
// A narrow viewport starts with stacked rows. Text and actions still share the original block.
export function boxFor(b: DesignBlock, mobile: boolean): Box {
  return (mobile ? b.phone : b.box) ?? {}
}
export function orderFor(items: DesignBlock[], mobile: boolean) {
  if (!mobile) return items
  return items
    .map((b, i) => ({ b, i: b.phone?.order ?? i + 32 }))
    .sort((a, b) => a.i - b.i)
    .map((a) => a.b)
}
export const isHidden = (b: DesignBlock, mobile: boolean) =>
  mobile ? (b.phone?.hidden ?? b.hidden) : b.hidden
export function layoutPlan(items: DesignBlock[], mobile: boolean) {
  const plan: Record<string, Record<string, string>> = Object.create(null)
  const active = items.some(
    (b) => !!boxFor(b, mobile).row || !!boxFor(b, mobile).alignY || (mobile && b.phone?.order != null),
  )
  const blocks = orderFor(items, mobile).filter((b) => !isHidden(b, mobile))
  let row = 0
  for (let i = 0; i < blocks.length;) {
    const first = boxFor(blocks[i], mobile)
    let end = i + 1
    while (
      first.row &&
      end < blocks.length &&
      end < i + 4 &&
      boxFor(blocks[end], mobile).row === first.row
    )
      end++
    let col = 1
    row++
    for (; i < end; i++) {
      const b = blocks[i],
        box = boxFor(b, mobile)
      const css: Record<string, string> = {}
      if (active) {
        const n = end - i
        const span =
          n === 1
            ? 13 - col
            : Math.max(1, Math.min(13 - col - (n - 1), box.span ?? Math.floor((13 - col) / n)))
        css['grid-column'] = col + ' / ' + (col + span)
        css['grid-row'] = String(row)
        col += span
      }
      if (box.width != null || box.x != null) {
        css.width = (box.width ?? 100 - (box.x ?? 0)) + '%'
        css['margin-left'] = (box.x ?? 0) + '%'
        css['margin-right'] = 'auto'
        css['max-width'] = '100%'
      }
      if (box.alignY) {
        css['align-self'] = box.alignY
        css['margin-bottom'] = '0'
      }
      if (box.height != null) css['min-height'] = box.height + 'px'
      if (box.gap != null) css['margin-top'] = box.gap + 'px'
      if (box.padding != null) css.padding = box.padding + 'px'
      if (Object.keys(css).length)
        plan[b.id] = {
          'min-width': '0',
          'box-sizing': 'border-box',
          'overflow-wrap': 'anywhere',
          ...css,
        }
    }
  }
  for (const b of items) if (isHidden(b, mobile)) plan[b.id] = { display: 'none' }
  return plan
}
const rule = (sel: string, props: Record<string, string>) =>
  sel +
  '{' +
  Object.entries(props)
    .map(([key, val]) => key + ':' + val + '!important')
    .join(';') +
  '}'
export function layoutCSS(layout: Layout, mobile: boolean, home: boolean, canvas = false) {
  let css = ''
  for (const lane of ['main', 'sidebar'] as const) {
    const items = layout[lane]
    const parent = canvas
      ? lane === 'sidebar'
        ? 'aside'
        : home
          ? 'main'
          : '.lane'
      : home
        ? lane === 'main'
          ? '.home-main'
          : '.home-sidebar'
        : '.design-page > [data-lane=' + lane + ']'
    const plan = layoutPlan(items, mobile)
    if (Object.values(plan).some((v) => v['grid-column']))
      css += rule(parent, {
        display: 'grid',
        'grid-template-columns': 'repeat(12,minmax(0,1fr))',
        'column-gap': 'min(16px,2%)',
        'row-gap': 'var(--design-gap, var(--gap, 24px))',
        'align-items': 'start',
      })
    for (const [id, props] of Object.entries(plan)) {
      if (!/^[a-z][a-z0-9_-]{0,31}$/.test(id)) continue
      css += rule(
        parent +
          ' > [' +
          (canvas && !(home && items.find((b) => b.id === id)?.kind === 'feed')
            ? 'data-design-id'
            : 'data-design-block') +
          '="' +
          id +
          '"]',
        props,
      )
    }
  }
  if (canvas) return css
  const hasRail = layout.sidebar.some((b) => !isHidden(b, mobile))
  const wrap = home ? '.home-main .home-content' : '.design-page'
  const rail = home ? '.home-sidebar' : '[data-lane=sidebar]'
  const body = home ? '.article-library' : '[data-lane=main]'
  if ((!hasRail && layout.sidebar.length > 0) || (mobile && layout.phoneSide)) {
    css += rule('html:root body ' + wrap, { 'grid-template-columns': 'minmax(0,1fr)' })
    const above = hasRail && layout.phoneSide === 'top'
    css += rule('html:root body ' + wrap + ' > ' + body, {
      'grid-column': '1',
      'grid-row': above ? '2' : '1',
    })
    css += rule(
      'html:root body ' + wrap + ' > ' + rail,
      hasRail ? { 'grid-column': '1', 'grid-row': above ? '1' : '2' } : { display: 'none' },
    )
  }
  return css ? '@media (width ' + (mobile ? '<=' : '>') + ' 760px){' + css + '}' : ''
}
