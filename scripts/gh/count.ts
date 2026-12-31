import { families, type Family } from '../../src/calendar/evidence'
export function repairKind(title: string) {
  const kind = /(?:^|[^a-z0-9_-])(fix|hotfix)(?:\([^()\r\n]+\))?!?:\s*\S/i
    .exec(title.trim())?.[1]
    ?.toLowerCase()
  return kind === 'fix' || kind === 'hotfix' ? kind : null
}
const extensions: Record<Family, string> = {
  ts: 'ts tsx mts cts',
  js: 'js jsx mjs cjs',
  python: 'py pyi',
  go: 'go',
  rust: 'rs',
  ex: 'ex exs',
  rb: 'rb',
  java: 'java',
  kt: 'kt kts',
  swift: 'swift',
  php: 'php',
  dart: 'dart',
  sh: 'sh bash zsh',
  css: 'css',
  html: 'html htm',
  sql: 'sql',
  vue: 'vue',
  astro: 'astro',
  svelte: 'svelte',
  cs: 'cs',
  cpp: 'cc cpp cxx hpp hxx',
  c: 'c',
  lua: 'lua',
  scala: 'scala sc',
  r: 'r R',
  pl: 'pl pm',
  hs: 'hs',
  erl: 'erl hrl',
  tf: 'tf hcl',
  zig: 'zig',
  clj: 'clj cljs cljc',
  fs: 'fs fsi fsx',
  sol: 'sol',
  ps: 'ps1 psm1',
  jl: 'jl',
  sass: 'sass',
  scss: 'scss',
  ocaml: 'ml mli',
  groovy: 'groovy',
}
const byExtension = new Map<string, Family>()
for (const family of families)
  for (const ext of extensions[family].split(' ')) byExtension.set(ext, family)

const excluded = new Set([
  'node_modules',
  'vendor',
  'dist',
  'build',
  'generated',
  '.next',
  'coverage',
  '.venv',
  'target',
  '__generated__',
  'third_party',
])
export function familiesFor(files: { path: string; changeType: string }[], primary: string | null) {
  const hits = new Set<Family>()
  for (const f of files) {
    if (!['ADDED', 'MODIFIED'].includes(f.changeType)) continue
    const parts = f.path.split('/')
    const name = parts.pop()!
    if (parts.some((p) => excluded.has(p)) || /\.(?:min|generated)\./.test(name)) continue
    const dot = name.lastIndexOf('.')
    if (dot <= 0) continue
    const family = byExtension.get(name.slice(dot + 1))
    if (family && (family !== 'rust' || primary === 'Rust')) hits.add(family)
  }
  return hits
}
