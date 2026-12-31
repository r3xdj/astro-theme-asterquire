type Profile = {
  name?: unknown
  headline?: unknown
  avatar?: unknown
  summary?: unknown
  socials?: unknown
}
type Identity = { author?: string; penName?: string; github?: string }
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** Resolve only the current site's explicit choices. No machine or account defaults. */
export function resolveAuthor(identity?: Identity, profile: Profile = {}) {
  const author = text(identity?.author) || text(profile.name) || '作者'
  const socials = profile.socials
  const link =
    socials && typeof socials === 'object'
      ? Object.entries(socials).find(([key]) => key.toLowerCase() === 'github')?.[1]
      : undefined
  const account = text(link).match(
    /^https:\/\/(?:www\.)?github\.com\/([a-z\d][a-z\d-]{0,38})\/?$/i,
  )?.[1]
  const avatar = text(profile.avatar)
  return {
    name: text(profile.name) || author,
    author,
    penName: text(identity?.penName) || author,
    github: text(identity?.github) || account || '',
    avatar: /^(?:\/(?![\/\\])|https:\/\/)/i.test(avatar) ? avatar : '',
    headline: text(profile.headline),
    summary: text(profile.summary),
  }
}
