import { site } from './site'

export function postTags(input?: string | string[] | null): string[] {
  if (!site.tags || !input) return []
  return [...new Set((Array.isArray(input) ? input : [input]).map(s => s.normalize('NFC').trim()).filter(Boolean))]
}
// Prefix and escape punctuation and uppercase ASCII for case-insensitive filesystems.
export const tagId = (tag: string) => 't-' + Array.from(tag, ch =>
  /^[a-z0-9\p{Script=Han}-]$/u.test(ch) ? ch : '_' + ch.codePointAt(0)!.toString(16) + '_'
).join('')
export const tagURL = (tag: string) => '/tags/' + encodeURIComponent(tagId(tag)) + '/'
