import fs from 'node:fs'
import path from 'node:path'
import { root as home, json, hash, read, save, checked, release, lockFile, settings, compatible, coreOnly, coreList } from './installer.mjs'

// Use a trusted newer starter to upgrade a site whose own installer predates that release.
const args = process.argv.slice(2)
const flag = args.indexOf('--site')
const root = flag === -1 ? home : (flag === args.length - 2 && args[flag + 1] ? fs.realpathSync(args[flag + 1]) : null)
const [command, checkout] = flag === -1 ? args : args.slice(0, flag)
const backupFile = '.asterquire-backups/previous.json'
const digest = body => body == null ? null : hash(body)
const validate = name => name === lockFile ? name : coreOnly(name)

// Check metadata before verify, plan and rollback. A missing lock entry must
// never let the updater treat an installed core file as an unowned addition.
function checkLock(lock, before) {
  const pkg = JSON.parse(before('package.json'))
  compatible(pkg?.asterquire)
  const files = lock?.files
  if (lock?.format !== pkg.asterquire.format || lock.version !== pkg.asterquire.version ||
      pkg.version !== lock.version || !files || typeof files !== 'object' ||
      (lock.commit !== null && !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(lock.commit)) ||
      Object.values(files).some(value => typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value))) {
    throw Error('Review theme.lock.json, the site format and the theme version.')
  }
  const names = coreList(Object.keys(files))
  const body = before('theme.files.json')
  // Edited core lists are reported as ordinary conflicts by plan.
  if (digest(body) === files['theme.files.json']) {
    const list = coreList(JSON.parse(body))
    if (names.length !== list.length || list.some(name => !Object.hasOwn(files,name)))
      throw Error('theme.lock.json does not match theme.files.json.')
  }
}

function restore(backup) {
  if (!backup || !backup[lockFile]) throw Error('No rollback point.')
  const previous = JSON.parse(backup[lockFile].before)
  checkLock(previous, name => Object.hasOwn(backup,name) ? backup[name].before : read(root,name))
  for (const [name,{before,after}] of Object.entries(backup)) {
    if (name !== lockFile && digest(before) !== (previous.files[name] ?? null))
      throw Error('Rollback contents do not match the previous lock: ' + name)
    const found = digest(read(root,validate(name)))
    if (found !== after && found !== digest(before)) throw Error('Edited since update: ' + name)
  }
  for (const [name,{before}] of Object.entries(backup)) save(root,name,before)
  return {version:previous.version, commit:previous.commit}
}

function update() {
  const expected = ['plan', 'apply'].includes(command) ? 2 : 1
  if (!root || (flag === -1 ? args.length : flag) !== expected || checkout === '--site') {
    throw Error('Usage: theme.mjs plan|apply <checkout> [--site <site>] or verify|rollback [--site <site>]')
  }
  if (flag !== -1 && !fs.existsSync(checked(root,lockFile))) throw Error('Choose an installed Asterquire site.')
  if (command === 'rollback') return restore(JSON.parse(read(root,backupFile)))
  const current = JSON.parse(read(root,lockFile))
  if (!current) throw Error('Use a site created from the starter to manage theme versions.')
  checkLock(current, name => read(root,name))
  const conflicts = Object.entries(current.files)
    .filter(([name,expected]) => digest(read(root,coreOnly(name))) !== expected).map(([name]) => name)
  if (command === 'verify') {
    if (conflicts.length) throw Error('Core files have changed: ' + conflicts.join(', '))
    return {version:current.version,commit:current.commit,verified:Object.keys(current.files).length}
  }
  if (!['plan','apply'].includes(command) || !checkout) throw Error('Usage: theme.mjs plan|apply <checkout> or verify|rollback')
  const dir = fs.realpathSync(checkout)
  if (fs.existsSync(checked(dir,lockFile))) throw Error('Choose the original Theme starter.')
  const { lock:next, files } = release(dir)
  const added = [...files.keys()].filter(name => !Object.hasOwn(current.files,name))
  const removed = Object.keys(current.files).filter(name => !files.has(name))
  const changed = [...files.keys()].filter(name => Object.hasOwn(current.files,name) && current.files[name] !== next.files[name])
  conflicts.push(...added.filter(name => read(root,name) !== null))
  const plan = {
    from:current.version,to:next.version,commit:next.commit,added,removed,changed,conflicts,
    settings: settings.filter(name => current.defaults?.[name] !== next.defaults[name]),
  }
  if (command === 'plan') return plan
  if (conflicts.length) throw Error('Resolve local changes before applying: ' + conflicts.join(', '))
  if (json(next) === json(current)) return plan
  const edits = new Map([...added,...changed,...removed].map(name => [name,files.get(name) ?? null]))
  edits.set(lockFile,json(next))
  const backup = Object.fromEntries([...edits].map(([name,body]) => [name, {before:read(root,name),after:digest(body)}]))
  save(root,backupFile,json(backup))
  try {
    for (const [name,body] of edits) {
      if (digest(read(root,name)) !== digest(backup[name].before)) throw Error('Concurrent edit: ' + name)
      save(root,name,body)
    }
  } catch (error) {
    restore(backup)
    throw error
  }
  return plan
}

try { console.log(json(update())) }
catch (error) { console.error(error.message); process.exitCode = 1 }
