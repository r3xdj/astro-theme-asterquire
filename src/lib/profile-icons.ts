import { siPython, siC, siCplusplus, siLinux, siNeovim, siJavascript, siTypescript, siRust, siGo, siRuby, siPhp, siKotlin, siSwift, siDart, siLua, siR, siScala, siHaskell, siElixir, siGnu, siHtml5, siCss, siReact, siVuedotjs, siSvelte, siAstro, siNodedotjs, siDeno, siBun, siGit, siGithub, siDocker, siKubernetes, siPostgresql, siSqlite, siMongodb, siRedis, siNumpy, siPandas, siPytorch, siTensorflow, siFigma, siBlender, siInkscape, siKrita, siObsidian, siLatex, siMarkdown, siDebian, siUbuntu, siArchlinux, siVite, siTailwindcss, siAngular, siNextdotjs, siRaspberrypi, siArduino } from 'simple-icons'

export type Badge = string | { name: string; icon?: string; color?: string; image?: string; symbol?: string }
type Drawing = { hex: string; path?: string; outline?: boolean; symbol?: string }
export const presets = new Map<string, Drawing>()
for (const logo of [siPython, siC, siCplusplus, siLinux, siNeovim, siJavascript, siTypescript, siRust, siGo, siRuby, siPhp, siKotlin, siSwift, siDart, siLua, siR, siScala, siHaskell, siElixir, siGnu, siHtml5, siCss, siReact, siVuedotjs, siSvelte, siAstro, siNodedotjs, siDeno, siBun, siGit, siGithub, siDocker, siKubernetes, siPostgresql, siSqlite, siMongodb, siRedis, siNumpy, siPandas, siPytorch, siTensorflow, siFigma, siBlender, siInkscape, siKrita, siObsidian, siLatex, siMarkdown, siDebian, siUbuntu, siArchlinux, siVite, siTailwindcss, siAngular, siNextdotjs, siRaspberrypi, siArduino]) presets.set(logo.title, logo)
presets.set('CTF', { hex:'BE4B64', path:'M5 2a1 1 0 0 0-1 1v18a1 1 0 0 0 2 0v-6h5.5l.5 2h8V5h-6l-.5-2H6a1 1 0 0 0-1-1z' })
export const tools = [...presets.keys()]
const topics = {
  Mathematics:'∑', Physics:'⚛', Chemistry:'⚗', Biology:'🧬', Astronomy:'✧', Ecology:'🌱',
  Statistics:'σ', Geometry:'△', Economics:'↗', Linguistics:'語', History:'⌛', Music:'♫',
  Literature:'✒', Photography:'📷', Illustration:'✎', Design:'◈', Architecture:'⌂',
  Education:'🎓', Translation:'訳', Writing:'✍', Robotics:'⚙', 'Machine Learning':'✦',
  'Data Science':'▥', 'Software Engineering':'⚒', 'Web Development':'◎', 'Game Development':'🎮',
  Electronics:'⚡', Accessibility:'♿', 'Open Source':'⑂', Geography:'🌐', Philosophy:'φ',
}
Object.entries(topics).forEach(([name,symbol], i) => presets.set(name, {
  symbol, hex:['487ea3','8973c5','ac6464','438570','bd7a44'][i%5]
}))
export const domains = [...presets.keys()].slice(tools.length)

// Only the project validator and explicit icon references need the full
// set of historical keys. Never offer these additional drawings in a picker.
export const catalog = new Map(presets)
catalog.set('Cryptography', {hex:'8474c0', outline:true, path:'M14 9a4 4 0 1 0-3.5 4L7 16.5V20h3.5l1.5-1.5V17h1.5l2.2-2.2A4 4 0 0 0 14 9zM11 9h.01'})
catalog.set('AI Safety', {hex:'4b9c8b', outline:true, path:'M12 3l7 3v5c0 4.3-2.8 7.4-7 10-4.2-2.6-7-5.7-7-10V6l7-3zm-3 9 2 2 4-4'})
catalog.set('Algebra', {hex:'ba8455', outline:true, path:'M7 5h10v10H7zM4 9v10h10M7 5 4 9m13 6-3 4M12 8v4m-2-2h4'})

// A plain string can be a saved preset from an earlier release. New custom
// entries use { name }, which only matches the current list of presets.
export function editableBadge(value: Badge): Exclude<Badge, string> {
  if (typeof value !== 'string') return value
  return catalog.has(value) && !presets.has(value) ? { name:value, icon:value } : { name:value }
}
export function describeBadge(value: Badge) {
  const data = editableBadge(value)
  const icon = data.icon ? catalog.get(data.icon) : presets.get(data.name)
  return { name:data.name, color:data.color || '#' + (icon?.hex || '6874bb'),
    path: data.symbol || data.image ? undefined : icon?.path, outline:!!icon?.outline,
    symbol:data.symbol || icon?.symbol || Array.from(data.name)[0], image:data.image }
}
