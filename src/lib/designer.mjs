// The renderer only emits the selected layout. In particular, never ship
// the override dictionary (which can include draft slugs) to the browser.
export function articleLayout(designer, post) {
  if (!designer || !post || post.novel || post.categories[0] === 'Fragments') return
  const { overrides, categories } = designer
  if (Object.hasOwn(overrides, post.slug)) return overrides[post.slug]
  for (let n = post.categories.length; n > 0; n--) {
    const path = post.categories.slice(0, n).join('/')
    if (Object.hasOwn(categories, path)) return categories[path]
  }
  return designer.article
}

export function articleWidth(layout, width) {
  switch (layout) {
    case 'reading': return Math.min(760, width)
    case 'wide': return Math.max(1180, width)
    case 'notebook': return Math.min(880, width)
    default: return width
  }
}
