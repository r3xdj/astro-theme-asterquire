import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { load } from 'cheerio/slim'
import pkg from '../package.json' with {type:'json'}
import { base, origin } from '../src/lib/services.mjs'

const read = file => fs.readFileSync(path.join('dist',file),'utf8')

const live = process.argv.includes('--live')
const url = 'https://asterquire.pages.dev'
async function fetchPublic(route) {
  const response = await fetch(url+route, { redirect:'error', signal:AbortSignal.timeout(15000) })
  assert.equal(response.status,200,route)
  return response.text()
}

// Exercise the same public example in the build directory and after a release.
async function checkShowcase() {
  const book = 'library/collections/before-dawn/'
  const [index, article, css, volume, plate] = live
    ? await Promise.all(['/', '/night-shift/', '/reading.css', '/'+book, '/img/margin.svg'].map(fetchPublic))
    : [read('index.html'), read('night-shift/index.html'), read('reading.css'), read(book+'index.html'), read('img/margin.svg')]
  const home = load(index)
  const page = load(article)
  const version = 'Asterquire Theme v'+pkg.asterquire.version
  for (const $ of [home,page]) {
    assert.equal($('.footer-credit a').last().text(),version)
    if (live) assert.match($('meta[name=robots]').attr('content'),/noindex/)
  }
  const route = (live ? '/' : base)+'night-shift/'
  assert.equal(home('[data-article-results] .entry:not([hidden]) h3 a[href="'+route+'"]').length,1)
  const tables = page('#article-content .table-scroll[tabindex="0"] > table')
  assert.equal(tables.length,2)
  assert.equal(tables.first().find('thead th[scope=col]').length,7)
  assert.equal(tables.first().find('tbody tr').length,6)
  assert.equal(tables.first().find('td.short-cell').eq(1).text(),'18:00 - 18:30')
  assert(tables.last().find('td:not(.short-cell)').length > 0)
  assert(page('#article-content .code-block code').text().includes('| ---: | :--- | :---: |'))
  assert(css.includes('.table-scroll') && css.includes('.short-cell'))
  const reader = load(volume)
  assert.equal(reader('.volume-parts a[href^="#work-"]').length,3)
  assert.equal(reader('.volume-intro :is(.chapter-copy, p:not(.volume-dedication), blockquote, details)').length,0)
  assert.equal(reader('.volume-intro > .volume-dedication + .volume-parts').length,1)
  assert.equal(reader('.volume-dedication').text().trim(),'給習慣晚睡的人')
  assert.equal(reader('.reader-index .volume-section').length,2)
  assert.equal(reader('.volume-parts .volume-section').length,2)
  assert.equal(reader('.volume-actions .show-marks').text(),'書籤')
  assert.equal(reader('.volume-parts a[href="#work-margin"]').length,1)
  assert.match(reader('#chapter-3 .volume-byline time').text().trim(),/^寫於 2025-10-20$/)
  assert.equal(home('.home-note .deck-title a[href="'+(live ? '/' : base)+'library/collections/before-dawn/#work-margin"]').length,1)
  assert.deepEqual(reader('.reader-index .chapter-row a').map((_,a)=>reader(a).text()).get(),
    reader('.volume-parts a[href^="#work-"]').map((_,a)=>reader(a).text()).get())
  assert.equal(reader('.volume-parts a').first().attr('href'),'#preface')
  assert.equal(reader('.reader-index a[href="#preface"]').length,1)
  assert.equal(reader('.story-pages > #preface > h2').text(),'序')
  assert(reader('#preface p').text().trim() && !reader('#preface').text().includes('給習慣晚睡的人'))
  assert.equal(reader('.open-story').attr('href'),'#preface')
  assert.equal(reader('.volume-parts a').last().attr('href'),'#afterword')
  assert.equal(reader('.reader-index a[href="#afterword"]').length,1)
  assert.equal(reader('.story-pages > #afterword > h2').text(),'後記')
  assert(reader('#afterword p').text().trim())
  assert.equal(reader('.novel-chapter #afterword, .story-end details').length,0)
  assert.equal(reader('.reader-turn .volume-index').attr('href'),'#volume-intro')
  const poem = reader('#chapter-3[data-format="poem"] .poem-leaf')
  assert.equal(reader('#chapter-3').attr('data-poem-align'),'left')
  assert.equal(reader('#chapter-2').attr('data-poem-align'),undefined)
  assert.equal(poem.find('.poem-plate').attr('src'),(live ? '/' : base)+'img/margin.svg')
  assert.equal(poem.find('.chapter-copy br').length,2)
  assert.equal(reader('#chapter-2 .poem-leaf').length,0)
  assert(plate.includes('<svg'))
  console.log(version+' · home, tables, contents and illustrated poetry verified.')
}

if (live) {
  const tag = process.argv[process.argv.indexOf('--live')+1]
  if (tag) assert.equal(tag,'v'+pkg.asterquire.version)
}
await checkShowcase()
if (!live) checkBuild()

function checkBuild() {
  const missing = load(read('404.html'))
  assert.match(missing('meta[name=robots]').attr('content'),/noindex/)
  assert.equal(missing('[rel=canonical]').length,0)
  const home = load(read('index.html'))
  assert.equal(home('html').attr('lang'),'zh-TW')
  assert.equal(home('.footer-credit a').last().attr('href'),'https://github.com/r3xdj/astro-theme-asterquire')
  assert.equal(home('[data-design-studio], [data-giscus], [data-contribution-player]').length,0)
  assert(home('[data-article-results] .entry').length > 1)
  assert(read('polar-paper/index.html').includes('katex'))
  assert(read('clock-dots/index.html').includes('code-toolbar'))
  assert(read('library/collections/before-dawn/index.html').includes('留白'))
  assert(read('map/index.html').includes('data-relation="series"'))
  assert(read('rss.xml').includes(origin+base+'polar-paper/'))
  assert(read('atom.xml').includes(origin+base+'clock-dots/'))
  assert(read('sitemap-0.xml').includes(origin+base+'library/'))
  assert(read('pagefind/pagefind.js').length > 0)
  assert(read('vendor/NOTICE.txt').includes('Open Font License'))
  for(const file of fs.readdirSync('dist',{recursive:true})) {
    assert(!/(?:\.map$|\.post-passwords|_drafts|_protected|library[\\/]preview|_locked)/i.test(file),file)
    if (!file.endsWith('.html')) continue
    const $ = load(read(file))
    $('a[href], img[src], link[href], script[src]').each((_,node) => {
      const link = node.attribs.href || node.attribs.src
      if (!link?.startsWith('/')) return
      assert(link.startsWith(base),file+' → '+link)
      const local = decodeURIComponent(new URL(link,origin).pathname).slice(base.length)
      assert(fs.existsSync(path.join('dist',local,!local || local.endsWith('/') ? 'index.html' : '')),file+' → '+link)
    })
  }
  console.log('Static routes, content, notices, feeds and local links verified.')
}
