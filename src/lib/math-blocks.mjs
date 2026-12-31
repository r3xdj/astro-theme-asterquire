import { load } from 'cheerio/slim'
import container from 'markdown-it-container'
import settings from './appearance.json' with { type: 'json' }
import { resolveModules, blockNames } from './module-defaults.mjs'
import { moduleHeading, moduleLookup, nextModuleNumber } from './module-rules.mjs'

const defaults = new Map(resolveModules().map((m) => [m.id, m]))

export default function mathBlocks(md, design = settings) {
  const lookup = moduleLookup(resolveModules(design))
  const escape = md.utils.escapeHtml
  md.use(container, 'math', { validate: (info) => !!lookup(info) })

  md.core.ruler.after('block', 'math-container-labels', ({ tokens }) => {
    const open = []
    for (const token of tokens) {
      if (token.type === 'container_math_open') {
        token.meta = lookup(token.info)
        open.push(token.meta)
      } else if (token.type === 'container_math_close') {
        token.meta = open.pop()
      }
    }
  })

  md.renderer.rules.container_math_open = (tokens, index, _options, env) => {
    const { rule, title } = tokens[index].meta
    // Keep built-in CSS identities stable across renames. A new module named
    // "label" must not become a .math-label anchor itself.
    const id = escape(rule.id)
    const base = Object.hasOwn(blockNames, rule.id) ? 'math-' + id : 'module-custom'
    const proof = rule.kind === 'proof'
    const classes = 'math-block ' + base + (proof && base !== 'math-proof' ? ' math-proof' : '')
    const attrs = 'data-module="' + id + '"'
    // A nested inline render must not append the parent document's footnote list.
    let rendered
    const inline = (text) => (rendered ??= md.renderInline(text, { ...env, footnotes: undefined }))
    const number = nextModuleNumber(rule, title, (env.moduleCounters ??= new Map()))
    const heading = moduleHeading(rule, title, number, inline, escape)
    const original = defaults.get(rule.id)
    const legacyNumber =
      original && nextModuleNumber(original, title, (env.legacyCounters ??= new Map()))
    if (proof) {
      if (title === '-') return `<div class="${classes} bare-proof" ${attrs}>\n`
      const open = design.features?.proofOpen === false ? '' : ' open'
      return `<details class="${classes}" ${attrs}${open}><summary>${heading}</summary>\n`
    }
    const start = `<section class="${classes}" ${attrs}>`
    if (title === '-') return start + '\n'
    // Resolve old references by the original, independent sequence. Only a
    // unique previous title can be used, and a current title always wins.
    const old =
      original?.kind === 'box' ? moduleHeading(original, title, legacyNumber, inline, escape) : ''
    const legacy =
      old && old !== heading
        ? ' data-module-before="' + escape(load(old, {}, false).root().text().trim()) + '"'
        : ''
    env.blockIndex = (env.blockIndex ?? -1) + 1
    return `${start}<div id="note-block-${env.blockIndex}" class="math-label"${legacy}>${heading}</div>\n`
  }

  md.renderer.rules.container_math_close = (tokens, index) => {
    const { rule, title } = tokens[index].meta
    const proof = rule.kind === 'proof'
    const end = !proof ? '</section>' : title === '-' ? '</div>' : '</details>'
    const aria = proof ? ' aria-label="證明完畢"' : ''
    const tail = rule.ending ? `<div class="qed"${aria}>${escape(rule.ending)}</div>` : ''
    return tail + end + '\n'
  }
}
