import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, mkdirSync, rmSync, cpSync, readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { gunzipSync } from 'node:zlib'
import { load } from 'cheerio/slim'
import sharp from 'sharp'
import { root, release, read, save, json, settings, checked, compatible } from '../scripts/installer.mjs'
import { unlockHtml } from '../src/lib/protected-post.mjs'
import { serviceSchema, services } from '../src/lib/services.mjs'
import { resolveAuthor } from '../src/lib/author.ts'
import { renderMarkdown } from '../src/lib/markdown.mjs'
import { renderCard } from '../src/lib/rich-card.ts'
import { contentHTML, contentURL } from '../src/lib/content-html.mjs'
import { projectIconKind } from '../src/lib/project-icon.ts'
import { catalog, describeBadge, domains, presets, tools } from '../src/lib/profile-icons.ts'

const site = 'https://example.net'
const base = '/journal/'
const run = (cwd, args) => execFileSync(process.execPath, args, {
  cwd, stdio:'pipe', windowsHide:true, encoding:'utf8', timeout:120_000,
  env: {...process.env, SITE_URL:site, SITE_BASE:base, ASTRO_TELEMETRY_DISABLED:'1', BLOG_DEV_BUILD:'0', BLOG_PREVIEW_DRAFTS:'0'},
})
const create = (folder, ...flags) => JSON.parse(run(root, ['scripts/create.mjs',folder,...flags]))
const manage = (folder, ...flags) => JSON.parse(run(folder, ['scripts/theme.mjs',...flags]))
const get = (dir,file) => JSON.parse(readFileSync(path.join(dir,file),'utf8'))

function workspace(t) {
  const temp = path.resolve(process.env.RUNNER_TEMP || tmpdir())
  assert(!temp.startsWith(root+path.sep) && temp !== root)
  const dir = mkdtempSync(path.join(temp,'asterquire-'))
  let done = false
  function clean() {
    if (done) return
    assert.equal(path.dirname(dir), temp)
    rmSync(dir,{force:true,recursive:true,maxRetries:5,retryDelay:250})
    done = true
  }
  const signals = ['SIGINT','SIGTERM','SIGHUP']
  const stop = () => { clean(); process.exit(1) }
  for (const signal of signals) process.once(signal,stop)
  process.once('exit',clean)
  t.after(() => {
    clean()
    process.off('exit',clean)
    for (const signal of signals) process.off(signal,stop)
  })
  return dir
}

test('the preview watcher owns its Astro child even when background mode is inherited', t => {
  const dir = path.join(workspace(t), 'site')
  create(dir, '--blank')
  const bin = path.join(dir, 'node_modules/astro/bin')
  mkdirSync(bin, { recursive: true })
  cpSync(path.join(root, 'node_modules/zod'), path.join(dir, 'node_modules/zod'), { recursive: true })
  writeFileSync(path.join(dir, 'scripts/prepare.mjs'), '')
  // Observe the child environment without binding a port or launching a detached server.
  writeFileSync(path.join(bin, 'astro.mjs'), `
    if (process.argv[2] === 'dev') console.log('foreground=' + (process.env.ASTRO_DEV_BACKGROUND === '0'))
  `)
  const preview = (...args) => execFileSync(process.execPath, ['scripts/dev.mjs', ...args], {
    cwd: dir, windowsHide: true, encoding: 'utf8', stdio: 'pipe', timeout: 15000,
    env: { ...process.env, ASTRO_DEV_BACKGROUND: '1' },
  })
  assert.match(preview('--draft'), /foreground=true/)
  assert.throws(() => preview('--background'), /Remove --background/)
  assert.throws(() => preview('--draft', '--host'), /--host/)
})

test('Markdown tables keep native headers, alignment, inline markup and a keyboard scroll area', () => {
  const source = [
    '| Slot | Time | Room | Notes |',
    '| ---: | :--- | :---: | --- |',
    '| 3 | 10:20 - 11:10 | [**B**](https://example.org/meeting) | A description with several words |',
    '| 4 | 進階設計 | | `A\\|B` |',
    '', 'Outside the table.',
  ].join('\n')
  const $ = load(renderMarkdown(source, 'guide', href => href).html)
  const table = $('.table-scroll[tabindex="0"][aria-label] > table')
  assert.equal(table.length, 1)
  assert.equal(table.find('thead th[scope="col"]').length, 4)
  const cells = table.find('tbody td')
  assert.equal(cells.length, 8)
  assert.deepEqual([0,1,2].map(i => cells.eq(i).css('text-align')), ['right','left','center'])
  assert.equal(cells.eq(2).find('a strong').text(), 'B')
  assert.deepEqual(cells.map((i,el) => $(el).hasClass('short-cell')).get(),
    [true,true,true,false,true,true,true,true])
  assert.equal(cells.eq(7).find('code').text(), 'A|B')
  assert.equal($('.table-scroll + p').text(), 'Outside the table.')
})

