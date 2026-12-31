// Keep behavior in sync with Studio src/shared/module-rules.ts.
export function moduleLookup(modules) {
  const byCommand = new Map()
  for (const rule of modules) {
    for (const command of [rule.command, ...rule.aliases]) byCommand.set(command, rule)
  }
  return (line) => {
    const match = /^(\S+)(?:\s+(.*))?$/u.exec(line.trim())
    const rule = match && byCommand.get(match[1])
    if (match && rule) return { rule, title: match[2] || '' }
  }
}

function chinese(n) {
  const digit = '零一二三四五六七八九'
  if (n < 10) return digit[n]
  if (n >= 100000000) return String(n)
  let out = '',
    blank = false
  for (const [power, unit] of [
    [10000, '萬'],
    [1000, '千'],
    [100, '百'],
    [10, '十'],
    [1, ''],
  ]) {
    const count = Math.floor(n / power)
    n %= power
    if (count) {
      if (blank) out += '零'
      if (!(count === 1 && power === 10 && !out)) out += chinese(count)
      out += unit
      blank = false
    } else if (out) blank = true
  }
  return out
}

export function formatModuleNumber(n, format) {
  if (format === 'padded') return String(n).padStart(2, '0')
  if (format === 'chinese') return chinese(n)
  if (format === 'alpha' && n > 0) {
    let out = ''
    while (n > 0) {
      n--
      out = String.fromCharCode(65 + (n % 26)) + out
      n = Math.floor(n / 26)
    }
    return out
  }
  if (format === 'roman' && n > 0 && n < 4000) {
    let out = ''
    for (const [count, symbol] of [
      [1000, 'M'],
      [900, 'CM'],
      [500, 'D'],
      [400, 'CD'],
      [100, 'C'],
      [90, 'XC'],
      [50, 'L'],
      [40, 'XL'],
      [10, 'X'],
      [9, 'IX'],
      [5, 'V'],
      [4, 'IV'],
      [1, 'I'],
    ]) {
      while (n >= count) {
        out += symbol
        n -= count
      }
    }
    return out
  }
  return String(n)
}

export function formatModuleTitle(rule, n, title, escape = (s) => s) {
  // Escape all settings as literal text. Only the author-written title may
  // contain inline Markdown, and its contents are never expanded recursively.
  const pattern = title
    ? rule.pattern
    : rule.pattern
        .replace(
          /（\s*\{title\}\s*）|\(\s*\{title\}\s*\)|【\s*\{title\}\s*】|\[\s*\{title\}\s*\]|「\s*\{title\}\s*」/gu,
          '',
        )
        .replace(/\s*[.。·:：、—–-]\s*\{title\}\s*$/u, '')
        .replace(/^\s*\{title\}\s*[.。·:：、—–-]\s*/u, '')
  const values = { label: escape(rule.label), n: formatModuleNumber(n, rule.format), title }
  return escape(pattern)
    .replace(/\{(label|n|title)\}/g, (_, key) => values[key])
    .trim()
}

export function nextModuleNumber(rule, title, counters) {
  if (rule.kind === 'proof' || title === '-') return
  if (rule.numbering !== 'always' && !(title.startsWith('+') && rule.numbering === 'plus')) return
  const n = counters.get(rule.group) ?? rule.start
  counters.set(rule.group, n + 1)
  return n
}

export function moduleHeading(rule, title, number, inline, escape) {
  if (title === '-') return ''
  if (rule.kind === 'proof') return title ? inline(title) : escape(rule.label)
  const plus = title.startsWith('+')
  const detail = (plus ? title.slice(1) : title).trim()
  const rendered = detail ? inline(detail) : ''
  return number === undefined
    ? rendered || escape(rule.label)
    : formatModuleTitle(rule, number, rendered, escape)
}
