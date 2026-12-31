// Keep the marquee in viewport pixels. The preview may use CSS zoom or be a
// scaled child frame, so offsetTop/offsetWidth are not pointer coordinates.
export function attachMarquee(
  host: Document | ShadowRoot,
  onSelect: (ids: string[], additive: boolean, shiftClick?: boolean) => void,
): () => void {
  const shadow = 'host' in host
  const doc = shadow ? host.ownerDocument : host
  const win = doc.defaultView!
  const viewport = shadow ? host.querySelector<HTMLElement>('.viewport') : doc.documentElement
  if (!viewport) return () => {}
  const pane = viewport
  const selector = shadow ? '[data-design-id]' : '[data-design-block]'
  const rail = shadow ? '.columns > aside' : '.home-sidebar,[data-lane=sidebar]'
  const key = (el?: HTMLElement) => el?.dataset.designId ?? el?.dataset.designBlock
  const yScroll = () => (shadow ? pane.scrollTop : win.scrollY)
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  const overlay = doc.createElement('div')
  overlay.dataset.boxTool = 'marquee'
  overlay.style.cssText =
    'pointer-events:none;overflow:hidden;inset:0;z-index:2147483640;display:none;position:' +
    (shadow ? 'absolute' : 'fixed')
  const rect = doc.createElement('div')
  rect.dataset.marquee = ''
  rect.style.cssText =
    'box-sizing:border-box;position:absolute;border:1px solid #9364ff;box-shadow:0 0 0 1px #fff6;background:#986aff26;border-radius:3px'
  const count = doc.createElement('span')
  count.style.cssText =
    'position:absolute;font:600 12px/1.6 system-ui,sans-serif;padding:1px 7px;background:#55399c;color:white;border-radius:6px;box-shadow:0 2px 6px #170b4133'
  const style = doc.createElement('style')
  style.textContent =
    '[data-marquee-hit]{outline:2px solid #a076ff!important;outline-offset:-2px!important}'
  overlay.append(style, rect, count)
  ;(shadow ? host : doc.body).append(overlay)
  type Press = {
    id: number
    x: number
    y: number
    endX: number
    endY: number
    side: boolean
    additive: boolean
    anchor?: string
    drawing: boolean
  }
  let press: Press | undefined
  let suppressClick = false
  const highlighted = new Set<HTMLElement>()
  function paint() {
    if (!press?.drawing) return []
    const { x, y, endX, endY, side } = press
    const top = Math.min(y - yScroll(), endY),
      bottom = Math.max(y - yScroll(), endY)
    const left = Math.min(x, endX),
      right = Math.max(x, endX)
    overlay.style.display = 'block'
    const view = overlay.getBoundingClientRect()
    Object.assign(rect.style, {
      left: left - view.left + 'px',
      top: top - view.top + 'px',
      width: Math.max(1, right - left) + 'px',
      height: Math.max(1, bottom - top) + 'px',
    })
    const ids: string[] = []
    for (const block of host.querySelectorAll<HTMLElement>(selector)) {
      if (!!block.closest(rail) !== side) continue
      const r = block.getBoundingClientRect()
      const id = key(block)
      if (
        id &&
        r.width > 0 &&
        r.height > 0 &&
        r.left < right &&
        r.right > left &&
        r.top < bottom &&
        r.bottom > top
      ) {
        ids.push(id)
        if (!highlighted.has(block)) {
          block.setAttribute('data-marquee-hit', '')
          highlighted.add(block)
        }
      } else if (highlighted.delete(block)) block.removeAttribute('data-marquee-hit')
    }
    count.textContent = ids.length + ' 個區塊'
    count.style.left = Math.max(0, Math.min(view.width - 80, endX - view.left + 12)) + 'px'
    count.style.top = Math.max(0, Math.min(view.height - 26, endY - view.top + 12)) + 'px'
    return ids
  }
  function cancel() {
    const active = press
    if (!active) return
    press = undefined
    if (pane.hasPointerCapture(active.id)) pane.releasePointerCapture(active.id)
    for (const n of highlighted) n.removeAttribute('data-marquee-hit')
    highlighted.clear()
    overlay.style.display = 'none'
    suppressClick = true
  }
  function down(e: PointerEvent) {
    suppressClick = false
    if (press || !e.isPrimary || e.button !== 0) return
    const path = e.composedPath()
    if (
      !path.includes(pane) ||
      path.some((n) => n instanceof HTMLElement && n.hasAttribute('data-box-tool'))
    )
      return
    const el = path[0]
    if (!(el instanceof Element)) return
    const side = !!el.closest(rail)
    const block = el.closest<HTMLElement>(selector)
    // The home feed encloses the sidebar in the live site. Its gutters
    // belong to the sidebar rather than the outer article feed.
    const anchor = block && !!block.closest(rail) === side ? key(block) : undefined
    if (anchor && !e.shiftKey) return
    if (!anchor && el.closest('input,textarea,button,a,select,nav,footer,[contenteditable=true]'))
      return
    const bounds = pane.getBoundingClientRect()
    if (e.clientX >= (shadow ? bounds.left : 0) + pane.clientWidth) return
    e.preventDefault()
    e.stopImmediatePropagation()
    win.focus()
    press = {
      id: e.pointerId,
      drawing: false,
      x: e.clientX,
      y: e.clientY + yScroll(),
      endX: e.clientX,
      endY: e.clientY,
      side,
      anchor,
      additive: e.ctrlKey || e.metaKey,
    }
  }
  function move(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return
    e.stopImmediatePropagation()
    const { x, y } = press
    press.endX = e.clientX
    press.endY = e.clientY
    if (!press.drawing) {
      if (Math.hypot(e.clientX - x, e.clientY + yScroll() - y) < 4) return
      press.drawing = true
      if (e.buttons & 1) pane.setPointerCapture(e.pointerId)
    }
    paint()
  }
  function up(e: PointerEvent) {
    if (!press || press.id !== e.pointerId) return
    move(e)
    const active = press
    const ids = paint()
    cancel()
    if (active.drawing) {
      if (ids.length) onSelect(ids, active.additive)
    } else if (active.anchor) {
      if (shadow)
        suppressClick = false // normal React Shift+click
      else onSelect([active.anchor], true, true)
    }
  }
  win.addEventListener('pointerdown', down, options)
  win.addEventListener('pointermove', move, options)
  win.addEventListener('pointerup', up, options)
  win.addEventListener('pointercancel', cancel, options)
  pane.addEventListener('lostpointercapture', cancel, { signal: controller.signal })
  win.addEventListener('blur', cancel, { signal: controller.signal })
  win.addEventListener(
    'click',
    (e) => {
      if (!suppressClick || e.detail === 0 || !e.composedPath().includes(pane)) return
      suppressClick = false
      e.preventDefault()
      e.stopImmediatePropagation()
    },
    options,
  )
  win.addEventListener(
    'wheel',
    (e) => {
      if (!press) return
      e.preventDefault()
      e.stopImmediatePropagation()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? pane.clientHeight : 1)
      if (shadow) pane.scrollTop += delta
      else win.scrollBy({ top: delta, behavior: 'instant' })
      paint()
    },
    { ...options, passive: false },
  )
  win.addEventListener(
    'keydown',
    (e) => {
      if (!press || e.key !== 'Escape') return
      e.stopImmediatePropagation()
      e.preventDefault()
      cancel()
    },
    options,
  )
  return () => {
    controller.abort()
    cancel()
    overlay.remove()
  }
}
