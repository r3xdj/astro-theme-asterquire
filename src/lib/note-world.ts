import { layoutArticleWorld, treeEdgePath } from './article-world';
import type { Post } from './content';
import { chapters } from './notes';

type Relation = '上一篇' | '下一篇' | '引用' | '被引用';

// A pair of stars shares one path even when it has several relationships.
export function knowledgeWorld(posts: Post[]) {
  const {edges, ...world} = layoutArticleWorld(posts);
  const stars = new Map(world.nodes.flatMap(n => n.post ? [[n.post.slug, n] as const] : []));
  type Trail = typeof edges[number] & {forward: Relation[]; backward: Relation[]};
  const trails = new Map<string, Trail>();
  const key = (a: string, b: string) => [a,b].sort().join(':');
  for (const edge of edges) trails.set(key(edge.from, edge.to), {...edge, forward: [], backward: []});

  function link(a: string, b: string, label: Relation, reverse: Relation) {
    const from = stars.get(a), to = stars.get(b);
    if (!from || !to || from === to) return;
    const id = key(from.id, to.id);
    let trail = trails.get(id);
    if (!trail) {
      trail = {from: from.id, to: to.id, path: treeEdgePath(from, to),
        color: from.color, constellation: from.constellation, forward: [], backward: []};
      trails.set(id, trail);
    }
    const same = trail.from === from.id;
    trail.forward.push(same ? label : reverse);
    trail.backward.push(same ? reverse : label);
  }

  const series = new Set<string>();
  for (const post of posts) {
    if (post.series && !series.has(post.series)) {
      series.add(post.series);
      const list = chapters(posts, post);
      for (let i = 1; i < list.length; i++) link(list[i-1].slug, list[i].slug, '下一篇', '上一篇');
    }
    for (const slug of post.references ?? []) link(post.slug, slug, '引用', '被引用');
  }
  return {...world, edges: [...trails.values()]};
}
