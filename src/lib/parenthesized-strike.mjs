// In running text, Markdown treats the punctuation in 字~~（註）~~字
// as a reason to reverse the two delimiters. Let the usual pair balancer
// decide which way each can face, without changing the source or offsets.
export function parenthesizedStrike(md) {
  md.inline.ruler.before('strikethrough', 'parenthesized-strike', (state, silent) => {
    const { src, pos, posMax } = state
    if (silent || pos + 2 > posMax || !src.startsWith('~~', pos)) return false
    const opens = pos + 2 < posMax && src[pos + 2] === '（'
    const closes = src[pos - 1] === '）'
    if (!opens && !closes) return false

    const run = state.scanDelims(pos, true)
    const extend = (opens && !run.can_open) || (closes && !run.can_close)
    if (run.length !== 2 || !extend) return false

    state.push('text', '', 0).content = '~~'
    state.delimiters.push({
      marker: 0x7e, length: 0, token: state.tokens.length - 1, end: -1,
      open: opens || run.can_open, close: closes || run.can_close,
    })
    state.pos += 2
    return true
  })
}
