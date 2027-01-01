import MarkdownIt from 'markdown-it'
import { parenthesizedStrike } from './parenthesized-strike.mjs'
import { FilterXSS } from 'xss'
import type { DesignBlock } from './appearance-schema'
const markdown = new MarkdownIt({ html: false, breaks: true }).use(parenthesizedStrike)
const sanitizer = new FilterXSS({
  whiteList: Object.fromEntries(
    [
      'p',
      'br',
      'h2',
      'h3',
      'h4',
      'ul',
      'ol',
      'li',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'del',
      'mark',
      'small',
      'span',
      'div',
      'code',
      'pre',
      'blockquote',
      'hr',
      'sup',
      'sub',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'details',
      'summary',
      'kbd',
      'ruby',
      'rt',
      'a',
    ].map((tag) => [tag, tag === 'a' ? ['href', 'title'] : []]),
  ),
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'template', 'svg', 'math'],
})
export function renderCard(b: Pick<DesignBlock, 'format' | 'text'>) {
  const text = b.text || ''
  return sanitizer.process(b.format === 'markdown' ? markdown.render(text) : text)
}
// A declaration list on the card itself, never a stylesheet or selectors.
// Disallow URLs, CSS escapes, overlay positioning and network-dependent values.
const allowed =
  /^(?:color|background(?:-color)?|font-(?:size|style|weight|family)|line-height|letter-spacing|text-(?:align|shadow|decoration|transform|indent)|border(?:-(?:radius|style|color|width|left|right|top|bottom))?|padding(?:-(?:left|right|top|bottom|block|inline))?|margin-(?:block|top|bottom)|box-shadow|opacity|word-spacing)$/i
export function cardStyle(input = '') {
  const style: Record<string, string> = {}
  const rejected: string[] = []
  for (const line of input.split(';')) {
    if (!line.trim()) continue
    const colon = line.indexOf(':')
    const key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (
      colon < 1 ||
      !allowed.test(key) ||
      !value ||
      /[^\p{L}\d #.,%()\-+'"/]/u.test(value) ||
      /(?:url|image|paint|element|src|attr|expression|cross-fade)\s*\(/i.test(value) ||
      value.includes('/*')
    )
      rejected.push(line.trim())
    else style[key] = value
  }
  return { style, rejected }
}
