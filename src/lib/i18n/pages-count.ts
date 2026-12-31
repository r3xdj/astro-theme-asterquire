import zh from './pages.zh-TW.json'
import en from './pages.en.json'

const forms = {
  posts: ['pgPostsOne', 'pgPostsOther'],
  notes: ['pgNotesOne', 'pgNotesOther'],
  groups: ['pgGroupsOne', 'pgGroupsOther'],
  entries: ['pgEntriesOne', 'pgEntriesOther'],
} as const

export function pageCount(count: number, key: keyof typeof forms, language: string) {
  const messages = language === 'en' ? en : zh
  const template = messages[forms[key][count === 1 ? 0 : 1]]
  return template.replace('{n}', count.toLocaleString(language))
}
