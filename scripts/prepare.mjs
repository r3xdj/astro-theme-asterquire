import fs from 'node:fs';
import { base } from '../src/lib/services.mjs';
import settings from '../src/lib/site.json' with { type: 'json' };
import path from 'node:path';
import { createRequire } from 'node:module';
import { isDraft, isProtected, markdownFiles, readArticle } from '../src/lib/article-source.mjs';
import { assetRoot, projectRoot, sourceRoot, draftPreview, reservedSlugs } from '../src/lib/content-paths.mjs';
import { workSources } from '../src/lib/work-source.mjs';
import { sealProtectedPosts } from './seal-posts.mjs';
import { optimizePublishedImages } from './optimize-images.mjs';

function publishFile(file) {
  const name = path.basename(file)
  const stat = fs.lstatSync(file)
  if (stat.isSymbolicLink()) throw Error('Refusing linked publication asset: ' + name)
  if (name.startsWith('.') && name !== '.well-known') return false
  return !/^(?:_drafts|_protected|_works|node_modules)$/i.test(name) &&
    !/\.(?:map|pem|key|log|bak|tmp|md|mdx|env|sqlite)$/i.test(name)
}

const allowedTargets = ['.generated-assets', '.astro/blog-dev-assets', '.astro/blog-drafts-assets']
  .map(dir => path.resolve(projectRoot, dir));
if (!allowedTargets.includes(assetRoot)) throw new Error('Unexpected asset directory.');
if (fs.existsSync(assetRoot) && fs.realpathSync(assetRoot) !== assetRoot) throw new Error('Asset directory must be local.');
fs.rmSync(assetRoot, { recursive: true, force: true });
fs.mkdirSync(assetRoot, { recursive: true });
for (const [source, target] of [
  [path.join(projectRoot, 'assets'), assetRoot],
  [path.join(sourceRoot, 'public'), assetRoot],
  [path.join(sourceRoot, 'img'), path.join(assetRoot, 'img')],
]) if (fs.existsSync(source)) fs.cpSync(source, target, { recursive: true, filter:publishFile });

// Cloudflare redirect rules take priority over pages. Never shadow an enabled tag archive.
if (!settings.tags) fs.appendFileSync(path.join(assetRoot, '_redirects'), '\n' + base + 'tags ' + base + 'categories/ 302\n' + base + 'tags/* ' + base + 'categories/ 302\n');

const published = [];
const articleNames=new Set();
for (const name of draftPreview ? ['_posts', '_drafts'] : ['_posts']) {
  for (const { file, slug } of markdownFiles(path.join(sourceRoot, name))) {
    const { data } = readArticle(file);
    if (isProtected(data)) throw new Error(`Move protected article to source/_protected before building: ${file}`);
    if (!draftPreview && isDraft(data)) continue;
    if (name === '_posts' && !isDraft(data)) published.push({ slug, data });
    const route = slug.toLowerCase().normalize('NFC');
    if (reservedSlugs.has(route) || articleNames.has(route)) {
      throw Error(settings.language === 'en'
        ? `/${slug}/ is reserved or in use. Check standalone pages and duplicate posts before renaming ${file} and its media folder.`
        : `/${slug}/ 是保留或重複的網址。請檢查獨立頁面與同名文章，再調整 ${file} 和同名素材資料夾。`);
    }
    articleNames.add(route);
    const folder = file.slice(0, -3);
    if (fs.statSync(folder, { throwIfNoEntry: false })?.isDirectory()) {
      fs.cpSync(folder, path.join(assetRoot, slug), { recursive: true, filter:publishFile });
    }
  }
}
for(const {file,slug} of workSources()){
  if(articleNames.has(slug.toLowerCase().normalize('NFC')))throw Error('作品與文章代號重複 · '+slug);
  const dir=file.slice(0,-3);
  if(!fs.existsSync(dir))continue;
  fs.cpSync(dir,path.join(assetRoot,slug),{recursive:true,filter:p=>{
    const stat=fs.lstatSync(p);
    return !stat.isSymbolicLink() && !path.basename(p).startsWith('.') && (stat.isDirectory()||/\.(?:png|jpe?g|webp|gif|avif|svg|bmp|ico)$/i.test(p));
  }});
}
await sealProtectedPosts(published);
await optimizePublishedImages();

const require = createRequire(import.meta.url);
const katexDir = path.dirname(require.resolve('katex/dist/katex.min.css'));
const vendor = path.join(assetRoot, 'vendor', 'katex');
fs.mkdirSync(vendor, { recursive: true });
fs.copyFileSync(path.join(katexDir, 'katex.min.css'), path.join(vendor, 'katex.min.css'));
fs.cpSync(path.join(katexDir, 'fonts'), path.join(vendor, 'fonts'), { recursive: true });

// The deployed static site is distributed independently of node_modules.
const notices = [
  '@fontsource/lxgw-wenkai-tc/LICENSE',
  '@fortawesome/free-brands-svg-icons/LICENSE.txt',
  '@mathlabs/mathra/OFL-STIXTwoMath.txt',
  '@mathlabs/mathra/LICENSE-MIT',
  'simple-icons/LICENSE.md',
  'katex/LICENSE',
  'pagefind/LICENSE/LICENSE',
  'dompurify/LICENSE',
  'astro/LICENSE',
]
const terms = notices.map(file => {
  const full = path.join(projectRoot,'node_modules',file)
  return file + '\n' + fs.readFileSync(full,'utf8')
})
fs.writeFileSync(path.join(assetRoot,'vendor','NOTICE.txt'), [
  'Asterquire Theme · https://github.com/r3xdj/astro-theme-asterquire',
  'Brand icons by Fonticons, Inc. and Simple Icons. Scaled and recolored for this site.',
  ...(fs.existsSync('LICENSE') ? [fs.readFileSync('LICENSE','utf8')] : []),
  ...terms,
].join('\n\n'))
