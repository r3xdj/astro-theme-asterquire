import { FilterXSS } from 'xss'
import { parseFragment } from 'parse5'

// Only author-supplied HTML passes through this policy. Markdown's own
// renderer, highlighted code, KaTeX and locally generated diagrams stay intact.
const escape = (text) =>
  text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export function contentURL(value, mail = false) {
  if (
    !value ||
    /[\u0000-\u001f\u007f\\]/.test(value) ||
    value.trim() !== value ||
    value.startsWith('//')
  )
    return
  try {
    const url = new URL(value, 'https://site.invalid/')
    if (url.username || url.password) return
    if (
      url.protocol === 'https:' ||
      url.protocol === 'http:' ||
      (mail && url.protocol === 'mailto:')
    )
      return value
  } catch {
    /* leave invalid destinations inert */
  }
}

const whiteList = Object.fromEntries(
  (
    'p br hr strong em b i s u mark small kbd samp code pre blockquote details summary ' +
    'ul ol li dl dt dd table thead tbody tfoot tr th td caption ruby rt rp sub sup del ins ' +
    'h1 h2 h3 h4 h5 h6 div span figure figcaption label abbr main section article aside header footer address time center wbr bdi bdo'
  )
    .split(' ')
    .map((name) => [name, []]),
)
Object.assign(whiteList, {
  a: ['href', 'title'],
  img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  audio: ['src', 'controls'],
  video: ['src', 'controls', 'width', 'height', 'poster'],
  source: ['src'],
  details: ['open'],
  th: ['colspan', 'rowspan'],
  td: ['colspan', 'rowspan'],
})
const filter = new FilterXSS({
  whiteList,
  onTagAttr(tag, name, value, allowed) {
    if (!allowed) return ''
    if (name === 'href' || name === 'src' || name === 'poster') {
      // Parse entities as HTML before checking the URL, then emit a quoted attribute.
      const decoded = parseFragment('<a href="' + value.replaceAll('"', '&quot;') + '"></a>')
        .childNodes[0]?.attrs?.[0]?.value
      const url = contentURL(decoded, name === 'href')
      return url ? name + '="' + escape(url) + '"' : ''
    }
    if (name === 'loading') return value === 'lazy' ? 'loading="lazy"' : ''
    if (name === 'open' || name === 'controls') return name
    if (name !== 'title' && name !== 'alt' && !/^\d{1,4}$/.test(value)) return ''
  },
})

// Keep Studio's dedicated embed block, rebuilding it from data rather
// than accepting author-provided sandbox options or inline documents.
function embed(raw) {
  const nodes = parseFragment(raw.trim()).childNodes
  if (nodes.length !== 1 || nodes[0].tagName !== 'iframe') return
  const attr = Object.fromEntries(nodes[0].attrs.map((a) => [a.name, a.value]))
  const light = attr['data-light'] || attr.src
  const dark = attr['data-dark'] || light
  const valid = (value) => contentURL(value) && /^(?:https:\/\/|\/(?!\/))/i.test(value)
  if (!valid(light) || !valid(dark)) return
  const dimension = (v, fallback) => (/^\d{1,4}$/.test(v) && +v > 0 && +v <= 4096 ? v : fallback)
  const ratio = attr.class?.split(/\s+/).includes('keep-ratio') ? ' keep-ratio' : ''
  return (
    '<iframe class="theme-embed' +
    ratio +
    '" title="' +
    escape(attr.title || '') +
    '" data-light="' +
    escape(light) +
    '" data-dark="' +
    escape(dark) +
    '" width="' +
    dimension(attr.width, 800) +
    '" height="' +
    dimension(attr.height, 450) +
    '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-presentation" allowfullscreen></iframe>'
  )
}

export function contentHTML(raw, allowEmbed = false) {
  // markdown-it-task-lists emits these two fixed, disabled controls.
  if (
    raw === '<input class="task-list-item-checkbox" disabled="" type="checkbox">' ||
    raw === '<input class="task-list-item-checkbox" checked="" disabled="" type="checkbox">'
  )
    return raw
  if (allowEmbed && /^\s*<iframe\b/i.test(raw)) {
    const frame = embed(raw)
    if (frame) return frame
  }
  return filter.process(raw)
}
