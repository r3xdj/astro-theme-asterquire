// Node-based markdown rendering cannot import Astro/TS modules directly.
// Defaults match appearance-schema.ts in Blog and Studio.
export const blockNames = {
  def: '定義',
  thm: '定理',
  lem: '引理',
  prop: '命題',
  cor: '推論',
  idea: '想法',
  proof: '證明',
  remark: '備註',
  info: '資訊',
  warning: '警告',
  danger: '危險',
}

export function resolveModules(settings) {
  if (settings?.modules) return settings.modules
  return Object.entries(blockNames).map(([id, name]) => {
    const numbered = ['def', 'thm', 'lem', 'prop', 'cor'].includes(id)
    return {
      id,
      command: id,
      name,
      aliases: id === 'thm' ? ['theorem'] : [],
      label: settings?.blocks?.[id]?.label?.trim() || name,
      kind: id === 'proof' ? 'proof' : 'box',
      numbering: numbered ? 'plus' : 'none',
      group: id === 'def' ? 'definition' : numbered ? 'theorem' : id,
      start: 1,
      format: 'decimal',
      pattern: '{label} {n}（{title}）',
      ending: id === 'proof' ? '∎' : '',
    }
  })
}