test('fullwidth parentheses inside strikethrough need no spaces in running text', () => {
  const render = text => renderMarkdown(text, 'note', href => href).html.trim()
  for (const [left, right] of [['', ''], ['前文', ''], ['', '後文'], ['前文', '後文'], ['𠮷', '字']]) {
    const text = left + '~~（文字）~~' + right
    const html = '<p>' + left + '<s>（文字）</s>' + right + '</p>'
    assert.equal(render(text), html)
    assert.equal(renderCard({format:'markdown', text}).trim(), html)
  }
  assert.equal(render('出發~~（**遲到**）~~再~~（重來~）~~。'),
    '<p>出發<s>（<strong>遲到</strong>）</s>再<s>（重來~）</s>。</p>')
  assert.equal(render('前~~文字~~（補充）~~後文~~'), '<p>前<s>文字</s>（補充）<s>後文</s></p>')
  assert.equal(render('前~~（文字）後'), '<p>前~~（文字）後</p>')
  assert.equal(render('前~（文字）~後'), '<p>前~（文字）~後</p>')
  assert.equal(render('前\\~\\~（文字）\\~\\~後'), '<p>前~~（文字）~~後</p>')
  assert.equal(render('`前~~（文字）~~後`'), '<p><code>前~~（文字）~~後</code></p>')
  assert.equal(load(render('~~~text\n前~~（文字）~~後\n~~~'))('pre code').text().trim(), '前~~（文字）~~後')
})

test('authored HTML stays inert while formatting, code and approved embeds survive', () => {
  const sample='<script>sample</script>'
  const excerpt=renderMarkdown([sample, '**bold** and <kbd>F1</kbd>', '- [x] done', '- [ ] todo',
    '```html\n'+sample+'\n```', '<details open><summary>Title</summary>More</details>'].join('\n\n'),'note',x=>x)
  const $=load(excerpt.html)
  assert.equal($('script').length,0)
  assert.equal($('pre code').text().trim(),sample)
  assert.equal($('strong').text(),'bold')
  assert.equal($('kbd').text(),'F1')
  assert.equal($('input:disabled').length,2)
  assert.equal($('details summary').text(),'Title')
  const frame='<iframe src="https://example.org/" title="Demo"></iframe>'
  assert.equal(load(contentHTML(frame))('iframe').length,0)
  const embedded=load(contentHTML(frame,true))('iframe')
  assert.equal(embedded.attr('sandbox'),'allow-scripts allow-presentation')
  assert.equal(embedded.attr('data-light'),'https://example.org/')
  const picture=load(contentHTML('<img src="/img/one.png" alt="An image" width="80" onerror="" onclick="" style="" data-custom="x">'))('img')
  assert.deepEqual(Object.keys(picture.attr()).sort(),['alt','src','width'])
  const video=load(contentHTML('<video controls poster="/img/cover.png" autoplay><source src="/clip.mp4"></video>'))
  assert.ok(video('video').is('[controls]'))
  assert.equal(video('video').attr('autoplay'),undefined)
  assert.equal(video('source').attr('src'),'/clip.mp4')
  const themed=load(contentHTML('<iframe class="theme-embed keep-ratio" data-light="/light/" data-dark="/dark/" width="320" height="180"></iframe>',true))('iframe')
  assert.equal(themed.attr('data-dark'),'/dark/')
  assert.equal(themed.attr('width'),'320')
  assert.equal(contentURL('file:///example'),undefined)
  assert.equal(contentURL('/projects/'),'/projects/')
})

test('project icon values stay in the catalog, a single grapheme or public image directory', () => {
  for (const key of catalog.keys()) assert.equal(projectIconKind(key,catalog),'catalog')
  for (const glyph of ['星','🧑‍💻','🏳️‍🌈','🧭']) assert.equal(projectIconKind(glyph,catalog),'symbol')
  for (const img of ['/img/標記 1.svg','/img/sub/icon.webp']) assert.equal(projectIconKind(img,catalog),'image')
  for (const invalid of ['', 'two', 'https://example.org/a.png', '//cdn.example/a.png',
    '/img/../x.svg', '/img/.hidden/x.png', '/img/a/./x.png', '/img/a.png?x', '/img/x.js',
    '/img//x.svg', '/img/%2e%2e/x.png','/img/a.svg#one', '🧭🧭'])
    assert.equal(projectIconKind(invalid,catalog),undefined)
})

test('retired drawings remain readable without affecting custom field names', () => {
  assert.deepEqual([...presets.keys()], [...tools, ...domains])
  for (const name of ['Cryptography','AI Safety','Algebra']) {
    assert(!presets.has(name))
    assert.equal(projectIconKind(name, catalog), 'catalog')
    const legacy = describeBadge(name)
    assert.ok(legacy.path && legacy.outline)
    assert.equal(describeBadge({name: randomUUID(), icon: name}).path, legacy.path)
    const custom = describeBadge({name})
    assert.equal(custom.symbol, name[0])
    assert.equal(custom.path, undefined)
    assert.equal(custom.color, describeBadge({name: randomUUID()}).color)
    assert.equal(describeBadge({name, symbol:'✎'}).symbol,'✎')
  }
})

