import fs from 'node:fs'
import path from 'node:path'
import { root, release, lockFile, settings, read, save, json } from './installer.mjs'

const args = process.argv.slice(2)
const blank = args.includes('--blank')
const [target, ...rest] = args.filter(arg => arg !== '--blank')
if (!target || rest.length || target.startsWith('-')) throw Error('Usage: node scripts/create.mjs <new-folder> [--blank]')
const folder = path.resolve(target)
if (fs.existsSync(folder)) throw Error('Choose a new folder. Nothing in the existing folder was changed.')
if (fs.existsSync(path.join(root,lockFile))) throw Error('Run create from the original Theme starter, outside your site.')
const { lock, files } = release(root)
for (const name of settings) files.set(name,read(root,name))
files.set('.gitattributes', read(root,'.gitattributes'))
files.set('.gitignore',read(root,'.gitignore'))
files.set(lockFile,json(lock))
if (blank) {
  files.set('src/lib/navigation.json','[]\n')
  const site = JSON.parse(files.get('src/lib/site.json'))
  files.set('src/lib/site.json', json({...site,description:'',subtitle:''}))
  const labels = JSON.parse(files.get('src/lib/presentation.json'))
  files.set('src/lib/presentation.json',json({...labels,brand:'Notebook',footer:''}))
  files.set('source/about/index.md', [
    '---','title: 關於我','name: Author','handle: ""','headline: ""','avatar: ""','summary: ""',
    'skills: []','fields: []','socials: { GitHub: "", YouTube: "", Instagram: "", LinkedIn: "" }','---','',
  ].join('\n'))
  files.set('source/about/timeline.yml','certificate: []\ncompetition: []\nactivity: []\n')
  for (const [page,title] of Object.entries({goals:'目標',projects:'專案',links:'友情連結',resources:'學習資源'})) {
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
  "img/jetty.svg"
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
