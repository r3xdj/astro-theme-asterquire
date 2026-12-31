import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { assetRoot, devBuild, projectRoot, sourceRoot } from '../src/lib/content-paths.mjs'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const formats = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.png': 'png', '.avif': 'heif' }

// Only work on the generated copy. Static website packs can depend on exact
// bytes, dimensions and sprite coordinates, so leave all source/public alone.
function* photos(folder = '') {
  for (const item of fs.readdirSync(path.join(assetRoot, folder), { withFileTypes: true })) {
    const target = folder ? folder + '/' + item.name : item.name
    if (
      item.name.startsWith('.') ||
      item.isSymbolicLink() ||
      target === '_locked' ||
      fs.existsSync(path.join(sourceRoot, 'public', target))
    )
      continue
    if (item.isDirectory()) yield* photos(target)
    else if (item.isFile() && formats[path.extname(item.name).toLowerCase()]) yield target
  }
}

// libvips may decode only the first APNG frame. Check chunks before decoding.
function animatedPng(bytes) {
  for (let p = 8; p + 12 <= bytes.length; p += bytes.readUInt32BE(p) + 12) {
    const type = bytes.toString('ascii', p + 4, p + 8)
    if (type === 'acTL') return true
    if (type === 'IDAT' || type === 'IEND') return false
  }
  return false
}

async function encode(sharp, input, ext, quality, maxWidth) {
  if (ext === '.png' && animatedPng(input)) return
  const image = sharp(input, { limitInputPixels: 64000000, failOn: 'warning' })
  const meta = await image.metadata()
  if (meta.format !== formats[ext] || (meta.pages ?? 1) > 1 || meta.depth !== 'uchar') return
  if (ext === '.avif' && meta.compression !== 'av1') return
  // Keep the type, transparency and original URL. Text-heavy PNG screenshots
  // use lossless compression; quality is for photographic codecs only.
  image.autoOrient().resize({ width: maxWidth, withoutEnlargement: true })
  if (ext === '.png') image.png({ compressionLevel: 9, adaptiveFiltering: true })
  else if (ext === '.webp') image.webp({ quality })
  else if (ext === '.avif') image.avif({ quality })
  else image.jpeg({ quality, mozjpeg: true })
  const output = await image.toBuffer()
  if (output.length < input.length) return output
}

export async function optimizePublishedImages() {
  if (devBuild) return
  const settings = path.join(projectRoot, 'src/lib/appearance.json')
  const manifest = path.join(projectRoot, '.astro/blog-build-images.json')
  fs.rmSync(manifest, { force: true })
  if (!fs.existsSync(settings)) return
  const raw = fs.readFileSync(settings)
  const policy = JSON.parse(raw.toString('utf8')).images
  if (policy?.enabled !== true) return
  const { quality = 82, maxWidth = 2400 } = policy
  if (
    !Number.isInteger(quality) ||
    quality < 1 ||
    quality > 100 ||
    !Number.isInteger(maxWidth) ||
    maxWidth < 320 ||
    maxWidth > 8192
  ) {
    throw Error('src/lib/appearance.json 的圖片品質需為 1–100、寬度需為 320–8192 的整數。')
  }
  const { default: sharp } = await import('sharp')
  const records = []
  let saved = 0
  const queue = photos()
  async function worker() {
    for (const target of queue) {
      const file = path.join(assetRoot, target)
      const input = fs.readFileSync(file)
      let output
      try {
        output = await encode(sharp, input, path.extname(file).toLowerCase(), quality, maxWidth)
      } catch {
        console.warn('無法壓縮，保留原圖 · ' + target)
      }
      if (!output) continue
      fs.writeFileSync(file, output)
      saved += input.length - output.length
      records.push({ target, before: digest(input), after: digest(output) })
    }
  }
  await Promise.all([worker(), worker()])
  // Studio verifies both hashes against its own snapshot and dist. Never put
  // this build artefact inside the public tree.
  records.sort((a, b) => a.target.localeCompare(b.target))
  fs.mkdirSync(path.dirname(manifest), { recursive: true })
  fs.writeFileSync(manifest, JSON.stringify({ settings: digest(raw), records }))
  console.log(
    '發布壓縮完成 · ' + records.length + ' 張 · 節省 ' + (saved / 1048576).toFixed(2) + ' MiB',
  )
}
