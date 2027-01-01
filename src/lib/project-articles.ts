import { getEntry } from 'astro:content';
import { enabledPage } from './page-policy.mjs';
import type { Post } from './content';

// Both directions use the same card IDs. Preserve the group anchors already
// linked from the directory and distinguish projects with identical titles.
export async function projectGroups() {
  const groups = (await getEntry('projects', 'projects'))?.data.groups ?? [];
  const used = new Set(groups.map(group => group.id));
  return groups.map(group => ({
    ...group,
    items: group.items.map(item => {
      const base = ('project-' + group.id + '-' + item.title).normalize('NFC')
        .replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-');
      let anchor = base;
      for (let n = 2; used.has(anchor); n++) anchor = base + '-' + n;
      used.add(anchor);
      return { ...item, anchor };
    }),
  }));
}

type ProjectLink = { title: string; url: string };
async function buildIndex() {
  const links = new Map<string, ProjectLink[]>();
  for (const group of await projectGroups()) {
    for (const item of group.items) {
      const link = { title: item.title, url: '/projects/#' + encodeURIComponent(item.anchor) };
      for (const slug of item.relatedArticles ?? []) {
        const list = links.get(slug) ?? [];
        list.push(link);
        links.set(slug, list);
      }
    }
  }
  return links;
}

// Reuse the index across static pages, but read current selections in preview.
let index: ReturnType<typeof buildIndex> | undefined;
export async function relatedProjects(post: Post) {
  if (!enabledPage('projects') || !post.listed || post.draft || post.locked || !post.url) return [];
  const projects = await (import.meta.env.DEV ? buildIndex() : (index ??= buildIndex()));
  return projects.get(post.slug) ?? [];
}
