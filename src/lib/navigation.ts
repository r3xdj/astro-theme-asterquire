import { z } from 'zod'
import links from './navigation.json'

const href = z.string().trim().min(1).refine(value => {
  if (/[\s\\<>"\x00-\x1f\x7f]/.test(value)) return false
  if (/^\/(?!\/)|^#.+/.test(value)) return true
  if (!/^https?:\/\/[^/]/i.test(value)) return false
  try {
    const url = new URL(value)
    return !!url.hostname && !url.username && !url.password
  } catch {
    return false
  }
}, 'Invalid navigation URL')

export const extraLinks = z.array(z.tuple([href, z.string().trim().min(1)])).parse(links)
