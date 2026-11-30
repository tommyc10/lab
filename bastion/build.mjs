// Builds bastion.html: the showcase as one file that opens anywhere, no server needed.
// It inlines bastion.css (fonts as data URIs) and bastion.js into showcase/template.html.
// Run it after changing any of those three:  node build.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url))

const font = (file) => `url(data:font/woff2;base64,${read(`fonts/${file}`).toString('base64')})`
const css = read('bastion.css')
  .toString()
  .replace("url('fonts/geist.woff2')", font('geist.woff2'))
  .replace("url('fonts/geist-mono.woff2')", font('geist-mono.woff2'))
const js = read('bastion.js').toString()

if (css.includes('</style') || js.includes('</script')) throw new Error('CSS or JS would close its own tag')

const html = read('showcase/template.html')
  .toString()
  .replace('/*@@BASTION_CSS@@*/', () => css)
  .replace('/*@@BASTION_JS@@*/', () => js)

writeFileSync(new URL('bastion.html', import.meta.url), html)
console.log(`bastion.html: ${(html.length / 1024).toFixed(0)} KB`)
