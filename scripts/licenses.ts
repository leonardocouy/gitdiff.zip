import { site } from '../src/config/site'

const notices = [
  site.name + ' credits',
  '',
  'Application source code',
  '',
  (await Bun.file('LICENSE').text()).trim(),
  '',
  'Audio and third-party notices',
  '',
  'All eight scores are original compositions synthesized for ' +
    site.name +
    '. The Skyline mix and the separate effects track feature an arrangement of click, click-soft, whoosh-short, typing, pop, ping, impact-bass-1 and chime effects from Pixabay. It was mixed for this film. The original sound files are not included.',
  'https://pixabay.com/service/license-summary/',
  '',
  'The example calendar is synthetic. GitHub is a trademark of its owner. This independent project is not affiliated with GitHub.',
  '',
  'Link previews use @cf-wasm/resvg and @resvg/resvg-wasm under MPL 2.0. Their source is available at https://github.com/cf-wasm/cf-wasm and https://github.com/thx/resvg-js.',
  'Mediabunny source code is available under MPL 2.0 at https://github.com/Vanilagy/mediabunny.',
]
for (const name of ['@primer/octicons', 'client-zip', 'mediabunny', 'posthog-node']) {
  const dir = 'node_modules/' + name + '/'
  const { version } = await Bun.file(dir + 'package.json').json()
  notices.push(
    '',
    name + ' ' + version,
    '',
    (await Bun.file(dir + (name === 'client-zip' ? 'LICENSE.txt' : 'LICENSE')).text()).trim(),
  )
}
for (const family of ['intertight', 'ibmplexmono']) {
  notices.push(
    '',
    family === 'intertight' ? 'Inter Tight' : 'IBM Plex Mono',
    '',
    (await Bun.file('src/assets/fonts/' + family + '.txt').text()).trim().replaceAll('\r', ''),
  )
}
await Bun.write('public/licenses.txt', notices.join('\n').replace(/[ \t]+$/gm, '') + '\n')
