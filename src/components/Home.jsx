import { useMemo, useState } from 'react'
import { BookOpen, Timer, Play, ChevronDown, ChevronUp, Target, History, Trash2, Clock3,
  ListChecks, Layers3, CalendarDays, FileText, RefreshCcw, Info, TriangleAlert, ArrowLeftRight } from 'lucide-react'
import { SelectField } from './Controls'
import { SCALES, MODES, DURATIONS, selectQuestions, scaleFor, pluralQuestions, number, quantity } from '../lib/bank'
import { score } from '../lib/session'
import { asset } from '../lib/assets'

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
          <img src={asset("./libros.svg")} alt="" width="218" height="128" />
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
                  <p>{s.examLabel || s.topic || s.label} · {s.level}.ª escala</p>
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

function ModeCards({ mode, onChange }) {
  return (
    <fieldset className="modes">
      <legend className="sr-only">Modalidad</legend>
      {[
        ['practice', BookOpen, 'Practicar'],
        ['exam', Timer, 'Simulacro'],
        ['retry', RefreshCcw, 'Mis errores'],
      ].map(([key, Icon, text]) => (
        <label key={key} className="mode" data-selected={mode === key}>
          <input type="radio" name="modo" value={key} className="sr-only" checked={mode === key} onChange={() => onChange(key)} />
          <Icon />{text}
        </label>
      ))}
    </fieldset>
  )
}

function Setup({ config, bank, dispatch, history }) {
  const selection = useMemo(() => selectQuestions(bank, config, history), [bank, config, history])
  const { topics, specialties, count, max, pool, exam } = selection
  const patch = changes => dispatch({ type: 'configure', patch: changes })
  const practice = config.mode === 'practice'
  const retry = config.mode === 'retry'
  const start = e => {
    e.preventDefault()
    if (count) dispatch({ type: 'start', bank, selection, id: crypto.randomUUID?.() ?? Date.now() + '-' + Math.random() })
  }
  const years = [...new Set(bank.forms.map(f => f.year))].sort((a,b) => b - a)
  const items = Array.from({ length: max }, (_, i) => [i + 1, pluralQuestions(i + 1)])
  return (
    <form className="card setup" onSubmit={start} aria-labelledby="setup-heading">
      <ModeCards mode={config.mode} onChange={mode => patch({ mode })} />
      <div>
        <h2 id="setup-heading" className="panel-title">
          {practice ? 'Práctica por tema' : retry ? 'Repasa tus errores' : 'Simulacro de exámenes anteriores'}
        </h2>
        <p className="setup-summary">{practice
          ? 'Elige un tema y recibe una explicación al responder. Si una pregunta aparece en varios años, la verás una sola vez.'
          : retry
            ? 'Vuelve a intentar las preguntas que fallaste. Cuando aciertes, saldrán de esta lista.'
            : 'Resuelve el cuadernillo en su orden original. La corrección se muestra al terminar.'}
        </p>
      </div>
      {bank.invalid.length > 0 && (
        <p className="notice" role="alert"><TriangleAlert />Hay preguntas incompletas o repetidas. Revisa las posiciones {bank.invalid.join(', ')} del archivo de preguntas.</p>
      )}
      {retry && !pool.length ? (
        <div className="nothing-left">
          <p role="status">{history.length ? 'No tienes errores pendientes en este nivel.' : 'Al finalizar tu primera sesión, tus errores aparecerán aquí.'}</p>
          <button type="button" className="btn secondary" onClick={() => patch({ mode: 'practice' })}><BookOpen />Ir a practicar</button>
        </div>
      ) : (
        <>
          {practice && specialties.length > 1 && (
            <SelectField label="Especialidad" value={config.specialty}
              options={[[ '', 'Todas las especialidades' ], ...specialties.map(s => [s, s])]}
              onChange={specialty => patch({ specialty, topic: '' })} />
          )}
          {practice && (
            <SelectField label="Tema de práctica" value={config.topic}
              note={quantity(pool.length, 'pregunta disponible', 'preguntas disponibles')}
              options={[[ '', 'Todos los temas' ], ...topics.map(t => [t, t])]} onChange={topic => patch({ topic })} />
          )}
          {retry && <p role="status" className="notice"><Info />{quantity(pool.length, 'pregunta pendiente', 'preguntas pendientes')} de las últimas 10 sesiones.</p>}
          {exam && (
            <div className="field-pair">
              <SelectField label="Año del examen" value={exam.year} icon={CalendarDays}
                options={years.map(y => [y, 'Ascenso ' + y])}
                onChange={y => patch({ exam: bank.forms.find(f => f.year === Number(y) && f.form === exam.form).id })} />
              <SelectField label="Cuadernillo" value={exam.id} icon={FileText}
                options={bank.forms.filter(f => f.year === exam.year).map(f => [f.id, 'Forma ' + f.form])}
                onChange={exam => patch({ exam })} />
            </div>
          )}
          <div className="field-pair">
            <SelectField label="Cantidad de preguntas" icon={ListChecks} value={count}
              options={items} onChange={n => patch({ [exam ? 'count' : 'practiceCount']: Number(n) })} />
            <SelectField label="Escala magisterial" icon={Layers3} value={config.level}
              options={SCALES.map(s => [s.level, s.level + '.ª escala'])} onChange={level => patch({ level: Number(level) })} />
          </div>
          {exam && (
            <SelectField label="Tiempo por pregunta" icon={Clock3} value={config.minutes}
              note={config.minutes ? 'Total de ' + count * config.minutes + ' min' : 'Reloj desactivado'}
              options={DURATIONS.map(n => [n, n ? quantity(n, 'minuto') : 'Sin límite'])}
              onChange={n => patch({ minutes: Number(n) })} />
          )}
          {exam && count < max && <p className="sample-note">Resolverás {count === 1 ? 'la primera pregunta' : 'las primeras ' + pluralQuestions(count)} de esta forma.</p>}
          <button type="submit" className="btn primary start-btn" disabled={!count}>
            <Play fill="currentColor" />{practice ? 'Iniciar práctica' : retry ? 'Iniciar repaso' : 'Iniciar simulacro'}
          </button>
        </>
      )}
    </form>
  )
}

export default function Home({ config, bank, history, dispatch }) {
  const primary = bank.label === 'Primaria'
  return (
    <div className={'level-page ' + (primary ? 'primary-level' : 'initial-level')}>
      <div className="level-band">
        <div className="wrap band-row">
          <div>
            <h1 data-focus className="display" tabIndex={-1}>Educación {bank.label}</h1>
            <p>{pluralQuestions(bank.examItems)} de examen · {bank.forms.length} cuadernillos de ascenso</p>
          </div>
          <a href="#/niveles" className="link-button"><ArrowLeftRight />Cambiar nivel</a>
        </div>
      </div>
      <div className="wrap home-grid">
        <Setup {...{ config, bank, history, dispatch }} />
        <aside className="home-aside">
          <Goal level={config.level} />
          <RecentHistory {...{ history, dispatch, bank }} />
        </aside>
      </div>
      <footer className="wrap footer"><p>Material independiente de práctica con cuadernillos del MINEDU. Las explicaciones son orientativas.</p></footer>
    </div>
  )
}
