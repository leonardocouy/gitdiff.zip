import cloudflare from '@astrojs/cloudflare'
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'
import { deployment } from './src/config/deployment'

const target = deployment(process.env.DEPLOY_TARGET, process.env.SITE_URL)

export default defineConfig({
  site: target.origin,
  session: false,
  trailingSlash: 'never',
  adapter: cloudflare({ imageService: 'compile' }),
  integrations: [sitemap()],
  build: { inlineStylesheets: 'always' },
  vite: { define: { 'import.meta.env.INDEXABLE': JSON.stringify(target.indexable) } },
})
