import { useRef, useState } from 'react'
import {
  Award, Target, CircleCheck, CircleX, Circle, Flag, ClockAlert, BookOpenCheck, Home,
} from 'lucide-react'
import { MAX_QUESTIONS, MODES, number, quantity, pluralQuestions } from '../lib/bank'
import { score } from '../lib/session'
import { Question, QuestionNav } from './Question'

function Summary({ result, session }) {
  const { right, wrong, skipped, points, total, scale, missing } = result
  const short = total < MAX_QUESTIONS
  return (
    <section className="card score-card" aria-labelledby="summary-title">
      <div className="score-stats">
        <h2 id="summary-title" className="panel-title"><Award />Tu puntaje</h2>
        <p className="points"><strong>{number(points)}</strong> {points === 1 ? 'punto' : 'puntos'}</p>
        <ul className="breakdown">
          <li><CircleCheck className="text-pine" />{quantity(right, 'acierto')}</li>
          <li><CircleX className="danger-text" />{quantity(wrong, 'error', 'errores')}</li>
          <li><Circle />{skipped} sin responder</li>
        </ul>
      </div>
      <div className="score-goal">
        <h2 className="panel-title"><Target />Meta de la {session.level}.ª escala</h2>
        <p>{scale.points} puntos · {scale.correct} aciertos de 60</p>
        <div className="goal-track" role="progressbar" aria-label="Aciertos para la meta"
          aria-valuemin={0} aria-valuemax={scale.correct} aria-valuenow={Math.min(scale.correct, right)}
          aria-valuetext={right + ' aciertos. Mínimo de ' + scale.correct}>
          <div style={{ width: Math.min(100, 100 * right / scale.correct) + '%' }} />
        </div>
        <h3 className="text-pine">
          {missing === 0
            ? !short && session.mode === 'exam' ? '¡Clasificaste en este simulacro!' : '¡Alcanzaste el puntaje mínimo!'
            : (missing === 1 ? 'Te falta ' : 'Te faltan ') + quantity(missing, 'acierto') + ' para la meta.'}
        </h3>
        {short && <p>Esta sesión tiene {pluralQuestions(total)}. La prueba completa tiene 60. La comparación es orientativa.</p>}
      </div>
    </section>
  )
}

function Review({ session, bank, result, back }) {
  const [filter, setFilter] = useState('all')
  const [position, setPosition] = useState(0)
  const title = useRef(null)
  const { statuses, total, right, wrong, skipped } = result
  const filters = [
    ['all', 'Todas', total], ['wrong', 'Solo incorrectas', wrong], ['right', 'Solo correctas', right],
  ]
  if (skipped) filters.push(['skipped', 'Sin responder', skipped])
  const indexes = statuses.flatMap((s, i) => filter === 'all' || filter === s ? [i] : [])
  const index = indexes[position]
  const go = next => {
    setPosition(next)
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true })
      title.current?.scrollIntoView({ block: 'start' })
    })
  }
  return (
    <section className="card review question-card" aria-labelledby="review-heading">
      <h2 className="panel-title" id="review-heading"><BookOpenCheck />Revisar respuestas</h2>
      <div className="filters" role="group" aria-label="Filtrar respuestas">
        {filters.map(([key, label, count]) => (
          <button key={key} type="button" className="btn compact" aria-pressed={key === filter}
            onClick={() => { setFilter(key); setPosition(0) }}>{label} ({count})</button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        {index === undefined ? (
          <p>{filter === 'wrong' ? 'No tienes respuestas incorrectas.' : 'No tienes respuestas correctas en esta sesión.'}</p>
        ) : (
          <div ref={title} tabIndex={-1} className="review-head">
            <h3>Pregunta {index + 1} de {total}</h3>
            {session.flags[index] && <span className="flex items-center gap-2 flagged"><Flag />Marcada para revisar</span>}
            {filter !== 'all' && <span>Revisión {position + 1} de {indexes.length}</span>}
          </div>
        )}
      </div>
      {index !== undefined && (
        <>
          <p className="topic">{bank.byId.get(session.ids[index]).tema}</p>
          <Question review question={bank.byId.get(session.ids[index])} answer={session.answers[index]} />
          <QuestionNav review index={position} count={indexes.length} go={go} finish={back} />
        </>
      )}
    </section>
  )
}

export default function Results({ session, bank, dispatch }) {
  const summary = useRef(null)
  const result = score(session, bank)
  const back = () => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    summary.current.focus({ preventScroll: true })
  }
  return (
    <div className="wrap results">
      <div className="result-top">
        <div>
          <h1 ref={summary} tabIndex={-1} data-focus>Resultados de tu {session.mode === 'practice' ? 'práctica' : 'simulacro'}</h1>
          <p>{MODES[session.mode]} · {session.topic || session.label}</p>
        </div>
        <button type="button" className="btn secondary compact" onClick={() => dispatch({ type: 'home' })}>
          <Home />Volver al inicio
        </button>
      </div>
      {session.timedOut && <p className="notice" role="alert"><ClockAlert />Se acabó el tiempo. Guardamos las respuestas que marcaste.</p>}
      <Summary {...{ result, session }} />
      <Review {...{ session, bank, result, back }} />
    </div>
  )
}
