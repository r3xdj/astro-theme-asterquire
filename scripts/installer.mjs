import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

export const root = path.resolve(import.meta.dirname, '..')
export const lockFile = 'theme.lock.json'
export const json = value => JSON.stringify(value, null, 2) + '\n'
export const hash = body => createHash('sha256').update(body.replaceAll('\r\n','\n')).digest('hex')
export const settings = [
  'src/lib/site.json', 'src/lib/appearance.json', 'src/lib/services.json',
  'src/lib/presentation.json', 'src/lib/navigation.json', 'src/lib/page-intros.json',
  'src/lib/category-settings.mjs', 'assets/custom.css',
]

export function checked(dir, name) {
  if (!/^[A-Za-z0-9._/[\]-]+$/.test(name) || name.startsWith('/') ||
    name.split('/').some(part => !part || part.endsWith('.') || /^\.git$/i.test(part))) {
    throw Error('Invalid path: ' + name)
  }
  let file = dir
  for (const part of name.split('/')) {
    file = path.join(file, part)
    if (fs.lstatSync(file, {throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Unexpected link: ' + name)
  }
  return file
}
export function read(dir, name) {
  const file = checked(dir, name)
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : null
}
export function save(dir, name, body) {
  const file = checked(dir, name)
  fs.mkdirSync(path.dirname(file), {recursive:true})
  if (body === null) {
    if (fs.existsSync(file)) fs.unlinkSync(file)
    return
  }
  const temp = file + '.' + process.pid + '.tmp'
  fs.writeFileSync(temp, body, {flag:'wx'})
  try { fs.renameSync(temp, file) } catch (error) {
    fs.unlinkSync(temp)
    throw error
  }
}

const core = /^(?:src\/(?:lib|pages|layouts|components)\/.+\.(?:mjs|json|ts|astro|css)|src\/(?:content\.config|middleware)\.ts|scripts\/(?:[\w-]+\.mjs|domutils-compat\/(?:index\.js|package\.json))|assets\/[\w-]+\.(?:css|svg|js)|package(?:-lock)?\.json|theme\.files\.json|tsconfig\.json|astro\.config\.mjs|\.node-version|\.npmrc|LICENSE|CREDITS\.md)$/
export function coreOnly(name) {
  if (!core.test(name) || settings.some(setting => setting.toLowerCase() === name.toLowerCase())) throw Error('Not a theme file: ' + name)
  return name
}
export function compatible(info) {
  if (info?.theme !== 1 || info?.format !== 1 || !Array.isArray(info?.capabilities) ||
      !info.capabilities.includes('theme-updates') || typeof info.version !== 'string' ||
      !/^0\.[123]\.(?:0|[1-9]\d*)(?:-[a-z0-9-]+(?:\.[a-z0-9-]+)*)?$/.test(info.version)) throw Error('Incompatible Asterquire version or site format')
}

function revision(dir, files) {
  if (!fs.existsSync(path.join(dir,'.git'))) return null
  const git = (...args) => execFileSync('git', args, {cwd:dir, encoding:'utf8', stdio:['ignore','pipe','pipe'], windowsHide:true}).trim()
  let head
  try { head = git('rev-parse','--verify','HEAD') } catch { return null }
  const tracked = new Set(git('ls-files').split('\n'))
  if (files.some(file => !tracked.has(file)) || git('--literal-pathspecs','diff','--name-only','HEAD','--',...files)) return null
  return head
}

export function coreList(list) {
  const required = ['scripts/theme.mjs','scripts/installer.mjs','src/components/HomePage.astro',
    'package.json','package-lock.json','theme.files.json']
  if (!Array.isArray(list) || !required.every(name => list.includes(name)) ||
      new Set(list.map(name => coreOnly(name).toLowerCase())).size !== list.length) {
    throw Error('Incomplete or duplicate theme files.')
  }
  return list
}

// Generate from an explicit list. Never traverse a customer's content or copy Git metadata.
export function release(dir) {
  const list = coreList(JSON.parse(read(dir,'theme.files.json')))
  const pkg = JSON.parse(read(dir, 'package.json'))
  compatible(pkg?.asterquire)
  const packages = JSON.parse(read(dir,'package-lock.json'))
  if (pkg.name !== 'astro-theme-asterquire' || pkg.asterquire.version !== pkg.version ||
    packages?.version !== pkg.version || packages?.packages?.['']?.version !== pkg.version) {
    throw Error('Select a complete Asterquire Theme checkout.')
  }
  const files = new Map()
  for (const name of list) {
    let body = read(dir, name)
    if (body === null) throw Error('Missing theme file: ' + name)
    if (name === 'package.json') {
      // Keep a site's commands independent of the template repository and its development tools.
      pkg.scripts = Object.fromEntries(['build','check','dev','preview','theme','g','generate'].map(key => [key,pkg.scripts[key]]))
      pkg.scripts.test = 'node scripts/theme.mjs verify'
      pkg.private = true
      body = json(pkg)
    }
    files.set(name,body)
  }
  const defaults = Object.fromEntries(settings.map(name => [name, hash(read(dir,name))]))
  const lock = {
    repository:'https://github.com/r3xdj/astro-theme-asterquire',
    commit: revision(dir, [...list,...settings]), version: pkg.version, format: pkg.asterquire.format,
    defaults, files:Object.fromEntries(Array.from(files, ([name, body]) => [name,hash(body)])),
  }
  return { lock, files }
}
