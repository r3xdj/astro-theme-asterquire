import type { Loader } from 'astro/loaders';
import path from 'node:path';
import { isDraft, isProtected, markdownFiles, readArticle } from './article-source.mjs';
import { sourceRoot, draftPreview } from './content-paths.mjs';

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
          store.set({ id, data: await parseData({ id, data, filePath: file }), body });
        }
      }
    },
  };
}
