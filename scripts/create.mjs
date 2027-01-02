import fs from 'node:fs'
import path from 'node:path'
import { root, release, lockFile, settings, read, save, json } from './installer.mjs'

const args = process.argv.slice(2)
const usage = 'node scripts/create.mjs <new-folder> [--blank] [--lang en|zh-TW]'
function stop(message) {
  console.error(message)
  process.exit(1)
}
const langIndex = args.indexOf('--lang')
const language = langIndex < 0 ? undefined : args.splice(langIndex, 2)[1]
if (langIndex >= 0 && !['en', 'zh-TW'].includes(language)) stop(usage)
const blank = args.includes('--blank')
const [target, ...rest] = args.filter(arg => arg !== '--blank')
if (!target || rest.length || target.startsWith('-')) stop(usage)
const requested = path.resolve(target)
if (fs.lstatSync(requested, {throwIfNoEntry:false})) stop('Choose a new folder. Nothing in the existing folder was changed.\n資料夾已存在，請另取名稱。原有檔案未變更。')
const parent = path.dirname(requested)
if (!fs.statSync(parent, {throwIfNoEntry:false})?.isDirectory()) stop('Choose an existing parent folder. 請先建立上層資料夾：' + parent)
if (fs.existsSync(path.join(root,lockFile))) stop('Run create from the original Theme starter. 請從原始主題目錄建立網站。')
const folder = path.join(fs.realpathSync(parent), path.basename(requested))
for (let dir = path.dirname(folder); ; dir = path.dirname(dir)) {
  if (dir === fs.realpathSync(root) || fs.existsSync(path.join(dir, lockFile))) {
    stop('Create your site outside the theme and other sites, e.g. ../my-site.\n請將新站放在主題與其他網站之外，例如 ../my-site。')
  }
  if (path.dirname(dir) === dir) break
}
const { lock, files } = release(root)
for (const name of settings) files.set(name,read(root,name))
files.set('.gitattributes', read(root,'.gitattributes'))
files.set('.gitignore',read(root,'.gitignore'))
files.set(lockFile,json(lock))
if (language) {
  const site = JSON.parse(files.get('src/lib/site.json'))
  files.set('src/lib/site.json', json({...site, language}))
}
if (blank) {
  files.set('src/lib/navigation.json','[]\n')
  const site = JSON.parse(files.get('src/lib/site.json'))
  files.set('src/lib/site.json', json({...site,description:'',subtitle:'',
    includeCollectionWorks:false,includeCollectionWorksInTimeline:false}))
  const labels = JSON.parse(files.get('src/lib/presentation.json'))
  files.set('src/lib/presentation.json',json({...labels,brand:'Notebook',footer:''}))
  const english = site.language === 'en'
  files.set('source/about/index.md', [
    '---',english ? 'title: About' : 'title: 關於我','name: Author','handle: ""','headline: ""','avatar: ""','summary: ""',
    'skills: []','fields: []','socials: { GitHub: "", YouTube: "", Instagram: "", LinkedIn: "" }','---','',
  ].join('\n'))
  files.set('source/about/timeline.yml','groups: []\n')
  const titles = english ? {goals:'Goals',projects:'Projects',links:'Friends',resources:'Resources'} :
    {goals:'目標',projects:'專案',links:'友情連結',resources:'學習資源'}
  for (const [page,title] of Object.entries(titles)) {
    files.set('source/'+page+'/index.md','---\ntitle: '+title+'\n---\n')
    if (page !== 'links') files.set('source/'+page+'/'+page+'.yml','groups: []\n')
  }
  files.set('source/links/friends.yml','friends: []\n')
  files.set('source/stickies/stickies.yml','intro: ""\nnotes: []\n')
  files.set('source/_collections/library.json', json({version:1,books:[],notes:[]}))
  files.set('source/_posts/.gitkeep','')
} else {
  for (const name of [
  "about/index.md",
  "about/timeline.yml",
  "goals/index.md",
  "goals/goals.yml",
  "projects/index.md",
  "projects/projects.yml",
  "resources/index.md",
  "resources/resources.yml",
  "links/index.md",
  "links/friends.yml",
  "stickies/stickies.yml",
  "_collections/library.json",
  "_works/poetry/margin.md",
  "_posts/2025-10/polar-paper.md",
  "_posts/2025-10/clock-dots.md",
  "_posts/2025-10/lamp.md",
  "_posts/2025-10/mail.md",
  "_posts/2025-10/air.md",
  "public/observatory/index.html",
  "_posts/2025-10/polar-paper/dial.svg",
  "img/jetty.svg",
  "img/margin.svg"
]) {
    const body = read(root,'source/'+name)
    if (body === null) throw Error('Missing starter content. Use a clean checkout.')
    files.set('source/'+name,body)
  }
}

// Atomic directory creation ensures a repeat command cannot reset an existing site.
fs.mkdirSync(folder)
for (const [name,body] of files) save(folder,name,body)
for (const name of ['source/public','source/img','source/_drafts']) fs.mkdirSync(path.join(folder,name), {recursive:true})
console.log(json({path:folder,version:lock.version,commit:lock.commit}))
