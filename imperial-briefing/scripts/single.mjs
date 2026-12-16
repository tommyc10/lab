// Folds dist-single/ into one HTML file that opens by double-click, with no server.
import { readFileSync, writeFileSync } from 'node:fs'

const dir = 'dist-single/'
const read = (f) => readFileSync(dir + f, 'utf8')
let html = read('index.html')

const icon = `data:image/svg+xml;base64,${Buffer.from(read('icon.svg')).toString('base64')}`
html = html.replace(/href="\.\/icon\.svg"/, `href="${icon}"`)

html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, f) => `<style>${read(f)}</style>`)
// The script goes at the end of <body> so the root exists; "</script" inside it is escaped.
let js = ''
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>\s*/, (_, f) => { js = read(f); return '' })
if (!js || /<link rel="stylesheet"|src="\.\//.test(html)) throw new Error('dist-single has a file this script does not inline')
html = html.replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script>\n</body>`)

writeFileSync('imperial-briefing.html', html)
console.log(`imperial-briefing.html  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`)
