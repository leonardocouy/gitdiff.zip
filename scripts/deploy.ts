import { deployment } from '../src/config/deployment'
import project from '../posthog.json' with { type: 'json' }

const { DEPLOY_TARGET, SITE_URL, POSTHOG_PROJECT_TOKEN, OPENROUTER_API_KEY } = process.env
const target = deployment(DEPLOY_TARGET, SITE_URL)
const args = process.argv.slice(2)
const versionOnly = args.includes('--version-only')
if (
  !target.deployed ||
  (versionOnly && args.includes('--from-hog')) ||
  args.some((arg) => !['--publish', '--from-hog', '--version-only'].includes(arg))
)
  throw new Error(
    'Set DEPLOY_TARGET and SITE_URL. Usage: bun run deploy [--from-hog | --version-only] [--publish]',
  )
const output = '.cloudflare/output/v1/workers/default/'
const manifest = await Bun.file(output + 'worker.config.json').json()
const html = await Bun.file(output + 'assets/index.html').text()
if (
  manifest.name !== target.worker ||
  manifest.workersDev !== !target.production ||
  manifest.domains?.[0] !== target.domain ||
  manifest.domains?.length > 1 ||
  manifest.env.RECAPS?.id !== target.database ||
  manifest.env.PUBLISH_LIMIT?.type !== 'rate-limit' ||
  manifest.env.POSTHOG_PROJECT_TOKEN?.type !== 'secret' ||
  manifest.env.OPENROUTER_API_KEY?.type !== 'secret' ||
  !html.includes('rel="canonical" href="' + target.origin + '/"') ||
  html.includes('name="robots" content="noindex') === target.production
)
  throw new Error(
    'Build output does not match this deployment. Rebuild with the intended settings.',
  )

function tokenFromHog() {
  const result = Bun.spawnSync(['hog', '--no-telemetry', 'api', 'call', 'project-get'])
  if (!result.success) throw new Error('Check hog setup status before deploying.')
  const info = JSON.parse(result.stdout.toString())
  if (info.id !== project.projectId || info.api_host !== 'https://us.i.posthog.com')
    throw new Error('Unexpected PostHog project or region.')
  return info.api_token as string | undefined
}
const revision = Bun.spawnSync(['git', 'rev-parse', '--short', 'HEAD']).stdout.toString().trim()
const flags = ['--prebuilt', '--message', 'Git revision ' + revision]
if (!args.includes('--publish')) flags.push('--dry-run')
console.log('Deploy target', target.worker, target.origin, revision)

// A version upload inherits the existing Worker’s secrets and leaves its routes unchanged.
const command = versionOnly ? ['workers', 'versions', 'create'] : ['deploy']
const env = { ...process.env }
if (!versionOnly) {
  if (!OPENROUTER_API_KEY) throw new Error('Supply OPENROUTER_API_KEY to deploy the director.')
  const token = args.includes('--from-hog') ? tokenFromHog() : POSTHOG_PROJECT_TOKEN
  if (!token) throw new Error('Supply POSTHOG_PROJECT_TOKEN or use --from-hog.')
  env.GITDIFF_INGEST_KEY = token
  env.GITDIFF_DIRECTOR_KEY = OPENROUTER_API_KEY
  flags.push('--secrets-file', 'scripts/worker-secrets.env')
}
const run = Bun.spawn(['bunx', 'cf', ...command, ...flags], {
  env,
  stdio: ['ignore', 'inherit', 'inherit'],
})
process.exitCode = await run.exited
