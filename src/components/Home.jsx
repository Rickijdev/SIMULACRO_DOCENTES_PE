import { useMemo, useState } from 'react'
import {
  SlidersHorizontal, GraduationCap, Layers3, BookOpen, Timer, Play,
  ChevronDown, ChevronUp, Target, History, Trash2, ListChecks, Clock3, Check, TriangleAlert,
} from 'lucide-react'
import { SelectField } from './Controls'
import { SCALES, MODES, DURATIONS, selectQuestions, scaleFor, pluralQuestions, number, quantity } from '../lib/bank'
import { score } from '../lib/session'

function Banner() {
  return (
    <section className="banner" aria-labelledby="page-title">
      <div className="wrap">
        <div className="intro-copy">
          <div className="country"><span aria-hidden="true" className="peru" />MINEDU Perú</div>
          <h1 id="page-title" tabIndex={-1} data-focus>Examen de Ascenso Docente</h1>
          <p>Practica por tema o realiza un simulacro a tu ritmo.</p>
        </div>
      </div>
      <div className="landscape" aria-hidden="true" />
    </section>
  )
}

function ModeCards({ value, choose }) {
  return (
    <fieldset className="mode-field">
      <legend>Modalidad</legend>
      <div className="field-pair">
        {[
          ['practice', BookOpen, 'Corrección inmediata'],
          ['exam', Timer, 'Corrección al finalizar'],
        ].map(([mode, Icon, caption]) => (
          <label className="mode" data-selected={value === mode} key={mode}>
            <input type="radio" name="modalidad" className="sr-only" value={mode}
              checked={value === mode} onChange={() => choose(mode)} />
            <Icon className="mode-icon" />
            <span className="mode-text"><strong>{MODES[mode]}</strong><span>{caption}</span></span>
            <span className="indicator">{value === mode && <Check strokeWidth={3.5} />}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Goal({ level }) {
  const scale = scaleFor(level)
  return (
    <section className="card goal" aria-labelledby="goal-heading" aria-live="polite" aria-atomic="true">
      <h2 id="goal-heading" className="panel-title"><Target />Meta de la {level}.ª escala</h2>
      <dl className="goals grid grid-cols-2">
        <div><dt>Puntos mínimos</dt><dd>{scale.points}</dd></div>
        <div><dt>Aciertos</dt><dd>{scale.correct}<span> de 60</span></dd></div>
      </dl>
    </section>
  )
}

function RecentHistory({ history, dispatch, bank }) {
  const [expanded, setExpanded] = useState(false)
  const date = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
  return (
    <section className="card history" aria-labelledby="history-heading">
      <h2 className="panel-title" id="history-heading"><History />Historial reciente</h2>
      {history.length === 0 ? (
        <div className="empty-history">
          <img src="./libros.svg" alt="" width="218" height="128" />
          <h3>Aún no tienes resultados</h3>
          <p>Al terminar una práctica o un simulacro, verás aquí tu progreso.</p>
        </div>
      ) : (
        <>
          <ol>
            {history.slice(0, expanded ? 10 : 2).map(s => {
              const result = score(s, bank)
              return (
                <li className="history-row" key={s.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <h3>{MODES[s.mode]}</h3>
                    <strong className="text-pine">{number(result.points)} pts</strong>
                  </div>
                  <p>{s.topic || s.label} · {s.level}.ª escala</p>
                  <p>{quantity(result.right, 'acierto')} · {pluralQuestions(s.ids.length)}</p>
                  <div className="flex flex-wrap items-center justify-between gap-x-2">
                    <time dateTime={new Date(s.finishedAt).toISOString()}>{date.format(s.finishedAt)}</time>
                    <button type="button" className="text-button" onClick={() => dispatch({ type: 'open-history', record: s })}>
                      Ver resultados<span className="sr-only"> de {date.format(s.finishedAt)}</span>
                    </button>
                  </div>
                </li>
              )
            })}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            {history.length > 2 && (
              <button type="button" className="link-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? <ChevronUp /> : <ChevronDown />}{expanded ? 'Ver menos' : 'Ver todo (' + history.length + ')'}
              </button>
            )}
            <button type="button" className="link-button danger-text" aria-haspopup="dialog"
              onClick={() => dispatch({ type: 'dialog', name: 'clear' })}>
              <Trash2 />Borrar historial
            </button>
          </div>
        </>
      )}
    </section>
  )
}

function Setup({ config, bank, dispatch }) {
  const profile = bank.profiles.find(p => p.key === config.profile)
  const selection = useMemo(() => selectQuestions(profile, config), [profile, config])
  const { topics, count, max, pool } = selection
  const patch = changes => dispatch({ type: 'configure', patch: changes })
  const practice = config.mode === 'practice'
  const start = e => {
    e.preventDefault()
    if (count) dispatch({ type: 'start', bank, selection, id: crypto.randomUUID?.() ?? Date.now() + '-' + Math.random() })
  }
  return (
    <form className="card setup" onSubmit={start} aria-labelledby="setup-heading">
      <h2 className="panel-title" id="setup-heading"><SlidersHorizontal />Configura tu sesión</h2>
      {bank.invalid.length > 0 && (
        <p className="notice" role="alert">
          <TriangleAlert />Hay preguntas incompletas o repetidas. Revisa las posiciones {bank.invalid.join(', ')} del archivo de preguntas.
        </p>
      )}
      {profile ? (
        <>
          <div className="field-pair">
            <SelectField label="Nivel y especialidad" icon={GraduationCap} value={profile.key}
              options={bank.profiles.map(p => [p.key, p.label])} onChange={profile => patch({ profile, topic: '', count: 0 })} />
            <SelectField label="Escala magisterial" icon={Layers3} value={config.level}
              options={SCALES.map(s => [s.level, s.level + '.ª escala'])}
              onChange={raw => patch({ level: Number(raw) })} />
          </div>
          <ModeCards value={config.mode} choose={mode => patch({ mode })} />
          {practice ? (
            <SelectField label="Tema de práctica" value={config.topic} note={pluralQuestions(count)}
              options={[[ '', 'Todos los temas' ], ...topics.map(topic => [topic, topic])]}
              onChange={topic => patch({ topic })} />
          ) : (
            <div className="time-settings">
              <div className="field-pair">
                <SelectField label="Cantidad de preguntas" icon={ListChecks} value={count}
                  options={Array.from({ length: max }, (_, i) => [i + 1, pluralQuestions(i + 1)])}
                  onChange={n => patch({ count: Number(n) })} />
                <SelectField label="Tiempo por pregunta" icon={Clock3} value={config.minutes}
                  options={DURATIONS.map(n => [n, n ? n + (n === 1 ? ' minuto' : ' minutos') : 'Sin límite'])}
                  onChange={n => patch({ minutes: Number(n) })} />
              </div>
              <p className="time-total" role="status">
                {config.minutes ? 'Tiempo total de ' + count * config.minutes + ' min. Puedes pausar el reloj.' : 'Sin límite de tiempo. Tú decides cuándo terminar.'}
              </p>
            </div>
          )}
          {count < pool.length && <p className="sample-note">Se elegirán {pluralQuestions(count)} al azar, sin repetir.</p>}
          <button type="submit" className="btn primary start-btn" disabled={!count}>
            <Play fill="currentColor" strokeWidth={1.4} />{practice ? 'Iniciar práctica' : 'Iniciar simulacro'}
          </button>
        </>
      ) : <p role="alert">No hay preguntas disponibles. Revisa el banco antes de empezar.</p>}
    </form>
  )
}

export default function Home({ config, bank, history, dispatch }) {
  return (
    <>
      <Banner />
      <div className="wrap home-grid">
        <Setup {...{ config, bank, dispatch }} />
        <aside className="home-aside">
          <Goal level={config.level} />
          <RecentHistory {...{ history, dispatch, bank }} />
        </aside>
      </div>
      <footer className="wrap footer"><p>Herramienta gratuita e independiente de preparación. Sin afiliación al MINEDU.</p></footer>
    </>
  )
}
