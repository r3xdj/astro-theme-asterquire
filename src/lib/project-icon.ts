// Project icons are portable strings. A local image uses the same public
// directory as profile badges. Symbols may contain several Unicode code points.
const glyphs = new Intl.Segmenter('en', { granularity: 'grapheme' })
const image =
  /^(?!.*(?:\.\.|\/\/|\/\.))\/img\/[\p{L}\p{M}\p{N}_ .()/-]+\.(?:png|webp|gif|jpe?g|svg|avif)$/iu

export function projectIconKind(value: string, catalog: ReadonlyMap<string, unknown>) {
  if (!value || value.length > 400 || value.trim() !== value) return
  if (value.startsWith('/img/')) return image.test(value) ? 'image' : undefined
  if (catalog.has(value)) return 'catalog'
  if (
    value.length <= 32 &&
    /[\p{L}\p{N}\p{S}\p{Extended_Pictographic}]/u.test(value) &&
    Array.from(glyphs.segment(value)).length === 1
  )
    return 'symbol'
}
