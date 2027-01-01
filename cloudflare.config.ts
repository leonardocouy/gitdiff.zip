import { bindings, defineConfig } from 'cf/config'
import { deployment } from './src/config/deployment.ts'

const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
export default defineConfig({
  worker: {
    name: target.worker,
    compatibilityDate: '2026-12-17',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    workersDev: !target.production,
    domains: target.domain ? [target.domain] : undefined,
    compatibilityFlags: ['nodejs_compat'],
    env: {
      ...(target.deployed ? { POSTHOG_PROJECT_TOKEN: bindings.secret() } : {}),
      ...(target.deployed || process.env.OPENROUTER_API_KEY
        ? { OPENROUTER_API_KEY: bindings.secret() }
        : {}),
      RECAPS: bindings.d1({
        id: target.database,
      }),
      PUBLISH_LIMIT: bindings.rateLimit({
        namespace: target.production ? '87047' : '87048',
        simple: { limit: 10, period: 60 },
      }),
      DIRECTOR_LIMIT: bindings.rateLimit({
        namespace: target.production ? '87045' : '87046',
        simple: { limit: 8, period: 60 },
      }),
      EVENT_LIMIT: bindings.rateLimit({
        namespace: target.production ? '87043' : '87044',
        simple: { limit: 100, period: 60 },
      }),
      CALENDAR_LIMIT: bindings.rateLimit({
        namespace: target.production ? '87041' : '87042',
        simple: { limit: 20, period: 60 },
      }),
    },
  },
})
