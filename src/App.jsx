import { Component, lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Header } from './components/Controls'
import { Landing, ChooseLevel } from './components/Landing'
import Dialogs from './components/Dialogs'
import { initialSize, fontKey, save } from './lib/state'
import { loadLevel } from './lib/bank'

const loaders = {
  primaria: () => import('./data/primaria.json'),
  inicial: () => import('./data/inicial.json'),
}

function levelPage(load) {
  return lazy(async () => {
    const [data, extra, workspace] = await Promise.all([
      load(), import('./data/questions.json'), import('./components/Workspace'),
    ])
    const bank = loadLevel(data.default, extra.default)
    const Workspace = workspace.default
    return { default: props => <Workspace bank={bank} {...props} /> }
  })
}

const levels = { primaria: levelPage(loaders.primaria), inicial: levelPage(loaders.inicial) }

function locationPath() {
  return window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '')
}

class SafePage extends Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() {
    return this.state.error ? (
      <main className="wrap card my-8">
        <h1>No se pudo abrir el nivel</h1>
        <p>Comprueba la conexión o abre la versión portátil incluida en el proyecto.</p>
        <div className="flex flex-wrap gap-3 mt-5">
          <button type="button" className="btn primary" onClick={() => location.reload()}>Volver a intentar</button>
          <a className="btn secondary" href="#/">Volver al inicio</a>
        </div>
      </main>
    ) : this.props.children
  }
}

export default function App() {
  const [path, setPath] = useState(locationPath)
  const [font, setFont] = useState(initialSize)
  const [help, setHelp] = useState(false)
  const [level, mode] = path.split('/')
  const Page = Object.hasOwn(levels, level) ? levels[level] : null

  useEffect(() => {
    const navigate = () => { setHelp(false); setPath(locationPath()) }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useLayoutEffect(() => {
    document.documentElement.style.fontSize = 'max(' + font + 'px, ' + font / 16 * 100 + '%)'
    save('localStorage', fontKey, font)
  }, [font])
  useLayoutEffect(() => {
    if (Page) return
    const title = document.querySelector('[data-focus]')
    document.title = (title?.textContent || 'Exámenes gratuitos para docentes peruanos') + ' · Aula Ascenso'
    window.scrollTo(0, 0)
    if (path) title?.focus({ preventScroll: true })
  }, [path, Page])

  if (Page) return (
    <SafePage key={path}>
      <Suspense fallback={<main className="waiting" role="status">Preparando las preguntas…</main>}>
        <Page {...{ font, setFont }} preferredMode={mode === 'simulacro' ? 'exam' : 'practice'} />
      </Suspense>
    </SafePage>
  )
  if (path === 'niveles' || path === 'simulacro') {
    return <main id="contenido"><ChooseLevel exam={path === 'simulacro'} /></main>
  }
  return (
    <>
      <Header active="Inicio" {...{ font, setFont }} help={() => setHelp(true)} />
      <main id="contenido" tabIndex={-1}><Landing /></main>
      {help && <Dialogs name="help" dispatch={() => setHelp(false)} />}
    </>
  )
}
