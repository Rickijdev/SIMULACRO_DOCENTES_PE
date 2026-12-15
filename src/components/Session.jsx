import { useEffect, useState } from 'react'
import {
  Flag, Clock3, Pause, Play, CirclePause, CircleCheck, Circle, Grid2X2, Eraser,
  Home, ListChecks, BookOpen, Timer,
} from 'lucide-react'
import { Question, QuestionNav } from './Question'
import { MODES } from '../lib/bank'
import { asClock } from '../lib/session'

function Clock({ deadline, dispatch }) {
  const [left, setLeft] = useState(() => deadline - Date.now())
  useEffect(() => {
    function tick() {
      const time = deadline - Date.now()
      setLeft(old => Math.ceil(old / 1000) === Math.ceil(time / 1000) ? old : time)
      if (time <= 0) dispatch({ type: 'expire' })
    }
    tick()
    const timer = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
    }
  }, [deadline, dispatch])
  return (
    <div className="clock">
      <div className="flex items-center gap-2" data-urgent={left <= 60000}>
        <Clock3 /><span className="sr-only">Tiempo restante</span>
        <strong role="timer" aria-live="off">{asClock(left)}</strong>
      </div>
      <button type="button" className="btn secondary compact" onClick={() => dispatch({ type: 'pause' })}>
        <Pause />Pausar
      </button>
      <span role="status" className="sr-only">{left <= 60000 && left > 0 ? 'Queda un minuto o menos.' : ''}</span>
    </div>
  )
}

function QuestionMap({ session, go, finish }) {
  const answered = session.answers.filter(Boolean).length
  const marked = session.flags.filter(Boolean).length
  return (
    <aside className="card question-map" aria-labelledby="map-heading">
      <h2 className="panel-title" id="map-heading" tabIndex={-1}><Grid2X2 />Mapa de preguntas</h2>
      <ul className="map-key">
        <li><CircleCheck className="text-pine" />Respondidas <strong>{answered}</strong></li>
        <li><Circle />Sin responder <strong>{session.ids.length - answered}</strong></li>
        <li><Flag className="flagged" />Para revisar <strong>{marked}</strong></li>
      </ul>
      {session.index < session.ids.length - 1 && (
        <button type="button" className="btn secondary w-full" onClick={finish}><ListChecks />Terminar y ver resultados</button>
      )}
      <ol className="number-grid">
        {session.ids.map((id, i) => {
          const answered = !!session.answers[i]
          const marked = session.flags[i]
          const label = ['Pregunta ' + (i + 1), answered ? 'respondida' : 'sin responder', marked ? 'marcada para revisar' : ''].filter(Boolean).join(', ')
          return (
            <li key={id}>
              <button type="button" aria-current={session.index === i ? 'step' : undefined}
                aria-label={label} title={label} data-answered={answered} data-marked={marked} onClick={() => go(i)}>
                {i + 1}
                {marked ? <Flag fill="currentColor" /> : answered ? <CircleCheck /> : null}
              </button>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}

function Paused({ session, dispatch }) {
  return (
    <section className="card paused">
      <CirclePause className="text-pine" size="3rem" />
      <h1 data-focus tabIndex={-1}>Simulacro en pausa</h1>
      <p>Te quedan <strong>{asClock(session.pausedMs)}</strong>. Cuando reanudes, volverás a la pregunta {session.index + 1}.</p>
      <button type="button" className="btn primary" onClick={() => dispatch({ type: 'resume' })}><Play />Reanudar simulacro</button>
      <button type="button" className="link-button" onClick={() => dispatch({ type: 'dialog', name: 'leave' })}>
        <Home />Volver a {session.label}
      </button>
    </section>
  )
}

export default function Session({ session, bank, dispatch }) {
  if (session.pausedMs) return <Paused {...{ session, dispatch }} />
  const { index, ids, mode, flags, answers, deadline } = session
  const practice = mode !== 'exam'
  const question = bank.byId.get(ids[index])
  const go = index => dispatch({ type: 'go', index })
  const finish = () => {
    if (practice && answers.every(Boolean)) dispatch({ type: 'finish' })
    else dispatch({ type: 'dialog', name: 'finish' })
  }
  return (
    <div className={'wrap session' + (practice ? ' practice' : '')}>
      <div className="session-controls">
        <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => dispatch({ type: 'dialog', name: 'leave' })}>
          <Home />Volver a {session.label}
        </button>
        <span className="mode-label">{practice ? <BookOpen /> : <Timer />}{MODES[mode]}{session.examLabel && ' · ' + session.examLabel}</span>
        {!practice && (
          <button type="button" className="link-button jump-map" onClick={() => {
            const heading = document.getElementById('map-heading')
            heading?.focus({ preventScroll: true })
            heading?.scrollIntoView({ block: 'start' })
          }}><Grid2X2 />Ver mapa</button>
        )}
        {deadline ? <Clock key={deadline} {...{ deadline, dispatch }} /> : !practice && <span>Sin límite de tiempo</span>}
      </div>
      <div className={practice ? '' : 'exam-grid'}>
        <article className="card question-card">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h1 data-focus tabIndex={-1}>Pregunta {index + 1} de {ids.length}</h1>
            {!practice && (
              <button type="button" className="link-button mark" aria-pressed={flags[index]} onClick={() => dispatch({ type: 'flag' })}>
                <Flag fill={flags[index] ? 'currentColor' : 'none'} />{flags[index] ? 'Quitar marca de revisión' : 'Marcar para revisar luego'}
              </button>
            )}
          </div>
          <div className="position-line" aria-hidden="true"><div style={{ width: (index + 1) * 100 / ids.length + '%' }} /></div>
          <h2 className="topic">{question.tema}{practice && question.anio ? ' · ' + question.anio : ''}</h2>
          <Question key={question.id} {...{ question, practice }} answer={answers[index]} choose={value => dispatch({ type: 'answer', value })} />
          {!practice && answers[index] && (
            <button type="button" className="link-button mt-2" onClick={() => dispatch({ type: 'answer', value: null })}>
              <Eraser />Borrar respuesta
            </button>
          )}
          <QuestionNav index={index} count={ids.length} go={go} finish={finish} />
          {practice && index < ids.length - 1 && (
            <button type="button" className="link-button mt-3" onClick={finish}><ListChecks />Terminar y ver resultados</button>
          )}
        </article>
        {!practice && <QuestionMap {...{ session, go, finish }} />}
      </div>
    </div>
  )
}
