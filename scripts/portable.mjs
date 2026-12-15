import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const read = filename => readFileSync(filename, 'utf8')
const uri = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64')
const dist = resolve('dist-portable')
let html = read(resolve(dist, 'index.html'))
const script = /<script [^>]*src="([^"]+\.js)"[^>]*><\/script>/
const style = /<link [^>]*href="([^"]+\.css)"[^>]*>/
const jsPath = resolve(dist, html.match(script)[1])
const cssPath = resolve(dist, html.match(style)[1])
const css = read(cssPath).replace(/url\(["']?([^"')]+\.(woff2|svg))["']?\)/g, (_, file, ext) =>
  'url("' + uri(resolve(dirname(cssPath), file), ext === 'svg' ? 'image/svg+xml' : 'font/woff2') + '")')
const files = {}
const types = { webp: 'image/webp', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' }
for (const name of readdirSync('public', { recursive: true })) {
  const mime = types[name.split('.').at(-1).toLowerCase()]
  if (mime) files['./' + name.replaceAll('\\','/')] = uri(resolve(dist,name), mime)
}
html = html.replaceAll('./aula.svg', files['./aula.svg'])
const js = 'window.__AULA_ASSETS__=' + JSON.stringify(files) + ';\n' + read(jsPath)
const licenses = ['react', 'react-dom', 'scheduler', 'lucide-react', 'tailwindcss', '@fontsource-variable/dm-sans', '@fontsource-variable/fraunces']
  .map(pkg => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE')).join('\n\n')
html = html.replace(style, () => '<style>' + css + '</style>')
  .replace(script, () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
html += '\n<!--\n' + licenses.replaceAll('--', '–') + '\n-->\n'
writeFileSync('Aula-Ascenso.html', html)
console.log('Listo para abrir con un navegador · Aula-Ascenso.html')
