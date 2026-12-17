import { bindings, defineConfig } from 'cf/config'
import { deployment } from './src/config/deployment.ts'

const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)
export default defineConfig({
  worker: {
    name: target.worker,
    compatibilityDate: '2026-12-17',
    entrypoint: '@astrojs/cloudflare/entrypoints/server',
    workersDev: true,
    env: {
      CALENDAR_LIMIT: bindings.rateLimit({
        namespace: target.indexable ? '87041' : '87042',
        simple: { limit: 20, period: 60 },
      }),
    },
  },
})
