import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import path from 'node:path';
import { projectRoot, sourceRoot } from '../src/lib/content-paths.mjs';

const astro = path.resolve('node_modules/astro/bin/astro.mjs');
const args = process.argv.slice(2);
const showDrafts = args.includes('--draft') || args.includes('--drafts');
const astroArgs = args.filter(arg => arg !== '--draft' && arg !== '--drafts');
if (showDrafts && astroArgs.some(arg => /^--host(?:=|$)/.test(arg))) {
  console.error('草稿預覽僅供本機使用，請移除 --host。');
  process.exit(1);
}
// The watcher must own the server to restart it after edits and stop it on exit.
// Astro can otherwise detach automatically in automated development sessions.
if (astroArgs.some(arg => /^--background(?:=|$)/.test(arg))) {
  console.error('Preview must run in the foreground. Remove --background.');
  process.exit(1);
}
const env = {
  ...process.env,
  ASTRO_DEV_BACKGROUND: '0',
  BLOG_DEV_BUILD: '1',
  BLOG_PREVIEW_DRAFTS: showDrafts ? '1' : '0',
};
let server;
let build;
let timer;
let pending = false;
let running = false;
let stopping = false;

function launch(args) {
  const child = spawn(process.execPath, args, { env, stdio: 'inherit', windowsHide: true });
  const done = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', code => resolve(code));
  });
  return { child, done };
}

function shutdown(code = 0) {
  stopping = true;
  clearTimeout(timer);
  for (const watcher of watchers) watcher.close();
  build?.child.kill();
  server?.child.kill();
  process.exitCode = code;
}

function startServer() {
  const current = launch([astro, 'dev', ...astroArgs]);
  server = current;
  current.done.then(code => {
    if (!stopping && server === current) shutdown(code ?? 1);
  }).catch(error => {
    console.error(error.message);
    shutdown(1);
  });
}

async function rebuild() {
  for (const args of [['scripts/prepare.mjs'], [astro, 'build']]) {
    if (stopping) return;
    build = launch(args);
    const code = await build.done;
    if (!stopping && code !== 0) throw new Error('Could not rebuild the article pages and search index.');
  }
}

async function refresh() {
  if (running || stopping) return;
  running = true;
  try {
    do {
      pending = false;
      await rebuild();
    } while (pending && !stopping);

    if (stopping) return;
    const previous = server;
    server = undefined;
    if (previous) {
      previous.child.kill();
      await previous.done;
    }
    if (!stopping) startServer();
  } catch (error) {
    if (stopping) return;
    console.error(error.message);
    if (!server) shutdown(1);
  } finally {
    build = undefined;
    running = false;
    if (pending && !stopping) schedule();
  }
}

function schedule() {
  pending = true;
  clearTimeout(timer);
  timer = setTimeout(refresh, 450);
}

const watchers = [
  watch(sourceRoot, { recursive: true }, (_, file) => {
    const area = file?.split(/[\\/]/)[0];
    if (showDrafts || area !== '_drafts') schedule();
  }),
  // Page eligibility and asset settings affect both generated files and search.
  watch(path.join(projectRoot, 'src/lib'), (_, file) => {
    if (!file || ['appearance.json', 'site.json', 'services.json', 'page-intros.json', 'navigation.json', 'presentation.json'].includes(file)) schedule();
  }),
  watch(path.join(projectRoot, 'assets'), { recursive: true }, schedule),
];
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
await refresh();
