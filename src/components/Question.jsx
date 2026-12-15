import { useState } from 'react'
import { CircleCheck, CircleX, Info, ImageOff, ZoomIn, X, ArrowLeft, ArrowRight, Check, ListChecks } from 'lucide-react'
import { Dialog } from './Controls'
import { asset } from '../lib/assets'
import { LETTERS } from '../lib/bank'

function QuestionImage({ question }) {
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(false)
  if (!question.imagenUrl) return null
  const alt = question.imagenAlt?.trim() || 'Imagen de apoyo para ' + question.tema
  return failed ? (
    <p className="notice" role="status"><ImageOff />No se pudo cargar la imagen. {alt}</p>
  ) : (
    <figure className="figure">
      <img className="question-image" alt={alt} src={asset(question.imagenUrl)}
        onError={() => setFailed(true)} referrerPolicy="no-referrer" />
      <button type="button" className="link-button" aria-haspopup="dialog" onClick={() => setZoom(true)}>
        <ZoomIn />Ampliar imagen
      </button>
      {zoom && <Dialog className="enlarged" title="Imagen de la pregunta" close={() => setZoom(false)}
        actions={<button type="button" className="btn primary" onClick={() => setZoom(false)}><X />Cerrar imagen</button>}>
        <div className="zoom-scroll" role="region" aria-label="Imagen ampliada" tabIndex={0}>
          <img src={asset(question.imagenUrl)} alt={alt} referrerPolicy="no-referrer" />
        </div>
        <p>{alt}</p>
      </Dialog>}
    </figure>
  )
}

function Feedback({ question, answer }) {
  const correct = question.respuestaCorrecta
  const failed = answer && correct !== answer
  return (
    <>
      {!answer && <p className="notice"><Info />Dejaste esta pregunta sin responder.</p>}
      <section className="explanation good">
        <h3><CircleCheck />{answer === correct ? '¡Correcto! ' : ''}Por qué la {correct.toUpperCase()} es correcta</h3>
        <p>{question.explicacionCorrecta}</p>
      </section>
      {failed && (
        <section className="explanation bad">
          <h3><CircleX />Por qué tu respuesta {answer.toUpperCase()} es incorrecta</h3>
          <p>{question.explicacionDistractores[answer]}</p>
        </section>
      )}
    </>
  )
}

export function Question({ question, answer, choose, review = false, practice = false }) {
  const corrected = review || (practice && !!answer)
  const correct = question.respuestaCorrecta
  const Choice = review ? 'div' : 'button'
  return (
    <div className="question-content">
      {question.contexto && (
        <details className="case" open>
          <summary>Texto de referencia</summary>
          <p>{question.contexto}</p>
          <QuestionImage question={question} />
        </details>
      )}
      {question.notaEdicion && <p className="edition-note">{question.notaEdicion}</p>}
      <p className="prompt" id="case-text">{question.enunciado}</p>
      {!question.contexto && <QuestionImage question={question} />}
      <div role="group" className="choices" aria-label={review ? 'Alternativas' : 'Elige una alternativa'} aria-describedby="case-text">
        {LETTERS.map(letter => {
          const picked = answer === letter
          const right = corrected && letter === correct
          const wrong = corrected && picked && !right
          const state = right ? 'good' : wrong ? 'bad' : picked ? 'picked' : ''
          const props = review ? {} : {
            type: 'button', 'aria-pressed': picked, 'aria-disabled': corrected,
            onClick: () => { if (!corrected) choose(letter) },
          }
          return (
            <Choice key={letter} className={'choice ' + state} {...props}>
              <span className="letter">{letter}</span>
              <span className="choice-copy">
                {question.alternativas[letter]}
                {(right || wrong) && (
                  <strong className="answer-note">
                    {right ? <CircleCheck /> : <CircleX />}
                    {right ? (picked ? 'Tu respuesta es correcta' : 'Respuesta correcta') : 'Tu respuesta es incorrecta'}
                  </strong>
                )}
              </span>
              {picked && !corrected && <Check className="text-pine" strokeWidth={3} />}
            </Choice>
          )
        })}
      </div>
      <div className="feedback" role={review ? undefined : 'status'} aria-atomic="true">
        {corrected && <Feedback question={question} answer={answer} />}
      </div>
    </div>
  )
}

export function QuestionNav({ index, count, go, finish, review = false }) {
  const last = index === count - 1
  return (
    <nav className="question-nav" aria-label={review ? 'Revisión de preguntas' : 'Navegar por las preguntas'}>
      {count > 1 && (
        <button type="button" className="btn secondary" disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft />Pregunta anterior
        </button>
      )}
      {!last && (
        <button type="button" className="btn primary" onClick={() => go(index + 1)}>
          Siguiente pregunta<ArrowRight />
        </button>
      )}
      {last && !review && (
        <button type="button" className="btn primary" onClick={finish}>
          <ListChecks />Terminar y ver resultados
        </button>
      )}
      {last && review && (
        <button type="button" className="btn secondary" onClick={finish}>
          <ListChecks />Volver al resumen
        </button>
      )}
    </nav>
  )
}
