// Empaqueta la misma compilación de Vite para abrirla con doble clic.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const read = filename => readFileSync(filename, 'utf8')
const uri = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64')
const dist = resolve('dist')
let html = read(resolve(dist, 'index.html'))
const script = /<script [^>]*src="([^"]+\.js)"[^>]*><\/script>/
const style = /<link [^>]*href="([^"]+\.css)"[^>]*>/
const jsPath = resolve(dist, html.match(script)[1])
const cssPath = resolve(dist, html.match(style)[1])
const css = read(cssPath).replace(/url\(["']?([^"')]+\.(woff2|svg))["']?\)/g, (_, file, ext) =>
  'url("' + uri(resolve(dirname(cssPath), file), ext === 'svg' ? 'image/svg+xml' : 'font/woff2') + '")')
let js = read(jsPath)
for (const name of ['aula.svg', 'libros.svg']) {
  const embedded = uri(resolve(dist, name), 'image/svg+xml')
  js = js.replaceAll('./' + name, embedded)
  html = html.replaceAll('./' + name, embedded)
}
const licenses = ['react', 'react-dom', 'scheduler', 'lucide-react', 'tailwindcss', '@fontsource-variable/dm-sans']
  .map(pkg => pkg + '\n' + read('node_modules/' + pkg + '/LICENSE')).join('\n\n')
html = html.replace(style, () => '<style>' + css + '</style>')
  .replace(script, () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
html += '\n<!--\n' + licenses.replaceAll('--', '–') + '\n-->\n'
writeFileSync('Aula-Ascenso.html', html)
console.log('Listo para abrir con un navegador · Aula-Ascenso.html')
