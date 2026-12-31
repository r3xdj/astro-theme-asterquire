import type { APIRoute } from 'astro';
import { getPosts } from '../lib/content';
import { layoutArticleWorld } from '../lib/article-world';

// A text-free projection of the public map. Keep article metadata out of the image.
export const GET: APIRoute = async () => {
  const { width, height, nodes, edges } = layoutArticleWorld(await getPosts(false));
  const lines = edges.filter(edge => edge.from !== 'root').map(({ path, color }) =>
    `<path d="${path}" stroke="${color}"/>`).join('');
  const stars = nodes.map(({ post, x, y, color }) =>
    `<g transform="translate(${x} ${y})" fill="${color}">
      <circle r="${post ? 5 : 3}"/>
      ${post ? '<circle r="22" fill="url(#halo)"/><path d="M0-16 3-3 15 0 3 3 0 16-3 3-15 0-3-3Z" fill="white"/>' : ''}
    </g>`).join('');
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">
    <defs><radialGradient id="halo"><stop stop-color="#fff"/><stop offset="1" stop-color="#ccdbff" stop-opacity="0"/></radialGradient></defs>
    <g stroke-width="2" opacity=".6" fill="none">${lines}</g>${stars}
  </svg>`, { headers: { 'Content-Type': 'image/svg+xml' } });
};
