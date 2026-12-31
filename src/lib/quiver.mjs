import { createRequire } from 'node:module'
import { load } from 'cheerio/slim'

// Only load Mathra's Node/WASM renderer for pages that actually have a diagram.
const require = createRequire(import.meta.url)
const fallback =
  '<span class="quiver-fallback" role="note">無法在本機繪製交換圖，請檢查連結或改用 tikzcd 區塊。</span>'
const format = (value) => {
  if (!value) throw Error('Unsupported diagram')
}

// Quiver v0 consists of a vertex count, then grid vertices and indexed arrows.
// Never silently substitute a plain arrow for an unknown mathematical symbol.
function quiverToTex(payload) {
  const source = decodeURIComponent(payload)
  format(source.length <= 65536 && /^[\w+/-]+={0,2}$/.test(source))
  const [version, count, ...cells] = JSON.parse(Buffer.from(source, 'base64').toString('utf8'))
  format(version === 0 && Number.isInteger(count) && count > 0 && count <= 100 && cells.length <= 300)
  const vertices = cells.slice(0, count)
  const position = new Map()
  const labels = []
  for (const [x, y, label = ''] of vertices) {
    format([x, y].every((v) => Number.isInteger(v) && v >= 0 && v < 64))
    format(typeof label === 'string' && !position.has([x, y].toString()))
    position.set([x, y].toString(), labels.length)
    labels.push(label || '{}')
  }
  format(vertices.length === count)
  // Empty grid lines in a Quiver drawing represent spacing, not empty objects.
  const axis = (i) => [...new Set(vertices.map((v) => v[i]))].sort((a, b) => a - b)
  const cols = axis(0),
    rows = axis(1)
  format(cols.length * rows.length <= 512)
  for (const [from, to, name = '', align = 0, options = {}] of cells.slice(count)) {
    format([from, to].every((i) => Number.isInteger(i) && i >= 0 && i < count))
    format(
      from !== to && typeof name === 'string' && !name.includes('"') && [0, 1, 2, 3].includes(align),
    )
    const [x, y] = vertices[from],
      [u, v] = vertices[to]
    const dx = cols.indexOf(u) - cols.indexOf(x),
      dy = rows.indexOf(v) - rows.indexOf(y)
    const args = [(dx < 0 ? 'l' : 'r').repeat(Math.abs(dx)) + (dy < 0 ? 'u' : 'd').repeat(Math.abs(dy))]
    if (name) args.push('"{' + name + '}"' + ['', ' description', "'", ' marking'][align])
    const { style = {}, curve = 0, level = 1, label_position: pos = 50 } = options
    format(
      Object.keys(options).every((k) =>
        ['style', 'curve', 'level', 'label_position', 'colour'].includes(k),
      ),
    )
    format(!style.name || style.name === 'arrow')
    format(level === 1 || level === 2)
    if (level === 2) args.push('Rightarrow')
    if (curve) {
      format(Number.isFinite(curve))
      args.push('bend ' + (curve < 0 ? 'left' : 'right') + '=' + Math.min(65, Math.abs(curve) * 10))
    }
    if (pos !== 50) {
      format(Number.isFinite(pos) && pos >= 0 && pos <= 100)
      args.push('pos=' + pos / 100)
    }
    const head = style.head?.name ?? 'arrowhead',
      tail = style.tail?.name ?? 'none'
    const body = style.body?.name ?? 'cell'
    format(['arrowhead', 'epi', 'none'].includes(head))
    format(['none', 'hook', 'maps to', 'mono'].includes(tail))
    format(['cell', 'dashed', 'dotted', 'none'].includes(body))
    if (body === 'none') {
      format(head === 'none' && tail === 'none')
      args.push('phantom')
    } else {
      if (body !== 'cell') args.push(body)
      if (head !== 'arrowhead') args.push(head === 'epi' ? 'two heads' : 'dash')
      if (tail !== 'none') args.push(tail === 'mono' ? 'tail' : tail)
    }
    labels[from] += ' \\arrow[' + args.join(', ') + ']'
  }
  return (
    '\\begin{tikzcd}[column sep=large,row sep=large]\n' +
    rows
      .map((y) => cols.map((x) => labels[position.get([x, y].toString())] || '').join(' & '))
      .join(' \\\\\n') +
    '\n\\end{tikzcd}'
  )
}

export function renderDiagram(tex, width, height) {
  try {
    format(tex.length <= 65536 && /^\s*\\begin\{tikzcd\}/.test(tex) && /\\end\{tikzcd\}\s*$/.test(tex))
    const { svg, text } = require('@mathlabs/mathra').render(tex, { strict: true })
    const $ = load(svg, { xml: true }, false)
    const picture = $('svg')
    // Embed paths directly. Notes may be transcluded more than once and their
    // IDs are rewritten, which would otherwise break SVG glyph references.
    const glyphs = new Map(
      $('defs path')
        .toArray()
        .map((p) => ['#' + p.attribs.id, p.attribs.d]),
    )
    $('use').each((_, use) => {
      const { href, x = 0, y = 0, transform } = use.attribs
      const d = glyphs.get(href)
      format(d)
      $(use).replaceWith(
        $('<path/>').attr({ d, transform: transform || 'translate(' + x + ' ' + y + ')' }),
      )
    })
    $('title,metadata,style,defs,text').remove()
    picture.removeAttr('aria-labelledby').removeAttr('style').removeAttr('xmlns:mathra')
    picture.attr('aria-label', '交換圖　' + text)
    // Keep output self-contained. Unsupported decorations must not add active content.
    format(
      picture.length === 1 &&
        !$('*')
          .toArray()
          .some(
            (el) =>
              ![
                'svg',
                'g',
                'path',
                'line',
                'polyline',
                'polygon',
                'circle',
                'ellipse',
                'rect',
              ].includes(el.name) ||
              Object.entries(el.attribs).some(
                ([k, v]) => /^(on|style|href|xlink:href)/i.test(k) || /url\(/i.test(v),
              ),
          ),
    )
    const size = (n) => Number.isInteger(+n) && +n > 0 && +n <= 4096
    if (size(height)) picture.attr('style', 'max-height:' + Number(height) + 'px')
    const limit = size(width) ? ' style="max-width:' + Number(width) + 'px"' : ''
    return '<span class="quiver-diagram"' + limit + '>' + $.xml(picture) + '</span>'
  } catch {
    return fallback
  }
}

export function renderQuiverFrames(html) {
  return html.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe\s*>/gi, (tag, attrs) => {
    if (!/q\.uiver\.app/i.test(attrs)) return tag
    const frame = load('<iframe' + attrs + '></iframe>', {}, false)('iframe')
    const url = frame.attr('data-light') || frame.attr('src') || frame.attr('data-dark') || ''
    // An ordinary embed may mention the service in its title or a query value.
    if (!/^https:\/\/q\.uiver\.app(?:[/?#]|$)/i.test(url)) return tag
    const match = /^https:\/\/q\.uiver\.app\/#q=([^&]+)/i.exec(url)
    if (!match) return fallback
    try {
      return renderDiagram(quiverToTex(match[1]), frame.attr('width'), frame.attr('height'))
    } catch {
      return fallback
    }
  })
}
