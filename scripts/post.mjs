import {
  existsSync, lstatSync, mkdirSync, readdirSync, realpathSync,
  renameSync, rmdirSync, unlinkSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { isProtected, protectedArticles, readArticle } from '../src/lib/article-source.mjs';
import { projectRoot, sourceRoot, protectedRoot, reservedSlugs } from '../src/lib/content-paths.mjs';

const drafts = path.join(sourceRoot, '_drafts');
const posts = path.join(sourceRoot, '_posts');

function assertDirectory(directory) {
  const expected = path.join(realpathSync(projectRoot), path.relative(projectRoot, directory));
  if (realpathSync(directory) !== expected) throw new Error(`目錄必須位於 Astro 專案內：${directory}`);
}

function assertAvailable(slug) {
  const filename = `${slug.toLowerCase()}.md`;
  if (reservedSlugs.has(slug.toLowerCase()) || [...protectedArticles()].some(post => post.slug.toLowerCase() === slug.toLowerCase()) || readdirSync(posts, { recursive: true, withFileTypes: true })
    .some(entry => entry.isFile() && entry.name.toLowerCase() === filename)) {
    throw new Error(`文章網址已被使用：/${slug}/`);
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
    throw new Error(`草稿已存在：${slug}`);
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
  console.log(`${locked ? '加密文章原稿' : date ? '文章' : '草稿'}已建立：${path.relative(projectRoot, file)}`);
  if (!date) console.log(`發布指令：node scripts/post.mjs publish "${slug}"`);
  if (locked) console.log(`請在 source/_protected/.post-passwords.json 中填寫「${slug}」的文章密碼。`);
}

function publishDraft(slug) {
  const file = path.join(drafts, `${slug}.md`);
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) throw new Error(`找不到草稿：${slug}`);
  const { data: metadata, body } = readArticle(file);
  if (typeof metadata?.title !== 'string' || !metadata.title.trim()) throw new Error('草稿需要 YAML 標頭和 title。');
  if (isProtected(metadata)) throw new Error('此指令只發布公開文章。');

  const date = currentDate();
  const { draft, published, ...fields } = metadata;
  const article = markdown({ ...fields, date }, body);
  const folder = postFolder(posts, date);
  const target = path.join(folder, `${slug}.md`);
  const images = path.join(drafts, slug);
  const targetImages = path.join(folder, slug);
  if (existsSync(targetImages)) throw new Error(`素材資料夾已存在：${targetImages}`);
  const imageFolder = lstatSync(images, { throwIfNoEntry: false });
  if (imageFolder && !imageFolder.isDirectory()) throw new Error(`草稿素材需要是實體資料夾：${images}`);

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
  console.log(`文章已移入發布目錄：${path.relative(projectRoot, target)}`);
}

try {
  const [command, input, customSlug, ...extra] = process.argv.slice(2);
  const isNew = ['draft', 'post', 'locked'].includes(command);
  if (!input?.trim() || extra.length || (!isNew && (command !== 'publish' || customSlug))) {
    throw new Error('用法：node scripts/post.mjs draft|post|locked "文章標題" [slug]，或 node scripts/post.mjs publish slug');
  }
  const slug = isNew && !customSlug
    ? input.normalize('NFC').trim().replace(/[^\p{L}\p{N}\p{M}_-]+/gu, '-').replace(/^-+|-+$/g, '')
    : customSlug ?? input;
  if (!/^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u.test(slug) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(slug)) {
    throw new Error('請使用有效的 slug，可包含中英文、數字、連字號和底線。');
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
