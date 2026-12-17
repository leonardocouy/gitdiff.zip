import { site } from '../src/config/site'

const notices = [
  site.name + ' credits',
  '',
  'All six scores are original compositions synthesized for RetroGH. The Skyline mix and the separate effects track feature an arrangement of click, click-soft, whoosh-short, typing, pop, ping, impact-bass-1 and chime effects from Pixabay. It was mixed for this film. The original sound files are not included.',
  'https://pixabay.com/service/license-summary/',
  '',
  'The example calendar is synthetic. GitHub is a trademark of its owner. This independent project is not affiliated with GitHub.',
  '',
  'Mediabunny source code is available under MPL 2.0 at https://github.com/Vanilagy/mediabunny.',
]
for (const name of [
  '@primer/octicons',
  '@fontsource-variable/inter',
  '@fontsource-variable/fraunces',
  '@fontsource-variable/oswald',
  '@fontsource/silkscreen',
  '@fontsource/jetbrains-mono',
  'mediabunny',
  'posthog-node',
]) {
  const dir = 'node_modules/' + name + '/'
  const { version } = await Bun.file(dir + 'package.json').json()
  notices.push('', name + ' ' + version, '', (await Bun.file(dir + 'LICENSE').text()).trim())
}
await Bun.write('public/licenses.txt', notices.join('\n').replace(/[ \t]+$/gm, '') + '\n')
