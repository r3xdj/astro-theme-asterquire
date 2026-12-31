import {
  existsSync, lstatSync, mkdirSync, readdirSync, realpathSync,
  renameSync, rmdirSync, unlinkSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { isProtected, markdownFiles, protectedArticles, readArticle } from '../src/lib/article-source.mjs';
import site from '../src/lib/site.json' with { type: 'json' };
import { projectRoot, sourceRoot, protectedRoot, reservedSlugs } from '../src/lib/content-paths.mjs';

const drafts = path.join(sourceRoot, '_drafts');
const posts = path.join(sourceRoot, '_posts');
const en = site.language === 'en';

function assertDirectory(directory) {
  const expected = path.join(realpathSync(projectRoot), path.relative(projectRoot, directory));
  if (realpathSync(directory) !== expected) throw new Error(en ? `Use a folder inside the Astro site: ${directory}` : `目錄必須位於 Astro 專案內：${directory}`);
}

function assertAvailable(slug) {
  const key = slug.toLowerCase().normalize('NFC');
  const matches = item => item.slug.toLowerCase().normalize('NFC') === key;
  if (reservedSlugs.has(key) || [...protectedArticles()].some(matches) ||
      [...markdownFiles(path.join(sourceRoot, '_works'))].some(matches) ||
      readdirSync(posts, { recursive: true, withFileTypes: true })
        .some(entry => entry.isFile() && entry.name.toLowerCase().normalize('NFC') === key + '.md')) {
    throw new Error(en ? `/${slug}/ is reserved or in use. Choose a different slug.` : `文章網址已被使用或保留：/${slug}/，請換一個代號。`);
  }
}

function markdown(metadata, body = '\n') {
  return `---\n${yaml.dump(metadata, { lineWidth: -1 })}---\n${body}`;
}

function currentDate() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Taipei', dateStyle: 'short', timeStyle: 'medium',
  }).format(new Date());
}

function postFolder(root, date) {
  const month = date.slice(0, 7);
  const folder = path.join(root, month);
  mkdirSync(folder, { recursive: true });
  assertDirectory(folder);
  return folder;
}

function createArticle(command, title, slug) {
  if (existsSync(path.join(drafts, `${slug}.md`)) || existsSync(path.join(drafts, slug))) {
    throw new Error(en ? `Draft already exists: ${slug}` : `草稿已存在：${slug}`);
  }
  const locked = command === 'locked';
  const date = command === 'draft' ? undefined : currentDate();
  const metadata = { title, ...(date && { date }), categories: [], ...(locked ? { message: '' } : { description: '', cover: '' }) };
  const folder = date ? postFolder(locked ? path.join(protectedRoot, '_posts') : posts, date) : drafts;
  const file = path.join(folder, `${slug}.md`);
  const images = path.join(folder, slug);

  mkdirSync(images);
  try {
    writeFileSync(file, markdown(metadata), { flag: 'wx' });
  } catch (error) {
    rmdirSync(images);
    throw error;
  }
  const relative = path.relative(projectRoot, file);
  console.log(en ? `Created ${locked ? 'protected manuscript' : date ? 'post' : 'draft'}: ${relative}` :
    `${locked ? '加密文章原稿' : date ? '文章' : '草稿'}已建立：${relative}`);
  if (!date) console.log((en ? 'Publish locally: ' : '發布指令：') + `node scripts/post.mjs publish "${slug}"`);
  if (locked) console.log(en ? `Set the password for "${slug}" in source/_protected/.post-passwords.json.` :
    `請在 source/_protected/.post-passwords.json 中填寫「${slug}」的文章密碼。`);
}

function publishDraft(slug) {
  const file = path.join(drafts, `${slug}.md`);
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) throw new Error(en ? `Draft not found: ${slug}` : `找不到草稿：${slug}`);
  const { data: metadata, body } = readArticle(file);
  if (typeof metadata?.title !== 'string' || !metadata.title.trim()) throw new Error(en ? 'Add a title to the YAML front matter.' : '草稿需要 YAML 標頭和 title。');
  if (isProtected(metadata)) throw new Error(en ? 'This command only publishes public posts.' : '此指令只發布公開文章。');

  const date = currentDate();
  const { draft, published, ...fields } = metadata;
  const article = markdown({ ...fields, date }, body);
  const folder = postFolder(posts, date);
  const target = path.join(folder, `${slug}.md`);
  const images = path.join(drafts, slug);
  const targetImages = path.join(folder, slug);
  if (existsSync(targetImages)) throw new Error(en ? `Media folder already exists: ${targetImages}` : `素材資料夾已存在：${targetImages}`);
  const imageFolder = lstatSync(images, { throwIfNoEntry: false });
  if (imageFolder && !imageFolder.isDirectory()) throw new Error(en ? `Use a local media folder: ${images}` : `草稿素材需要是實體資料夾：${images}`);

  if (imageFolder) renameSync(images, targetImages);
  let written = false;
  try {
    writeFileSync(target, article, { flag: 'wx' });
    written = true;
    unlinkSync(file);
  } catch (error) {
    if (written) unlinkSync(target);
    if (imageFolder) renameSync(targetImages, images);
    throw error;
  }
  console.log((en ? 'Published locally: ' : '文章已移入發布目錄：') + path.relative(projectRoot, target));
}

try {
  const [command, input, customSlug, ...extra] = process.argv.slice(2);
  const isNew = ['draft', 'post', 'locked'].includes(command);
  if (!input?.trim() || extra.length || (!isNew && (command !== 'publish' || customSlug))) {
    throw new Error(en ? 'Usage: node scripts/post.mjs draft|post|locked "title" [slug] or node scripts/post.mjs publish slug' :
      '用法：node scripts/post.mjs draft|post|locked "文章標題" [slug]，或 node scripts/post.mjs publish slug');
  }
  const slug = isNew && !customSlug
    ? input.normalize('NFC').trim().replace(/[^\p{L}\p{N}\p{M}_-]+/gu, '-').replace(/^-+|-+$/g, '')
    : customSlug ?? input;
  if (!/^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u.test(slug) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(slug)) {
    throw new Error(en ? 'Start the slug with a letter or number. Use letters, numbers, hyphens and underscores. Avoid reserved device names.' :
      '請使用有效的 slug，可包含中英文、數字、連字號和底線。');
  }

  assertDirectory(sourceRoot);
  mkdirSync(posts, { recursive: true });
  assertDirectory(posts);
  assertAvailable(slug);
  mkdirSync(drafts, { recursive: true });
  assertDirectory(drafts);
  if (isNew) createArticle(command, input.trim(), slug);
  else publishDraft(slug);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
