import { deployment } from '../src/config/deployment'

export async function migrateLocal(state?: string) {
  const { database } = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
  const flags = state ? ['--persist-to', state] : []
  const run = Bun.spawn(
    ['bunx', 'cf', 'd1', 'migrations', 'apply', database, '--local', ...flags],
    {
      stdio: ['ignore', 'inherit', 'inherit'],
    },
  )
  if ((await run.exited) !== 0) throw new Error('Local migrations failed.')
}

if (import.meta.main) await migrateLocal()
