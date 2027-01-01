import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrateLocal } from './local-db'
import { once } from 'node:events'
import { createServer } from 'node:net'

const command = process.argv.slice(2)
if (!command.length) throw new Error('Usage: bun scripts/with-preview.ts COMMAND [ARG...]')
const host = '127.0.0.1'
const socket = createServer().listen(0, host)
await once(socket, 'listening')
const addr = socket.address()
if (!addr || typeof addr === 'string') throw new Error('No free port for preview')
const baseURL = 'http://' + host + ':' + addr.port
socket.close()
await once(socket, 'close')
const state = await mkdtemp(join(tmpdir(), 'gitdiff-preview-'))
try {
  await migrateLocal(state)
  const preview = Bun.spawn(
    [
      'node',
      'node_modules/.bin/astro',
      'preview',
      '--host',
      host,
      '--port',
      String(addr.port),
      '--ignore-lock',
    ],
    {
      env: { ...process.env, GITDIFF_PREVIEW_STATE: state },
      stdout: 'ignore',
      stderr: 'inherit',
    },
  )
  try {
    const timeout = AbortSignal.timeout(20000)
    while (true) {
      if (preview.exitCode !== null)
        throw new Error('Astro preview exited before the site was ready. Run bun run build.')
      timeout.throwIfAborted()
      const response = await fetch(baseURL, { signal: timeout }).catch(() => undefined)
      if (response?.ok) break
      await Bun.sleep(100)
    }
    const run = Bun.spawn(command, {
      env: { ...process.env, BASE_URL: baseURL },
      stdio: ['inherit', 'inherit', 'inherit'],
    })
    process.exitCode = await run.exited
  } finally {
    preview.kill()
    await preview.exited
  }
} finally {
  await rm(state, { recursive: true, force: true })
}
