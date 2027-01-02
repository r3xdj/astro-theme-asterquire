// Chapter numbers are local to an edition. Work slugs survive reordering.
export const workId = (slug: string) => 'work-' + slug
export const workHash = (slug: string) => '#' + encodeURIComponent(workId(slug))
