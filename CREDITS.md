# Credits · 製作與授權

**Asterquire Theme（星冊）** · [r3xdj](https://github.com/r3xdj) 與 OpenAI Codex 共同企劃與設計。Codex 參與介面、圖示、程式、測試及文件。原創程式與隨附的原創圖文採用 [MIT](LICENSE)。作者另行加入的文章、圖像及資料由各自權利人決定授權。

Product direction and design by r3xdj with OpenAI Codex. Codex assisted with implementation, visual design, tests and documentation. Keep the copyright and license with redistributed copies. Your own writing and artwork remain yours.

## Design and engineering · 設計與工程

- [Astro](https://astro.build/) renders the site, with Astro RSS and sitemap integrations. [Pagefind](https://pagefind.app/) builds the search index. Prism provides code highlighting. Sharp and libvips prepare images at build time.
- Original sample writing, night sky artwork and diagrams ship with the starter.
- [LXGW WenKai TC](https://github.com/lxgw/LxgwWenKaiTC) by LXGW, based on Klee One, distributed via Fontsource under SIL OFL 1.1. Keep the font license when redistributing. Mathra includes separately licensed font data.
- [markdown-it](https://github.com/markdown-it/markdown-it), its extensions and [KaTeX](https://katex.org/) provide Markdown and mathematics.
- Brand paths come from [Simple Icons](https://simpleicons.org/) (CC0) and [Font Awesome Free](https://fontawesome.com/license/free) by Fonticons, Inc. (icons under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), code under MIT). The interface scales and recolors icons. Brand names and marks belong to their owners. Their inclusion does not imply endorsement.

第三方程式、字型與圖示沿用原授權。散布時請保留相關著作權、授權和修改說明。使用商標前請確認品牌規範。感謝所有上游維護者、翻譯與無障礙測試貢獻者。

## Direct dependencies · 直接相依

Versions and licenses come from the release lockfile. For transitive dependencies, consult package-lock.json and the license files installed by npm ci. Build tools are listed even when excluded from the delivered application.

| Package | Version | License | Use |
| --- | --- | --- | --- |
| [@astrojs/rss](https://www.npmjs.com/package/@astrojs/rss) | 4.0.20 | MIT | Application |
| [@astrojs/sitemap](https://www.npmjs.com/package/@astrojs/sitemap) | 3.7.8 | MIT | Application |
| [@fontsource/lxgw-wenkai-tc](https://www.npmjs.com/package/@fontsource/lxgw-wenkai-tc) | 6.0.1 | OFL-1.1 | Application |
| [@fortawesome/free-brands-svg-icons](https://www.npmjs.com/package/@fortawesome/free-brands-svg-icons) | 7.3.1 | (CC-BY-4.0 AND MIT) | Application |
| [@mathlabs/mathra](https://www.npmjs.com/package/@mathlabs/mathra) | 1.12.0 | (MIT OR Apache-2.0) AND OFL-1.1 | Application |
| [@neilsustc/markdown-it-katex](https://www.npmjs.com/package/@neilsustc/markdown-it-katex) | 1.0.0 | MIT | Application |
| [@osdlc/markdown-link](https://www.npmjs.com/package/@osdlc/markdown-link) | 0.13.1 | MIT OR Apache-2.0 | Application |
| [@pagefind/component-ui](https://www.npmjs.com/package/@pagefind/component-ui) | 1.6.0 | MIT | Application |
| [@types/node](https://www.npmjs.com/package/@types/node) | 24.19.5 | MIT | Development / bundling |
| [astro](https://www.npmjs.com/package/astro) | 7.5.5 | MIT | Application |
| [astro-pagefind](https://www.npmjs.com/package/astro-pagefind) | 2.0.1 | MIT | Application |
| [cheerio](https://www.npmjs.com/package/cheerio) | 1.2.0 | MIT | Application |
| [dompurify](https://www.npmjs.com/package/dompurify) | 3.5.2 | (MPL-2.0 OR Apache-2.0) | Application |
| [Local DOM adapter](scripts/domutils-compat/) | local | MIT | Compatibility |
| [js-yaml](https://www.npmjs.com/package/js-yaml) | 4.3.3 | MIT | Application |
| [katex](https://www.npmjs.com/package/katex) | 0.19.6 | MIT | Application |
| [markdown-it](https://www.npmjs.com/package/markdown-it) | 15.3.0 | MIT | Application |
| [markdown-it-anchor](https://www.npmjs.com/package/markdown-it-anchor) | 10.1.1 | Unlicense | Application |
| [markdown-it-container](https://www.npmjs.com/package/markdown-it-container) | 4.0.0 | MIT | Application |
| [markdown-it-footnote](https://www.npmjs.com/package/markdown-it-footnote) | 3.0.3 | MIT | Application |
| [markdown-it-task-lists](https://www.npmjs.com/package/markdown-it-task-lists) | 2.1.1 | ISC | Application |
| [prismjs](https://www.npmjs.com/package/prismjs) | 1.30.0 | MIT | Application |
| [sharp](https://www.npmjs.com/package/sharp) | 0.35.6 | Apache-2.0 | Application |
| [simple-icons](https://www.npmjs.com/package/simple-icons) | 16.42.0 | CC0-1.0 | Application |
| [typescript](https://www.npmjs.com/package/typescript) | 5.9.3 | Apache-2.0 | Development / bundling |
| [xss](https://www.npmjs.com/package/xss) | 1.0.17 | MIT | Application |
| [zod](https://www.npmjs.com/package/zod) | 4.6.7 | MIT | Application |
