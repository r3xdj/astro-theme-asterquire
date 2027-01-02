import type { Loader } from 'astro/loaders';
import path from 'node:path';
import { isDraft, isProtected, markdownFiles, readArticle } from './article-source.mjs';
import { sourceRoot, draftPreview } from './content-paths.mjs';

// Studio 0.3 validates the exact format-1 collection schema. Keep optional
// display metadata separate and accept only the three supported alignments.
export function poemAlignment(value: unknown, file: string) {
  if (value === undefined || value === 'left' || value === 'center' || value === 'right') return value;
  throw Error('Invalid poemAlign (left, center, right) · ' + file);
}

export function articleLoader(): Loader {
  return {
    name: 'article-markdown',
    async load({ store, parseData }) {
      store.clear();
      const directories = draftPreview ? ['_posts', '_drafts'] : ['_posts'];
      for (const directory of directories) {
        for (const { file, relative } of markdownFiles(path.join(sourceRoot, directory))) {
          const { data, body } = readArticle(file);
          if (!draftPreview && isDraft(data)) continue;
          if (isProtected(data)) throw new Error(`Move protected article to source/_protected: ${relative}`);
          const id = [directory, ...relative.slice(0, -3).split(path.sep)].join('/');
          const parsed = await parseData({ id, data, filePath: file });
          const poemAlign = poemAlignment(data.poemAlign, relative);
          store.set({ id, data: poemAlign ? { ...parsed, poemAlign } : parsed, body });
        }
      }
    },
  };
}