test('paired locale catalogs and Studio contract', () => {
  for (const prefix of ['','pages.','reading.']) {
    const keys = lang => Object.keys(get(root,'src/lib/i18n/'+prefix+lang+'.json')).sort()
    assert.deepEqual(keys('en'), keys('zh-TW'))
  }
  const pkg = get(root,'package.json')
  assert.equal(pkg.version,pkg.asterquire.version)
  assert.equal(pkg.asterquire.theme,1)
  assert.equal(pkg.asterquire.format,1)
  assert.equal(get(root,'package-lock.json').version,pkg.version)
  for (const capability of ['articles','library','designer','site','services','theme-updates','profile-icons','project-icons','project-articles']) {
    assert(pkg.asterquire.capabilities.includes(capability))
  }
  assert(!services.giscus.repo && !services.contributions)
  assert(!get(root,'src/lib/presentation.json').statistics)
  assert.equal(get(root,'src/lib/appearance.json').googleFonts,false)
  assert(!serviceSchema.safeParse({...services,base:'/../'}).success)
  assert(!serviceSchema.safeParse({...services,siteUrl:'file:///'}).success)
  assert(!serviceSchema.safeParse({...services,giscus:{...services.giscus,repo:'a/b'}}).success)
  const name = randomUUID()
  assert.equal(resolveAuthor({}, {name}).penName,name)
  assert.equal(describeBadge({name}).symbol,name[0])
  assert.throws(()=>checked(root,'../package.json'))
})

test('first install rejects nested sites and unknown languages before writing', t => {
  const temp = workspace(t)
  const dir = path.join(temp, randomUUID() + ' 星冊')
  assert.throws(() => create(dir, '--lang', randomUUID()), /--lang/)
  assert(!existsSync(dir))
  create(dir, '--blank', '--lang', 'en')
  assert.equal(get(dir, 'src/lib/site.json').language, 'en')
  assert.match(read(dir, 'source/about/index.md'), /title: About/)
  const nested = path.join(dir, randomUUID())
  assert.throws(() => create(nested), /outside the theme/)
  assert(!existsSync(nested))
  assert.throws(() => create(path.join(temp, randomUUID(), randomUUID())), /parent folder/)
})

test('theme update preserves user changes, blocks conflicts, and rolls back', t => {
  const temp = workspace(t)
  const dir = path.join(temp,'site')
  const source = path.join(temp,'version')
  const own = 'assets/custom.css'
  const core = 'assets/site.css'
  const first = create(dir,'--blank')
  assert(manage(dir,'verify').verified > 100)
  assert.deepEqual(manage(root,'verify','--site',dir),manage(dir,'verify'))
  assert.throws(()=>manage(root,'plan',root,'--site'))
  assert.throws(()=>manage(root,'verify','--site',root))
  const css = read(dir,core)
  const marker = randomUUID()
  save(dir,own,'/* '+marker+' */')
  const config = get(dir,'src/lib/services.json')
  save(dir,'src/lib/services.json',json({...config,[marker]:true}))
  assert.throws(()=>create(dir,'--blank'))
  const { files } = release(root)
  for (const name of [...files.keys(),...settings]) save(source,name,read(root,name))
  const pkg = get(source,'package.json')
  const nextVersion = first.version.replace(/(\d+)-/,(_,patch)=>String(Number(patch)+1)+'-')
  pkg.version = pkg.asterquire.version = nextVersion
  save(source,'package.json',json(pkg))
  assert.throws(()=>release(source), /complete Asterquire/)
  const packages = get(source,'package-lock.json')
  packages.version = packages.packages[''].version = nextVersion
  save(source,'package-lock.json',json(packages))
  save(source,core,css+'\n')
  save(source,own,'/* */')
  save(dir,core,marker)
  assert.deepEqual(manage(dir,'plan',source).conflicts,[core])
  assert.throws(()=>manage(dir,'apply',source))
  assert.equal(read(dir,core),marker)
  save(dir,core,css)
  const plan = manage(dir,'plan',source)
  assert.equal(plan.to,nextVersion)
  assert.deepEqual(plan.settings,[own])
  assert.deepEqual(manage(root,'plan',source,'--site',dir),plan)
  assert.deepEqual(manage(root,'apply',source,'--site',dir),plan)
  assert.equal(manage(dir,'verify').version,nextVersion)
  const restoreFile = '.asterquire-backups/previous.json'
  const backup = read(dir,restoreFile)
  const damaged = JSON.parse(backup)
  damaged[core].before = marker
  save(dir,restoreFile,json(damaged))
  assert.throws(()=>manage(dir,'rollback'), /previous lock/)
  assert.equal(manage(dir,'verify').version,nextVersion)
  save(dir,restoreFile,backup)
  assert.equal(manage(dir,'rollback').version,first.version)
  assert.equal(read(dir,core),css)
  assert.equal(get(dir,'src/lib/services.json')[marker],true)
  assert(read(dir,own).includes(marker))
  assert.equal(manage(dir,'verify').version,first.version)
})


