import { useEffect, useState } from 'react'
import { Play, Pause, BookOpenCheck, NotebookPen, Blocks } from 'lucide-react'
import { asset } from '../lib/assets'

const illustrations = [
  ['lectura', 'Una profesora comparte un cuento con dos estudiantes.'],
  ['mundo', 'Un profesor y sus alumnos exploran el mundo con un globo terráqueo.'],
  ['semilla', 'Una profesora guía a dos niños que observan un brote con una lupa.'],
]

function Carousel() {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => { if (reduce.matches) setPlaying(false) }
    reduce.addEventListener('change', update)
    return () => reduce.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (!playing || !ready) return
    const timer = setInterval(() => {
      if (!document.hidden) setActive(i => (i + 1) % illustrations.length)
    }, 7000)
    return () => clearInterval(timer)
  }, [playing, ready])
  return (
    <div className="carousel" role="group" aria-label="Escenas de aprendizaje">
      <div className="art-stage">
        {illustrations.map(([image, alt], i) => (i === 0 || ready) && (
          <img key={image} src={asset('./portada/' + image + '.webp')} alt={alt}
            fetchPriority={i === 0 ? 'high' : 'low'} width="1150" height="1150"
            onLoad={i === 0 ? () => setReady(true) : undefined}
            onError={() => setReady(true)} aria-hidden={i !== active} />
        ))}
      </div>
      <div className="slide-tools">
        <div className="dots" aria-hidden="true">{illustrations.map(([image], i) => <span key={image} data-selected={active === i} />)}</div>
        <button type="button" className="link-button" onClick={() => setPlaying(!playing)}>
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {playing ? 'Pausar' : 'Reproducir'}<span className="sr-only"> ilustraciones</span>
        </button>
        <button type="button" className="link-button" onClick={() => { setActive((active + 1) % illustrations.length); setPlaying(false) }}>
          Siguiente<span className="sr-only"> ilustración</span>
        </button>
      </div>
    </div>
  )
}

export function Landing() {
  return (
    <section className="landing" aria-labelledby="home-heading">
      <div className="wrap hero">
        <div className="hero-message">
          <div className="kicker"><span className="peru" aria-hidden="true" />Ascenso docente</div>
          <h1 data-focus id="home-heading" tabIndex={-1} className="display">
            Exámenes<br /> gratuitos para<br /> docentes <span className="stressed">peruanos<svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><path d="M2 16C84 2 220-4 297 12Q300 16 289 16C200 9 95 13 6 21Q1 20 2 16Z" /></svg></span>
          </h1>
          <p>Practica con exámenes anteriores de Inicial y Primaria. Aprende a tu ritmo con la explicación de cada respuesta.</p>
          <div className="hero-actions">
            <a href="#/niveles" className="btn primary">Empezar</a>
            <a href="#/simulacro" className="btn secondary"><Play fill="currentColor" />Iniciar un simulacro ahora</a>
          </div>
        </div>
        <Carousel />
      </div>
      <div className="wrap hero-foot"><BookOpenCheck /><span>Exámenes de ascenso 2021, 2023 y 2024</span></div>
    </section>
  )
}

function Doodles() {
  return (
    <svg aria-hidden="true" className="doodles" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#c9644b">
        <path d="M80 98q27 25 4 57m15-63q32 22 16 59m16-48q19 19 12 38M968 679q7-31 36-30m-29 56q10-37 42-39m-27 51q5-21 27-25"/>
        <path d="M814 82l13-39 13 39 37 11-37 9-13 39-13-39-37-9zM231 622l11-26 10 26 27 8-27 9-10 26-11-26-27-9z"/>
      </g>
      <g stroke="#956a12">
        <path d="m1050 112 117-50-29 92-40-25-23 16 7-27 85-56-69 67z"/>
        <path d="M1075 145c-102 91-141-67-78-23 33 22-27 96-116 69" strokeDasharray="6 12"/>
        <path d="m-8 657 141-130 30 32-145 129m115-161 42-8-12 40M32 651l101-95"/>
      </g>
      <g stroke="#5d7763"><path d="M1009 770q36-155 198-255M1081 623q-56-77-7-113 34 60 7 113Zm-50 87q-49-37-45-103 57 34 45 103Zm43-71q45-45 113-23-43 49-113 23Zm-53 90q34-60 118-36-41 44-118 36Z"/>
      <path d="M307 41q65 6 84 72M359 66q-9-49-56-52 17 45 56 52Zm26 36q-35-29-83-15 49 44 83 15Z"/></g>
    </svg>
  )
}

export function ChooseLevel({ exam }) {
  return (
    <section className="choose">
      <h1 data-focus tabIndex={-1} className="sr-only">{exam ? 'Elige el nivel de tu simulacro' : 'Elige tu nivel educativo'}</h1>
      <Doodles />
      <div className="level-buttons">
        {[['Primaria', NotebookPen], ['Inicial', Blocks]].map(([name, Icon]) => (
          <a key={name} className="level-button display" href={'#/' + name.toLowerCase() + (exam ? '/simulacro' : '')}>
            <Icon aria-hidden="true" />{name}
          </a>
        ))}
      </div>
    </section>
  )
}
