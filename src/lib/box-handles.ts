import type { Box } from './box-layout'
import type { DesignBlock } from './appearance-schema'
export const adjustableHeight = (kind: DesignBlock['kind']) => kind === 'text' || kind === 'hero'
type Options = {
  kind?: DesignBlock['kind']
  id: string
  box: Box
  change: (box: Box) => void
  scale: number
  cancel?: () => void
}
const grips = {
  left: ['左邊界', 'ew-resize'],
  right: ['右邊界', 'ew-resize'],
  bottom: ['最小高度', 'ns-resize'],
  sw: ['左邊界與高度', 'nesw-resize'],
  corner: ['右邊界與高度', 'nwse-resize'],
  move: ['移動位置', 'move', 'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3'],
  gap: ['上方間距', 'ns-resize', 'M4 3h16M4 21h16M12 6v12m-3-9 3-3 3 3m-6 6 3 3 3-3'],
  padding: ['內距', 'ns-resize', 'M3 3h18v18H3zM8 8h8v8H8z'],
} as const
type Grip = keyof typeof grips
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)))
const css = `
[data-box-tool]{position:fixed;inset:0;overflow:hidden;z-index:2147483630;pointer-events:none;user-select:none;--edge:#935af7}
[data-box-tool] *{box-sizing:border-box}
[data-box-tool] .bh-guide{position:absolute;background:#e04f9b;box-shadow:0 0 0 .5px #ffffff80;display:none}
[data-box-tool] .bh-outline{position:absolute;outline:1.5px solid var(--edge);outline-offset:-1px;box-shadow:inset 0 0 0 2px #ffffff8a}
[data-box-tool] .bh-bar,[data-box-tool] .bh-tip{position:absolute;background:#292148;color:#f8f7ff;border:1px solid #c7aff8b8;border-radius:8px;box-shadow:0 3px 12px #180f3133;display:flex;align-items:center;gap:1px;padding:2px}
[data-box-tool] .bh-tip{display:none;font:600 12px/1.5 system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums;padding:3px 9px}
[data-box-tool] [data-box-handle]{all:unset;box-sizing:border-box;pointer-events:auto;touch-action:none;position:absolute;width:18px;height:18px;display:grid;place-items:center;transform:translate(-50%,-50%)}
[data-box-tool] .bh-outline [data-box-handle]::before{content:'';display:block;width:9px;height:9px;background:#faf9ff;border:1.5px solid var(--edge);border-radius:2px;box-shadow:0 0 2px #180f3166}
[data-box-tool] .bh-outline [data-box-handle]:is(:hover,[data-active])::before{background:var(--edge);border-color:white}
[data-box-tool] [data-box-handle=left]{left:5px;top:var(--grip-y,50%)}
[data-box-tool] [data-box-handle=right]{left:calc(100% - 5px);top:var(--grip-y,50%)}
[data-box-tool] .bh-outline :is([data-box-handle=left],[data-box-handle=right])::before{width:7px;height:15px;border-radius:5px}
[data-box-tool] [data-box-handle=bottom]{left:50%;top:100%;width:36px}
[data-box-tool] .bh-outline [data-box-handle=bottom]::before{width:22px;height:7px;border-radius:5px}
[data-box-tool] [data-box-handle=corner]{left:calc(100% - 5px);top:100%}
[data-box-tool] [data-box-handle=sw]{left:5px;top:100%}
[data-box-tool] .bh-bar [data-box-handle]{position:relative;transform:none;width:24px;height:22px;border-radius:5px}
[data-box-tool] .bh-bar [data-box-handle]:is(:hover,[data-active]){background:#6748bd}
[data-box-tool] .bh-bar svg{width:15px;height:15px;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;fill:none}
[data-box-tool] .bh-measure{position:absolute;display:none;background:#9f74ff26;border:1px dashed var(--edge)}
[data-box-tool] .bh-axis{position:absolute;inset-block:0;border-left:1px dashed #e667af;display:none}
`
/** Keep tools out of page layout and measure in actual pointer coordinates. */
export function attachHandles(host: Document | ShadowRoot, opts: Options): () => void {
  const target = Array.from(
    host.querySelectorAll<HTMLElement>('[data-design-block],[data-design-id]'),
  ).find((n) => (n.dataset.designBlock ?? n.dataset.designId) === opts.id)
  if (!target) return () => {}
  const block = target,
    doc = block.ownerDocument,
    win = doc.defaultView!
  // Older Astro preview clients pass only the block ID.
  const kind = opts.kind ?? (block.matches('.design-text')?'text':block.matches('.hero')?'hero':block.matches('.design-divider')?'divider':'section')
  const shadow = 'host' in host
  const pane = shadow ? host.querySelector<HTMLElement>('.viewport') : null
  const scale = opts.scale || 1
  const overlay = doc.createElement('div')
  overlay.setAttribute('data-box-tool', '')
  if (shadow) overlay.style.position = 'absolute'
  const style = doc.createElement('style')
  style.textContent = css
  overlay.append(style)
  const part = (name: string) => {
    const el = doc.createElement('div')
    el.className = 'bh-' + name
    overlay.append(el)
    return el
  }
  const guideLines = Array.from({ length: 6 }, () => part('guide'))
  const axis = part('axis'),
    measure = part('measure'),
    outline = part('outline'),
    bar = part('bar'),
    tip = part('tip')
  for (const [key, spec] of Object.entries(grips)) {
    if (!adjustableHeight(kind) && ['sw', 'corner', 'bottom'].includes(key)) continue
    if (kind === 'divider' && key === 'padding') continue
    const handle = doc.createElement('span')
    handle.dataset.boxHandle = key
    const edge=['left','right','corner','sw'].includes(key)
    handle.title=spec[0]+(edge?' · 置中時兩側同步，Shift 固定另一邊，雙擊恢復滿欄':' · 拖曳調整，Esc 取消')
    if(edge)handle.addEventListener('dblclick',e=>{
      e.preventDefault();e.stopPropagation()
      opts.change({...opts.box,width:100,x:0})
    })
    handle.style.cursor = spec[1]
    if (spec.length === 3) {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('d', spec[2])
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.append(path)
      bar.append(handle)
      handle.append(svg)
    } else outline.append(handle)
  }
  // A two-column row has one shared boundary. Pulling it resizes both tracks;
  // side grips continue to resize an individual object inside its track.
  const divider = part('divider')
  divider.dataset.boxHandle = 'divider'
  divider.title = '拖曳分欄線 · Esc 取消'
  divider.style.cssText =
    'pointer-events:auto;position:absolute;display:none;z-index:4;cursor:col-resize;width:12px;height:32px;border-radius:6px;box-shadow:0 0 0 1px #ffffffae,0 1px 4px #24104a60;background:linear-gradient(to right,#6342ac 33%,#ede8ff 33% 43%,#6342ac 43% 57%,#ede8ff 57% 67%,#6342ac 67%);'
  type Pair = { next: HTMLElement; step: number; edge: number; span: number }
  let pair: Pair | undefined
  let pull:
    { pair: Pair; id: number; from: number; span: number; styles: (string | null)[] } | undefined
  function findPair(): Pair | undefined {
    if (!opts.box.row || !block.parentElement) return
    const a = win.getComputedStyle(block)
    if (a.gridColumnStart !== '1' || Number(a.gridColumnEnd) >= 13) return
    const next = Array.from(block.parentElement.children).find((el) => {
      if (!(el instanceof HTMLElement) || el === block || !el.clientWidth) return false
      const b = win.getComputedStyle(el)
      return (
        b.gridRowStart === a.gridRowStart &&
        b.gridColumnStart === a.gridColumnEnd &&
        b.gridColumnEnd === '13'
      )
    }) as HTMLElement | undefined
    if (!next) return
    const parent = block.parentElement
    const style = win.getComputedStyle(parent)
    const inset = parseFloat(style.paddingLeft),
      usable = parent.clientWidth - inset - parseFloat(style.paddingRight)
    const gutter = Math.min(16, usable * 0.02)
    const step = ((usable + gutter) * scale) / 12,
      span = Number(a.gridColumnEnd) - 1
    return {
      next,
      step,
      span,
      edge: parent.getBoundingClientRect().left + (parent.clientLeft + inset - gutter / 2) * scale,
    }
  }
  function endPull(commit: boolean) {
    if (!pull) return
    const { id, pair, styles, span } = pull
    pull = undefined
    divider.removeAttribute('data-active')
    if (divider.hasPointerCapture(id)) divider.releasePointerCapture(id)
    ;[block, pair.next].forEach((el, i) => {
      const s = styles[i]
      if (s === null) el.removeAttribute('style')
      else el.setAttribute('style', s)
    })
    tip.style.display = 'none'
    if (commit && span !== pair.span) opts.change({ ...opts.box, span })
    schedule()
  }
  divider.onpointerdown = (e) => {
    if (e.button !== 0 || !pair) return
    e.preventDefault()
    e.stopPropagation()
    win.focus()
    pull = {
      pair,
      id: e.pointerId,
      from: e.clientX,
      span: pair.span,
      styles: [block, pair.next].map((n) => n.getAttribute('style')),
    }
    divider.toggleAttribute('data-active', true)
    divider.setPointerCapture(e.pointerId)
  }
  divider.onpointermove = (e) => {
    if (!pull) return
    const { pair, from } = pull
    const span = clamp(pair.span + (e.clientX - from) / pair.step, 2, 10)
    pull.span = span
    block.style.setProperty('grid-column', '1 / ' + (1 + span), 'important')
    pair.next.style.setProperty('grid-column', span + 1 + ' / 13', 'important')
    schedule()
  }
  divider.onpointerup = () => endPull(true)
  divider.onlostpointercapture = divider.onpointercancel = () => endPull(false)
  const dest = shadow ? host : host.body
  dest.append(overlay)
  const scrolled = () => (pane ? pane.scrollTop : win.scrollY)
  type Drag = {
    id: number
    handle: HTMLElement
    key: Grip
    left: number
    top: number
    width: number
    x: number
    height: number
    lane: number
    box?: Box
    pointerX: number
    pointerY: number
    origin: number
    original: string | null
    padding: number
  }
  function neighbors() {
    return Array.from(block.parentElement?.children ?? []).filter(
      (el): el is HTMLElement =>
        el !== block &&
        el instanceof HTMLElement &&
        el.matches('[data-design-id],[data-design-block]') &&
        !!el.offsetWidth,
    )
  }
  const stops = (r: DOMRect, h: boolean) =>
    h ? [r.left, r.left + r.width / 2, r.right] : [r.top, r.top + r.height / 2, r.bottom]
  let siblingX: number[] = []
  let bypass = false
  function paintGuides(rect: DOMRect, view: DOMRect) {
    for (const line of guideLines) line.style.display = 'none'
    if (!drag?.box || bypass || drag.key === 'padding') return
    const others = neighbors()
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.bottom > view.top && r.top < view.bottom)
    let i = 0
    for (const h of [true, false]) {
      for (const value of stops(rect, h)) {
        const match = others.filter((r) =>
          stops(r, h).some(
            (x) => Math.abs(x - value) < (h ? Math.max(1, drag!.lane * 0.005 + 0.5) : 1),
          ),
        )
        if (!match.length) continue
        const all = [rect, ...match]
        const start = Math.min(...all.map((r) => (h ? r.top : r.left))) - 6
        const end = Math.max(...all.map((r) => (h ? r.bottom : r.right))) + 6
        Object.assign(guideLines[i++].style, {
          display: 'block',
          left: Math.round((h ? value : start) - view.left) + 'px',
          top: Math.round((h ? start : value) - view.top) + 'px',
          width: (h ? 1 : end - start) + 'px',
          height: (h ? end - start : 1) + 'px',
        })
      }
    }
  }
  let drag: Drag | undefined
  let frame = 0

  function paint() {
    frame = 0
    const rect = block.getBoundingClientRect(),
      view = overlay.getBoundingClientRect()
    const x = rect.left - view.left,
      y = rect.top - view.top,
      w = rect.width,
      h = rect.height
    const visible = w > 0 && h > 0 && y + h > 0 && y < view.height && x + w > 0 && x < view.width
    overlay.style.visibility = visible || drag ? 'visible' : 'hidden'
    if (!visible && !drag) return
    Object.assign(outline.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
    // Keep horizontal handles accessible on long feeds, and clear short card titles.
    const midHeight = (Math.max(0, y) + Math.min(y + h, view.height)) / 2
    outline.style.setProperty('--grip-y', midHeight - y + 'px')
    const fitsAbove = y >= bar.offsetHeight + 9
    const fitsBelow = y + h + bar.offsetHeight + 10 <= view.height
    const barX = fitsAbove || fitsBelow ? x + w / 2 - bar.offsetWidth / 2 : x + w - bar.offsetWidth - 12
    const barY = fitsAbove ? y - bar.offsetHeight - 7 : fitsBelow ? y + h + 8 : y + 4
    bar.style.left = clamp(barX, 2, view.width - bar.offsetWidth - 2) + 'px'
    bar.style.top = clamp(barY, 2, view.height - bar.offsetHeight - 2) + 'px'
    bar.style.opacity = drag?.box ? '0' : '1'
    pair = pull?.pair ?? findPair()
    divider.style.display = pair ? 'block' : 'none'
    if (pair) {
      const pos = pair.edge + pair.step * (pull?.span ?? pair.span) - view.left
      const mid = Math.max(20, Math.min(view.height - 20, y + h / 2))
      divider.style.left = pos + 'px'
      divider.style.top = mid + 'px'
      if (pull) {
        tip.style.display = 'block'
        tip.textContent = pull.span + ' : ' + (12 - pull.span)
        tip.style.left = pos + 14 + 'px'
        tip.style.top = mid - 13 + 'px'
      }
    }
    paintGuides(rect, view)
    if (!drag?.box) return
    const { box, key, lane } = drag
    const gap = key === 'gap' || key === 'move'
    measure.style.display = gap || key === 'padding' ? 'block' : 'none'
    if (gap) {
      const distance = (box.gap ?? 0) * scale
      Object.assign(measure.style, {
        left: x + 'px',
        top: y - distance + 'px',
        width: w + 'px',
        height: distance + 'px',
      })
    } else if (key === 'padding') {
      const inset = (box.padding ?? 0) * scale
      Object.assign(measure.style, {
        left: x + inset + 'px',
        top: y + inset + 'px',
        width: Math.max(0, w - 2 * inset) + 'px',
        height: Math.max(0, h - 2 * inset) + 'px',
      })
    }
    const middle = drag.origin + lane / 2 - view.left
    axis.style.display =
      !bypass &&
      Math.abs(x + w / 2 - middle) <= Math.max(2, lane * 0.005 + 0.5) &&
      key !== 'padding' &&
      key !== 'gap'
        ? 'block'
        : 'none'
    axis.style.left = middle + 'px'
    tip.textContent =
      key === 'gap'
        ? '上方 ' + box.gap + ' px'
        : key === 'padding'
          ? '內距 ' + box.padding + ' px'
          : key === 'move'
            ? '左 ' + box.x + '%  ·  上 ' + box.gap + ' px'
            : Math.round(w / scale) +
              ' × ' +
              Math.round(h / scale) +
              ' px  ·  ' +
              (box.width ?? drag.width) +
              '%'
    if (
      (key === 'bottom' || key === 'corner' || key === 'sw') &&
      box.height != null &&
      h / scale > box.height + 1
    )
      tip.textContent += ' · 已達內容高度'
    tip.style.display = 'block'
    tip.style.left = clamp(drag.pointerX - view.left + 16, 4, view.width - tip.offsetWidth - 4) + 'px'
    tip.style.top = clamp(drag.pointerY - view.top + 16, 4, view.height - tip.offsetHeight - 4) + 'px'
  }
  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(paint)
  }
  const force = (key: string, value: string) => block.style.setProperty(key, value, 'important')
  function down(e: PointerEvent) {
    const handle = (e.target as Element).closest<HTMLElement>('[data-box-handle]')
    if (!handle || drag || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    e.stopImmediatePropagation()
    win.focus()
    handle.setPointerCapture(e.pointerId)
    const rect = block.getBoundingClientRect()
    const padding = opts.box.padding ?? parseFloat(win.getComputedStyle(block).paddingTop)
    const original = block.getAttribute('style')
    // Ask the layout engine for this element's actual grid area. This works
    // for nested lanes, fractional columns and negative hero margins alike.
    force('transition', 'none')
    force('box-sizing', 'border-box')
    force('margin-left', '0')
    force('margin-right', 'auto')
    force('min-width', '0')
    force('width', '100%')
    force('max-width', '100%')
    const { width: lane, left: origin } = block.getBoundingClientRect()
    if (original == null) block.removeAttribute('style')
    else block.setAttribute('style', original)
    if (!lane) return
    const width = clamp((rect.width / lane) * 100, 25, 100)
    drag = {
      id: e.pointerId,
      handle,
      key: handle.dataset.boxHandle as Grip,
      left: e.clientX,
      top: e.clientY + scrolled(),
      pointerX: e.clientX,
      pointerY: e.clientY,
      width,
      x: clamp(((rect.left - origin) / lane) * 100, 0, 100 - width),
      height: rect.height / scale,
      lane,
      origin,
      original,
      padding,
    }
    siblingX = neighbors()
      .flatMap((el) => stops(el.getBoundingClientRect(), true))
      .map((px) => (100 * (px - origin)) / lane)
    handle.toggleAttribute('data-active', true)
  }
  function update(px: number, py: number, alt: boolean, single:boolean) {
    if (!drag) return
    const { key, left, top, width, x, height, lane, padding } = drag
    const dx = ((px - left) / lane) * 100,
      dy = (py + scrolled() - top) / scale
    if (!drag.box && Math.hypot(px - left, dy * scale) < 2) return
    drag.pointerX = px
    drag.pointerY = py
    const next: Box = { ...opts.box }
    bypass = alt
    const snap = (value: number, ticks: number[]) => {
      if (alt) return value
      let result = value,
        distance = 5 * scale
      for (const t of ticks) {
        const delta = (Math.abs(t - value) * lane) / 100
        if (delta < distance) {
          distance = delta
          result = t
        }
      }
      return result
    }
    const widths = [25, 33, 50, 67, 75, 100]
    const fromLeft=key==='left'||key==='sw'
    if(!single&&Math.abs(x*2+width-100)<=1&&(fromLeft||key==='right'||key==='corner')){
      const ideal=width+dx*(fromLeft?-2:2)
      next.width=clamp(snap(ideal,[...widths,68,84,94,...siblingX.map(t=>Math.abs(2*t-100))]),25,100)
      next.x=Math.round((100-next.width)/2)
    }else if (fromLeft) {
      next.width = clamp(
        snap(width - dx, [...widths, ...siblingX.map((t) => x + width - t)]),
        25,
        x + width,
      )
      next.x = x + width - next.width
    } else if (key === 'right' || key === 'corner') {
      next.width = clamp(snap(width + dx, [...widths, ...siblingX.map((t) => t - x)]), 25, 100 - x)
      next.x = x
    } else if (key === 'move') {
      // Horizontal travel needs free space in the containing track.
      next.width = width
      next.x = clamp(
        snap(x + dx, [
          0,
          (100 - width) / 2,
          100 - width,
          ...siblingX.flatMap((t) => [t, t - width / 2, t - width]),
        ]),
        0,
        100 - width,
      )
    }
    if (key === 'bottom' || key === 'corner' || key === 'sw') next.height = clamp(height + dy, 0, 2000)
    if (key === 'move' || key === 'gap') next.gap = clamp((opts.box.gap ?? 0) + dy, 0, 320)
    if (key === 'padding') next.padding = clamp(padding + dy, 0, 120)
    drag.box = next
    force('transition', 'none')
    force('box-sizing', 'border-box')
    force('min-width', '0')
    force('overflow-wrap', 'anywhere')
    if (next.width != null) {
      force('width', next.width + '%')
      force('max-width', '100%')
      force('margin-left', (next.x ?? 0) + '%')
      force('margin-right', 'auto')
    }
    if (next.height != null) force('min-height', next.height + 'px')
    if (next.gap != null) force('margin-top', next.gap + 'px')
    if (next.padding != null) force('padding', next.padding + 'px')
    schedule()
  }
  function move(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    e.preventDefault()
    e.stopImmediatePropagation()
    update(e.clientX, e.clientY, e.altKey, e.shiftKey)
  }
  function finish(commit: boolean, notify = true) {
    if (!drag) return
    const { original, handle, id, box, key: dragKey } = drag
    const atContentFloor =
      box?.height != null && block.getBoundingClientRect().height / scale > box.height + 1
    drag = undefined
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id)
    handle.removeAttribute('data-active')
    tip.style.display = measure.style.display = axis.style.display = 'none'
    if (original == null) block.removeAttribute('style')
    else block.setAttribute('style', original)
    schedule()
    if (commit && box) {
      if (
        box.height != null &&
        (dragKey === 'bottom' || dragKey === 'corner' || dragKey === 'sw') &&
        atContentFloor
      )
        delete box.height
      opts.change(box)
    } else if (notify) opts.cancel?.()
  }
  function up(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    move(e)
    finish(true)
  }
  const cancel = () => {
    endPull(false)
    finish(false)
  }
  function key(e: KeyboardEvent) {
    if (!drag && !pull) return
    e.stopImmediatePropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    }
  }
  function wheel(e: WheelEvent) {
    if (!drag) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? overlay.clientHeight : 1)
    if (pane) pane.scrollTop += delta
    else win.scrollBy({ top: delta, behavior: 'instant' })
    update(drag.pointerX, drag.pointerY, e.altKey,e.shiftKey)
  }
  const controller = new AbortController()
  const signal = controller.signal
  overlay.addEventListener('pointerdown', down, { signal })
  overlay.addEventListener('pointermove', move, { signal })
  overlay.addEventListener('pointerup', up, { signal })
  overlay.addEventListener('lostpointercapture', cancel, { signal })
  overlay.addEventListener('pointercancel', cancel, { signal })
  win.addEventListener('wheel', wheel, { signal, capture: true, passive: false })
  win.addEventListener('keydown', key, { signal, capture: true })
  win.addEventListener('blur', cancel, { signal })
  win.addEventListener('scroll', schedule, { signal, capture: true })
  pane?.addEventListener('scroll', schedule, { signal })
  const observer = new ResizeObserver(schedule)
  observer.observe(block)
  observer.observe(overlay)
  if (block.parentElement) observer.observe(block.parentElement)
  paint()
  return () => {
    controller.abort()
    observer.disconnect()
    endPull(false)
    finish(false, false)
    win.cancelAnimationFrame(frame)
    overlay.remove()
  }
}
