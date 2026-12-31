import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const execute=(args,input)=>execFileSync('git',args,{input,maxBuffer:128*1024*1024,windowsHide:true})
const git=(...args)=>execute(args).toString()
const items=new Map()
const denied=/(?:^|\/)(?:\.env(?:\..*)?|\.git-credentials|node_modules|out|dist|coverage|fixtures?|__snapshots__|screenshots?|playwright-report|test-results|logs?|_protected|_drafts|\.astro|\.generated-assets|\.asterquire-backups|\.codex|\.agents|AGENTS\.md|HANDOFF[^/]*|(?:TODO|VERIFICATION|CONTEXT|SPEC|PRODUCTIZATION)\.md|\.post-passwords\.json)(?:$|\/)|\.(?:map|log|snap|db|sqlite\d*|pem|key|tmp|bak|mov|mp4|webm|zip|tgz|gz|exe|asar|appimage|rpm|deb|zst|tsbuildinfo)$/i
function walk(tree){
 const records=(tree?git('ls-tree','-rz',tree):git('ls-files','-sz')).split('\0')
 for(const record of records){
  if(!record)continue
  const i=record.indexOf('\t'),file=record.slice(i+1)
  const [mode,type,sha]=record.slice(0,i).split(' ')
  if(!/^100(644|755)$/.test(mode)||!file||/[\r\n]/.test(file)||denied.test(file)||
    (/^tests?\//.test(file)&&!/\.(?:ts|js|mjs|cjs|sh)$/.test(file)))throw Error('Unsupported public path: '+file)
  const id=tree?sha:type
  if(!items.has(id))items.set(id,new Set())
  items.get(id).add(file)
 }
}
walk()
if(process.argv.includes('--history')) {
 for(const rev of git('rev-list','--all').trim().split('\n').filter(Boolean))walk(rev)
}

if(!items.size)throw Error('No staged or tracked files')
const bytes=execute(['cat-file','--batch'],[...items.keys()].join('\n')+'\n')
let pos=0
for(const [id,names] of items){
 const end=bytes.indexOf(10,pos)
 const [oid,type,size]=bytes.toString('ascii',pos,end).split(' ')
 if(oid!==id||type!=='blob'||Number(size)>3*1024*1024)throw Error('Review object '+id)
 const buf=bytes.subarray(end+1,end+1+Number(size))
 pos=end+2+Number(size)
 for(const file of names){
  if(/^docs\/guide\/[\w-]+\.(png|webp)$/.test(file)){
    if(![0x89504e47,0x52494646].includes(buf.readUInt32BE())||/eXIf|EXIF|XMP |iTXt|tEXt|zTXt/.test(buf.toString('latin1')))throw Error('Unexpected guide image or metadata: '+file)
    continue
  }
  const body=buf.toString('utf8')
  if(buf.includes(0)||!buf.equals(Buffer.from(body)))throw Error('Unexpected binary: '+file)
  if(/-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{30,}|https?:\/\/[^/\s:@]+:[^/\s@]+@|[a-z]:[\\/]Users[\\/][^/\\\s]+[\\/]|\/home\/[\w.-]+\/|DIC_kw[A-Za-z0-9_-]{10,}/i.test(body)
    || (/^tests?\//.test(file)&&/[a-z0-9+/]{256,}={0,2}/i.test(body)))throw Error('Review sensitive or embedded content: '+file)
 }
}
if(process.argv.includes('--clean')&&git('status','--porcelain','--untracked-files=all'))throw Error('Unexpected worktree changes')
console.log(items.size,'unique Git blobs checked')
