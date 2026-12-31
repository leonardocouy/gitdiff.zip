import { execFileSync } from 'node:child_process'
import icons from '@primer/octicons'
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
  build: { format: 'file', inlineStylesheets: 'always' },
  vite: {
    plugins: [
      {
        name: 'gitdiff-collector',
        resolveId(id) {
          if (id === 'virtual:gitdiff-collector') return '\0' + id
        },
        load(id) {
          if (id !== '\0virtual:gitdiff-collector') return
          const code = execFileSync('bun', ['build', 'scripts/gh/main.ts', '--target=bun'], {
            encoding: 'utf8',
          })
          return 'export default ' + JSON.stringify(code)
        },
      },
    ],
    define: {
      'import.meta.env.BRANCH_PATH': JSON.stringify(
        icons['git-branch'].heights[16]!.path.split('"')[1],
      ),
      'import.meta.env.INDEXABLE': JSON.stringify(target.indexable),
      'import.meta.env.DEPLOYED': JSON.stringify(target.deployed),
      'import.meta.env.PRODUCTION': JSON.stringify(target.production),
    },
  },
})
