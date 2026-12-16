import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { build } = require('../node_modules/.pnpm/node_modules/esbuild')

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const plugin = path.resolve(project, '..', 'dsh-sprout-storybook')

const cssFiles = [
  path.join('src', 'styles', 'base.css'),
  path.join('src', 'styles', 'home.css'),
  path.join('src', 'styles.css'),
  path.join('src', 'styles', 'reader.css'),
  path.join('src', 'styles', 'overlays.css'),
]
const css = cssFiles.map((file) => readFileSync(path.join(project, file), 'utf8')).join('\n')

const result = await build({
  stdin: {
    contents: `
      import { createRoot } from 'react-dom/client'
      import App from './src/App.jsx'
      createRoot(document.getElementById('root')).render(<App />)
    `,
    resolveDir: project,
    sourcefile: 'dsh-standalone.jsx',
    loader: 'jsx',
  },
  bundle: true,
  write: false,
  outfile: 'sprout.js',
  format: 'iife',
  platform: 'browser',
  target: ['chrome110'],
  jsx: 'automatic',
  minify: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
})

const js = result.outputFiles.find((file) => file.path.endsWith('.js'))?.text
if (!js) throw new Error('esbuild did not produce a JavaScript bundle')

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>小芽绘本工坊</title>
<script>window.__SPROUT_DSH_API__ = location.origin + '/sprout-storybook'; window.__SPROUT_HOST_LIBRARY__ = location.protocol !== 'file:'</script>
<style>${css.replaceAll('</style', '<\\/style')}</style>
</head>
<body>
<div id="root"></div>
<script>${js.replaceAll('</script', '<\\/script')}</script>
</body>
</html>`

writeFileSync(path.join(plugin, 'app.html'), html)
const template = readFileSync(path.join(plugin, 'client.template.js'), 'utf8')
writeFileSync(
  path.join(plugin, 'client.js'),
  template.replace('__APP_HTML__', JSON.stringify(html)),
)

console.log(`built app.html (${Math.round(html.length / 1024)} KB) and client.js`)