test('installer supports only format 1 and complete 0.1–0.2 release metadata', t => {
  const contract = get(root,'package.json').asterquire
  for (const version of ['0.1.0-beta','0.2.0-beta','0.2.1-beta','0.2.2-beta','0.2.12'])
    compatible({...contract,version})
  for (const change of [{version:'0.3.0-beta'},{version:'0.2.0-'},{version:'0.2.1-.'},
    {version:'0.30.1'},{version:'1.0.0'},{format:2},{theme:2},{capabilities:'theme-updates'}])
    assert.throws(()=>compatible({...contract,...change}),/Incompatible/)

  const dir = path.join(workspace(t),'site')
  create(dir,'--blank')
  const lock = get(dir,'theme.lock.json')
  for (const change of [{commit:'HEAD'},{format:2},{version:'0.2.0-beta'},
    {files:{}},{files:{...lock.files,'assets/site.css':null}}]) {
    save(dir,'theme.lock.json',json({...lock,...change}))
    assert.throws(()=>manage(dir,'verify'))
    assert.throws(()=>manage(root,'apply',root,'--site',dir))
  }
  const shortened = structuredClone(lock)
  delete shortened.files['assets/site.css']
  save(dir,'theme.lock.json',json(shortened))
  assert.throws(()=>manage(root,'verify','--site',dir),/does not match/)
  assert(!existsSync(path.join(dir,'.asterquire-backups')))
})

// Run the published installers at immutable revisions when history is present.
// A source ZIP or shallow checkout can still run the current release's tests.
for (const [version, commit] of [
  ['0.1.0-beta','d658de3af177e8b1857c5444114bd3b842337c8c'],
  ['0.2.0-beta','f7d3a2b8d3baa4d435152e7722bdea93867dd979'],
  ['0.2.1-beta','1a2d22618e10564245e26bccf3e1ae2515b991be'],
  ['0.2.2-beta','2d6a593d9ecfb9a871d4389f66392b9c2673fd68'],
  ['0.2.4-beta','0ea4bab465f27bddb7e9794f32aeaac4d31ed9ba'],
  ['0.2.3-beta','0caa2c43b547929f8d3436e217044eeb04747eb2'],
]) test('upgrade and restore an original '+version+' starter', t => {
  const temp = workspace(t)
  const checkout = path.join(temp,'starter')
  const site = path.join(temp,'site')
  const options = {cwd:root,windowsHide:true,stdio:'pipe',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}
  try { execFileSync('git',['cat-file','-e',commit+'^{commit}'],options) }
  catch { return t.skip('Full release history unavailable') }
  mkdirSync(checkout)
  const input = execFileSync('git',['archive','--format=tar',commit],{...options,maxBuffer:32*1024*1024})
  execFileSync('tar',['-xf','-'],{cwd:checkout,input,windowsHide:true})
  run(checkout,['scripts/create.mjs',site,'--blank'])
  const lock = get(site,'theme.lock.json')
  assert.equal(lock.version,version)
  assert.equal(lock.commit,null)
  // Simulate the original checkout's recorded revision after verifying the archive.
  save(site,'theme.lock.json',json({...lock,commit}))
  const original = read(site,'theme.lock.json')
  const marker = randomUUID()
  const writing = 'source/about/index.md'
  save(site,writing,read(site,writing)+'\n'+marker+'\n')
  save(site,'assets/custom.css','/* '+marker+' */')
  const config = read(site,'src/lib/site.json')
  const next = release(root).lock
  if (version === '0.1.0-beta') assert.throws(()=>manage(site,'plan',root),/Incompatible/)
  else assert.equal(manage(site,'plan',root).to, next.version)
  const plan = manage(root,'plan',root,'--site',site)
  assert.equal(plan.from,version)
  assert.equal(plan.to,next.version)
  assert.deepEqual(plan.conflicts,[])
  assert.equal(read(site,'theme.lock.json'),original)
  assert.deepEqual(manage(root,'apply',root,'--site',site),plan)
  assert.deepEqual(get(site,'theme.lock.json'),next)
  assert.equal(manage(site,'verify').version,next.version)
  assert.equal(get(site,'package-lock.json').packages[''].version,next.version)
  assert(read(site,writing).includes(marker))
  assert(read(site,'assets/custom.css').includes(marker))
  assert.equal(read(site,'src/lib/site.json'),config)
  // A no-op upgrade cannot replace the restore point.
  manage(root,'apply',root,'--site',site)
  assert.deepEqual(manage(site,'rollback'),{version,commit})
  assert.equal(read(site,'theme.lock.json'),original)
  assert.equal(manage(site,'verify').version,version)
  assert.equal(get(site,'package-lock.json').version,version)
  for (const name of plan.added) assert.equal(read(site,name),null)
  assert(read(site,writing).includes(marker))
  assert(read(site,'assets/custom.css').includes(marker))
  assert.equal(read(site,'src/lib/site.json'),config)
})

function build(dir) {
  run(dir,['scripts/prepare.mjs'])
  run(dir,['node_modules/astro/bin/astro.mjs','build'])
  return path.join(dir,'dist')
}

function verifyLinks(dist) {
  for (const file of readdirSync(dist,{recursive:true}).filter(name=>name.endsWith('.html'))) {
    const html = readFileSync(path.join(dist,file),'utf8')
    const $ = load(html)
    $('a[href], img[src], script[src], link[href]').each((_,el) => {
      const address = el.attribs.href || el.attribs.src
      if (!address?.startsWith('/')) return
      assert(address.startsWith(base),file+' → '+address)
      const url = decodeURIComponent(new URL(address,site).pathname).slice(base.length)
      assert(existsSync(path.join(dist,url,url.endsWith('/') || !url ? 'index.html' : '')), file+' → '+address)
    })
  }
}

