import type { Post } from './content';
import { publishTime } from './post-date';

export type MapPoint = { x: number; y: number };
type MapNode = MapPoint & { constellation: string; id: string; color: string; topic: string; categories?: string[]; post?: Post; primary?: boolean };
type Branch = {
  topic: string; categories: string[]; published: number; count: number;
  branches: Map<string, Branch>; posts: { post: Post; time: number }[];
};

const topicColors = ['#c4a0ff', '#72e2ce', '#ffac85', '#8bbdff', '#f79ccc', '#ffe096', '#a5e088', '#87dfff'];
export function constellationColors(posts: Post[]) {
  const names = [...new Set(posts.map(post => post.categories[0] || '未分類'))];
  const colors = new Map(names.filter(name => name !== 'Fragments').sort((a, b) => a.localeCompare(b, 'zh-Hant'))
    .map((topic, index) => [topic, topicColors[index % topicColors.length]] as const));
  if (names.includes('Fragments')) colors.set('Fragments', '#f5b7da');
  return colors;
}

const fullTurn = 2 * Math.PI;

export function treeEdgePath(from: MapPoint, to: MapPoint) {
  return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
}

export function layoutArticleWorld(posts: Post[]) {
  const topics = new Map<string, Branch>();
  let maxDepth = 1;
  let earliest = Infinity;
  let latest = -Infinity;

  for (const post of posts) {
    const time = publishTime(post.publishedAt);
    if (Number.isFinite(time)) {
      earliest = Math.min(earliest, time);
      latest = Math.max(latest, time);
    }
    const category = post.categories.length ? post.categories : ['未分類'];
    maxDepth = Math.max(maxDepth, category.length);
    let branches = topics;
    let branch: Branch | undefined;
    for (const [level, topic] of category.entries()) {
      branch = branches.get(topic);
      if (!branch) {
        branch = { topic, categories: post.categories.slice(0, level + 1), published: time, count: 0, branches: new Map(), posts: [] };
        branches.set(topic, branch);
      }
      branch.count++;
      branch.published = Math.min(branch.published, time);
      branches = branch.branches;
    }
    branch?.posts.push({ post, time });
  }

  const colors = constellationColors(posts);
  const sorted = [...colors.keys()].map(name => topics.get(name)!);
  const sectorWeight = (branch: Branch) => Math.max(3, branch.count) + 1.4;
  const totalWeight = sorted.reduce((sum, branch) => sum + sectorWeight(branch), 0) || 1;
  const radius = Math.max(650 + (maxDepth - 1) * 170, Math.ceil(totalWeight * 128 / fullTurn) + 120);
  const spread = 1.52;
  const width = 2 * (radius * spread + 260);
  const height = 2 * (radius + 260);
  const root = { id: 'root', x: width / 2, y: height / 2 };
  const nodes: MapNode[] = [];
  const edges: { constellation: string; from: string; to: string; color: string; path: string }[] = [];
  let postIndex = 0;
  let branchIndex = 0;

  const position = (angle: number, distance: number) => ({
    x: root.x + Math.cos(angle) * distance * spread,
    y: root.y + Math.sin(angle) * distance,
  });
  const connect = (from: MapPoint & { id: string }, to: MapNode) => {
    edges.push({ constellation: to.constellation, from: from.id, to: to.id, color: to.color, path: treeEdgePath(from, to) });
  };

  function place(branch: Branch, start: number, span: number, depth: number, color: string, constellation = branch.topic): MapNode {
    const hub = {
      id: `branch-${branchIndex++}`, constellation, topic: branch.topic, categories: branch.categories, color, primary: depth === 1,
      ...position(start + span / 2, 335 + (depth - 1) * 150),
    };
    nodes.push(hub);
    const children = [
      ...[...branch.branches.values()].map(child => ({ time: child.published, name: child.topic, branch: child })),
      ...branch.posts.map(item => ({ ...item, name: item.post.slug })),
    ].sort((a, b) => a.time - b.time || a.name.localeCompare(b.name, 'zh-Hant'));

    // Join each star to a nearby, earlier star in its own category.
    const anchors: MapNode[] = [hub];
    let angle = start;
    for (const child of children) {
      const childSpan = span * ('branch' in child ? child.branch.count : 1) / branch.count;
      if ('branch' in child) {
        connect(hub, place(child.branch, angle, childSpan, depth + 1, color, constellation));
      } else {
        const age = Number.isFinite(child.time) ? (child.time - earliest) / Math.max(1, latest - earliest) : 0;
        const index = postIndex++;
        const distance = radius - ((index * 137) % 353) - (1 - age) * 85;
        const node = {
          id: `post-${index}`, post: child.post, constellation, topic: branch.topic, color,
          ...position(angle + childSpan / 2, distance),
        };
        nodes.push(node);
        const distanceTo = (a: MapPoint) => Math.hypot(a.x - node.x, a.y - node.y);
        const nearest = anchors.reduce((best, a) => distanceTo(a) < distanceTo(best) ? a : best);
        connect(nearest, node);
        anchors.push(node);
      }
      angle += childSpan;
    }
    return hub;
  }

  const angleUnit = fullTurn / totalWeight;
  let angle = -Math.PI / 2 - (sorted.length ? sectorWeight(sorted[0]) * angleUnit / 2 : 0);
  const branches = sorted.map(branch => {
    const color = colors.get(branch.topic)!;
    const span = sectorWeight(branch) * angleUnit;
    const gap = .7 * angleUnit;
    connect(root, place(branch, angle + gap, span - gap * 2, 1, color));
    angle += span;
    return { topic: branch.topic, color };
  });

  return { width, height, root, nodes, edges, branches };
}