test('empty site → English publication, locked article, drafts and image integrity', async t => {
  const temp = workspace(t)
  const dir = path.join(temp,'site')
  create(dir,'--blank', '--lang', 'en')
  // No npm network, sibling checkout, or cache writes to the source tree.
  cpSync(path.join(root,'node_modules'),path.join(dir,'node_modules'),{
    recursive:true,filter:name=>!['.astro','.vite','.cache'].includes(path.basename(name)),
  })
  const config = get(dir,'src/lib/site.json')
  save(dir,'src/lib/site.json',json({...config,tags:true}))
  const dist = build(dir)
  verifyLinks(dist)
  assert.doesNotMatch(read(dist,'index.html'), /busuanzi|statistics\.js|data-counter-status/)
  assert.match(read(dist,'index.html'),/lang="en"/)
  assert.equal(load(read(dist,'index.html'))('#articles .empty-state').text().trim(),'No articles published yet.')
  assert.equal(load(read(dist,'index.html'))('#post-search, [data-library-navigation]').length,0)
  assert(!read(dist,'rss.xml').includes('<item>'))
  assert(!existsSync(path.join(dist,'observatory')))
  assert.equal(load(read(dist,'about/index.html'))('[data-activity-calendar]').length,0)
  const token = () => 'x' + randomUUID().replaceAll('-','').slice(0,24)
  const [slug, draft, locked, password, hidden, rawText] = Array.from({length:6},token)
  const [label, category, tag, title, secondTitle, previousTitle] = Array.from({length:6},token)
  const date = new Date().toISOString().slice(0,7)
  const custom = { title:label, items:[
    {date,title,category,tags:[tag,tag]},
    {date,title:secondTitle,category:'all',tags:[]},
  ]}
  const previous = {date,title:previousTitle,category:'other'}
  save(dir,'source/about/timeline.yml',json({
    groups:[custom,{title:token(),items:[]}],
    certificate:[],competition:[],activity:[previous],
  }))
  const post = (...args) => run(dir,['scripts/post.mjs',...args])
  const pageSlug = token()
  assert.match(post('draft', pageSlug, pageSlug), /Created draft/)
  const draftFile = 'source/_drafts/' + pageSlug + '.md'
  const beforePublish = read(dir, draftFile)
  save(dir, 'source/public/' + pageSlug + '/index.html', token())
  assert.throws(() => post('publish', pageSlug), /reserved or in use/)
  assert.equal(read(dir, draftFile), beforePublish)
  assert.throws(() => post('post', pageSlug, pageSlug.toUpperCase()), /reserved or in use/)
  const manualPost = 'source/_posts/' + pageSlug + '.md'
  save(dir, manualPost, beforePublish)
  assert.throws(() => run(dir,['scripts/prepare.mjs']), /reserved or in use/)
  assert.equal(read(dir, manualPost), beforePublish)
  save(dir, manualPost, null)
  save(dir, draftFile, null)
  save(dir, 'source/public/' + pageSlug + '/index.html', null)
  post('draft',slug,slug)
  post('publish',slug)
  post('draft',draft,draft)
  post('locked',locked,locked)
  const lookup = (area,slug) => {
    const folder = path.join(dir,'source',area)
    return path.join(folder,readdirSync(folder,{recursive:true}).find(file=>file.endsWith(slug+'.md')))
  }
  const paragraphs = Array.from({length:50},()=>Array.from({length:12},token).join(' ')).join('\n\n')
  const sealed = lookup('_protected',locked)
  writeFileSync(sealed,readFileSync(sealed,'utf8')+'\n'+paragraphs+'\n'+rawText+'\n\n<script>sample</script>')
  save(dir,'source/_protected/.post-passwords.json',json({[locked]:password}))
  const published = lookup('_posts',slug)
  const original = readFileSync(published,'utf8')
  writeFileSync(path.join(path.dirname(published),hidden+'.md'),original.replace('---','---\ndraft: true')+hidden)
  writeFileSync(published,original.replace('categories: []','categories: [C++]\ntags: ['+slug+']')+'\n\n<script>sample</script>\n')
  const pixels = await sharp({create:{width:600,height:60,channels:3,background:'white'}}).png({compressionLevel:0}).toBuffer()
  save(dir,'source/projects/index.md','---\ntitle: '+title+'\n---\n\n<details><summary>Options</summary>More</details>\n\n<script>sample</script>')
  const legacyStamp = '2026-12-31 23:59:59'
  save(dir,'source/resources/index.md','---\ntitle: '+label+'\nupdated: '+legacyStamp+'\n---\n')
  const iconFile = '圖示 ' + token() + '.png'
  mkdirSync(path.join(dir,'source/img'),{recursive:true})
  writeFileSync(path.join(dir,'source/img',iconFile),pixels)
  const fields = ['Cryptography', {name:label, icon:'AI Safety'}, {name:'Algebra'},
    {name:'AI Safety',image:'/img/'+iconFile,color:'#7091ab'}]
  const profile = 'source/about/index.md'
  save(dir,profile,read(dir,profile).replace('fields: []','fields: '+JSON.stringify(fields)))
  const items = [undefined, 'Astro', '🧑‍💻', '/img/'+iconFile, '/img/'+token()+'.png'].map(icon =>
    ({ title: token(), kind: label, description: title, icon, links:[{ label, url:'/about/' }] }))
  const extra = [token(), token()]
  for (const part of extra) post('post',part,part)
  const longPost = lookup('_posts',extra[0])
  const beforeEdit = readFileSync(longPost,'utf8')+'\n\n'+paragraphs
  writeFileSync(longPost,beforeEdit)
  items[0].description = '<script>sample</script>'
  items[0].details = '**text**'
  items[0].relatedArticles = [extra[1],slug,extra[0],locked,hidden,draft,token()]
  items[1].title = items[0].title
  items[1].relatedArticles = [slug]
  save(dir,'source/projects/projects.yml',json({groups:[{id:token(),title,items}]}))
  const image = path.join(published.slice(0,-3),slug+'.png')
  writeFileSync(image,pixels)
  writeFileSync(published,readFileSync(published,'utf8')+'\n\n![Body]('+slug+'.png)\n')
  const illustrated = lookup('_posts',extra[1])
  writeFileSync(illustrated,readFileSync(illustrated,'utf8').replace(/^cover:.*$/m,'cover: "/img/'+iconFile+'"')
    +'\n\n![Other](https://example.org/other.jpg)\n')
  const appearance = get(dir,'src/lib/appearance.json')
  save(dir,'src/lib/appearance.json',json({...appearance,images:{enabled:true,quality:70,maxWidth:320}}))
  const ui = get(dir,'src/lib/presentation.json')
  save(dir,'src/lib/presentation.json',json({...ui,statistics:true}))
  const poem = token(), exclusive = token(), volume = token()
  save(dir,'source/_posts/'+poem+'.md',
    '---\ntitle: '+poem+'\ndate: "2024-02-29"\nfragment: poem\npoemAlign: center\ncategories: [Fragments]\n---\n'+label+'\n'+title)
  save(dir,'source/_works/poetry/'+exclusive+'.md','---\ntitle: '+exclusive+'\npoemAlign: right\n---\n'+label+'\n\n'+title)
  const template = get(root,'source/_collections/library.json').books[0]
  save(dir,'source/_collections/library.json',json({version:1,notes:[],books:[{
    ...template,id:volume,type:'poetry',dedication:' ',preface:' ',afterword:'  ',sections:[{title,works:[poem,exclusive].map(slug=>({slug,hidden:false}))}],
  }]}))
  build(dir)
  verifyLinks(dist)
  const reader = load(read(dist,'library/collections/'+volume+'/index.html'))
  for (const toc of ['.volume-parts', '.reader-index']) {
    assert.deepEqual(reader(toc+' .volume-section').map((_,h)=>reader(h).text()).get(),[title])
    assert.deepEqual(reader(toc+' a[href^="#work-"]').map((_,a)=>reader(a).text().trim()).get(),
      ['01'+poem,'02'+exclusive])
  }
  assert.equal(load(read(dist,'index.html'))('.home-note').text().includes(exclusive),false)
  assert.equal(reader('.volume-parts a').length,2)
  assert.equal(reader('#preface, a[href="#preface"]').length,0)
  assert.equal(reader('.volume-dedication').length,0)
  assert.equal(reader('.open-story').attr('href'),'#work-'+poem)
  assert.equal(reader('#afterword, a[href="#afterword"]').length,0)
  assert.equal(reader('.story-next').attr('href'),'#cover')
  assert.equal(reader('.volume-intro .novel-chapter').length,0)
  assert.equal(reader('.poem-leaf').length,2)
  assert.equal(reader('#chapter-1').attr('data-poem-align'),'center')
  assert.equal(reader('#chapter-2').attr('data-poem-align'),'right')
  assert.equal(load(read(dist,poem+'/index.html'))('.fragment-note').attr('data-poem-align'),'center')
  assert.equal(reader('#chapter-2 .poem-leaf p').length,2)
  assert.equal(reader('#chapter-2 .volume-byline time').length,0)
  assert.equal(load(read(dist,'library/timeline/index.html'))('.time-shelf a[href*="#work-"]').length,0)
  assert.equal(reader('#chapter-1 .volume-byline time').text().trim(),'Published 2024-02-29')
  const credit = load(read(dist,poem+'/index.html'))('.fragment-signature time')
  assert.equal(credit.attr('datetime'),'2024-02-29')
  assert.match(credit.text(),/Published/)
  for (const file of ['index.html','about/index.html']) {
    const html = load(read(dist,file))
    assert.equal(html('script[data-counter]').attr('data-origin'),site)
    assert.equal(html('script[src="'+base+'statistics.js"][defer]').length,1)
    assert.equal(html('script[src*="ibruce"]').length,0)
  }
  assert.equal(load(read(dist,'index.html'))('[data-counter-status] [role=status]').attr('data-loading'),'Loading…')
  assert.ok(read(dist,'resources/index.html').includes(legacyStamp))
  const badges = load(read(dist,'about/index.html'))('.profile-fields li')
  assert.equal(badges.eq(0).find('path').attr('d'),describeBadge('Cryptography').path)
  assert.equal(badges.eq(1).find('path').attr('d'),describeBadge('AI Safety').path)
  assert.equal(badges.eq(2).find('.profile-field-icon').text().trim(),'A')
  assert.ok(decodeURI(badges.eq(3).find('img').attr('src')).endsWith('/img/'+iconFile))
  assert.match(badges.eq(3).attr('style'), /#7091ab/)
  const projects = load(read(dist,'projects/index.html'))
  assert.equal(projects('.directory-intro script').length,0)
  assert.equal(projects('.directory-intro summary').text(),'Options')
  const headers = projects('.project-card .project-name')
  assert.equal(headers.length,items.length)
  assert.equal(headers.eq(0).find('.project-icon').length,0)
  assert.equal(headers.eq(1).find('svg path').attr('d'),catalog.get('Astro').path)
  assert.equal(headers.eq(2).find('.project-icon').text().trim(),'🧑‍💻')
  assert.equal(decodeURI(headers.eq(3).find('img').attr('src')),base+'img/'+iconFile)
  assert.equal(headers.eq(3).find('img').attr('alt'),'')
  assert.equal(headers.eq(4).find('.project-icon').length,0)
  assert.equal(headers.find('.project-icon[aria-hidden=true]').length,3)
  assert.equal(projects('.project-links a').length,items.length)
  const cards = projects('.project-card')
  const related = cards.first().find('.project-articles a')
  assert.deepEqual(related.map((_,el) => el.attribs.href).get(),[extra[1],slug,extra[0]].map(s=>base+s+'/'))
  assert.equal(cards.eq(2).find('.project-articles').length,0)
  const position = () => load(read(dist,extra[0]+'/index.html'))('[data-reading-position]')
  assert.match(position().attr('data-reading-position'),/^[a-f0-9]{32}$/)
  const version = position().attr('data-version')
  assert.match(version,/^[a-f0-9]{32}$/)
  assert.equal(position().attr('data-pagefind-ignore'),'all')
  for(const shortOrLocked of [slug,locked]) {
    assert.equal(load(read(dist,shortOrLocked+'/index.html'))('[data-reading-position]').length,0)
  }
  const article = load(read(dist,slug+'/index.html'))
  const og = 'head meta[property="og:image"]'
  const twitter = 'head meta[name="twitter:image"]'
  assert.equal(article(og).attr('content'),site+base+slug+'/'+slug+'.png')
  assert.equal(article(twitter).attr('content'),article(og).attr('content'))
  assert.equal(article('meta[name="twitter:card"]').attr('content'),'summary_large_image')
  assert.equal(load(read(dist,extra[1]+'/index.html'))(og).attr('content'),site+base+'img/'+encodeURIComponent(iconFile))
  for (const id of [locked,extra[0]]) assert.equal(load(read(dist,id+'/index.html'))(og+', '+twitter).length,0)
  assert.equal(article('#article-content script').length,0)
  assert.ok(article('#article-content').text().includes('<script>sample</script>'))
  assert.equal(cards.find('script').length,0)
  assert.equal(cards.first().find('details strong').text(),'text')
  const refs = article('.related-projects a').map((_,el)=>el.attribs.href).get()
  assert.deepEqual(refs,[0,1].map(i=>base+'projects/#'+cards.eq(i).attr('id')))
  assert.notEqual(refs[0],refs[1])
  assert.equal(load(read(dist,locked+'/index.html'))('.related-projects').length,0)
  const about = load(read(dist,'about/index.html'))
  const tabs = about('[data-timeline-tab]')
  assert.equal(tabs.length,2)
  assert.equal(tabs.first().text(),label)
  assert.equal(tabs.last().text(),get(root,'src/lib/i18n/pages.en.json').pgActivity)
  const panel = about('#pane-group-0')
  const filters = type => panel.find('[data-filter-group="'+type+'"] [data-timeline-filter]')
    .map((_,el) => el.attribs['data-timeline-filter']).get()
  assert.deepEqual(filters('category'),['',category,'all'])
  assert.deepEqual(filters('tag'),['',tag])
  assert.equal(panel.find('.about-tag').length,1)
  assert(panel.text().includes(title) && panel.text().includes(secondTitle))
  assert(about('#pane-activity').text().includes(previousTitle))
  assert.equal(about('#pane-activity [data-filter-group="tag"]').length,0)
  assert.equal(about('#pane-activity [data-timeline-filter="other"]').text(),get(root,'src/lib/i18n/pages.en.json').pgOther)
  assert(read(dist,'index.html').includes(base+slug+'/'))
  assert(read(dist,'index.html').includes(base+'categories/C-plus-plus/'))
  assert(read(dist,'tags/index.html').includes(slug))
  assert(read(dist,'rss.xml').includes(site+base+slug+'/'))
  assert(read(dist,'atom.xml').includes(site+base+slug+'/'))
  assert(read(dist,'robots.txt').includes(site+base+'sitemap.xml'))
  assert(!read(dist,'sitemap-0.xml').includes(locked))
  assert.deepEqual(readFileSync(image),pixels)
  assert.equal((await sharp(path.join(dist,slug,slug+'.png')).metadata()).width,320)
  const [bundle] = readdirSync(path.join(dist,'_locked'))
  const sealedPayload = get(dist,'_locked/'+bundle)
  const protectedBody=await unlockHtml(sealedPayload,password)
  assert(protectedBody.includes(rawText))
  assert.equal(load(protectedBody)('script').length,0)
  assert.ok(load(protectedBody).text().includes('<script>sample</script>'))
  await assert.rejects(unlockHtml(sealedPayload,token()))
  for (const file of readdirSync(dist,{recursive:true,withFileTypes:true})) {
    if (!file.isFile()) continue
    const body = readFileSync(path.join(file.parentPath,file.name))
    const bytes = body[0] === 0x1f && body[1] === 0x8b ? gunzipSync(body) : body
    for (const value of [rawText,password,hidden,draft]) {
      assert(!bytes.includes(value) && !file.name.includes(value),'Private content in '+file.name)
    }
  }

  await t.test('editing article content expires its position and timeline filters preserve item metadata', () => {
    const variants = [
      [undefined,['category']],
      [{category:false},[]],
      [{category:false,tag:true},['tag']],
      [{tag:true},['category','tag']],
    ]
    save(dir,'source/about/timeline.yml',json({
      filters:{tag:false},
      groups:variants.map(([filters])=>({title:token(),items:[custom.items[0]],filters})),
      activity:[{...previous,tags:[tag]}],
    }))
    writeFileSync(longPost,beforeEdit+'\n\n'+token())
    save(dir,'src/lib/site.json',json({...config,tags:true,includeCollectionWorks:true,includeCollectionWorksInTimeline:true}))
    const catalog = get(dir,'source/_collections/library.json')
    const book = catalog.books[0]
    book.dedication = label+'\n'+secondTitle
    const omitted = token(), privateWork = token()
    for (const name of [omitted,privateWork])
      save(dir,'source/_works/poetry/'+name+'.md','---\ntitle: '+name+'\n---\n'+name)
    // A hidden first entry must not suppress a heading. Empty groups disappear,
    // but separate groups with identical names must not collapse into one.
    const [first, second] = book.sections[0].works
    book.sections = [
      {title,works:[{slug:omitted,hidden:true},first]},
      {title:token(),works:[]},
      {title,works:[second]},
    ]
    catalog.books.push({...book,id:token()},{...book,id:token(),visibility:'draft',
      sections:[{title,works:[{slug:privateWork,hidden:false}]}]})
    catalog.notes.push({slug:exclusive,quotes:[label],note:'',date:'',listing:'auto'})
    save(dir,'source/_collections/library.json',json(catalog))
    const view = load(read(build(dir),'about/index.html'))
    const grouped = load(read(dist,'library/collections/'+volume+'/index.html'))
    assert.equal(grouped('.volume-intro > .volume-dedication').text(),book.dedication)
    assert.equal(grouped('.volume-dedication + .volume-parts').length,1)
    assert.equal(grouped('#preface, a[href="#preface"]').length,0)
    assert.equal(grouped('.open-story').attr('href'),'#work-'+poem)
    assert(!grouped('.reader-index').text().includes(label))
    for (const toc of ['.volume-parts', '.reader-index']) {
      assert.deepEqual(grouped(toc+' .volume-section').map((_,h)=>grouped(h).text()).get(),[title,title])
      assert.deepEqual(grouped(toc+' .volume-section').map((_,h)=>grouped(h).next()
        .find('a').addBack('a').attr('href')).get(),['#work-'+poem,'#work-'+exclusive])
    }
    assert.deepEqual(grouped('.reader-index .read-switch').map((_,b)=>b.attribs['data-idx']).get(),['0','1'])
    const home = load(read(dist,'index.html'))
    const timeline = load(read(dist,'library/timeline/index.html'))
    const exclusiveCard = timeline('.time-shelf a[href*="#work-"]')
    assert.equal(exclusiveCard.length,1)
    assert.equal(exclusiveCard.attr('href'),base+'library/collections/'+volume+'/#work-'+exclusive)
    assert.equal(exclusiveCard.find('.undated').text(),'Undated')
    assert.equal(exclusiveCard.find('time').length,0)
    assert.equal(timeline('.loose a[href*="#work-"]').length,0)
    const cards = home('.home-note .deck-title a')
    assert.deepEqual(cards.map((_,a)=>a.attribs.href).get(),[
      base+poem+'/',base+'library/collections/'+volume+'/#work-'+exclusive,
    ])
    assert.equal(home('.home-note .deck-text').last().text(),label)
    for (const name of [omitted,privateWork]) assert(!home('.home-note').text().includes(name))
    assert.match(position().attr('data-version'),/^[a-f0-9]{32}$/)
    assert.notEqual(position().attr('data-version'),version)
    const verify = (id,visible,itemTitle,categoryLabel) => {
      const pane = view('#pane-'+id)
      assert.deepEqual(pane.find('[data-filter-group]').map((_,el)=>el.attribs['data-filter-group']).get(),visible)
      const item = pane.find('.timeline-item')
      assert(item.text().includes(itemTitle) && item.text().includes(categoryLabel))
      assert.equal(item.find('.about-tag').text().trim(),tag)
    }
    variants.forEach(([,visible],i)=>verify('group-'+i,visible,title,category))
    verify('activity',['category'],previousTitle,get(root,'src/lib/i18n/pages.en.json').pgOther)
  })
})
