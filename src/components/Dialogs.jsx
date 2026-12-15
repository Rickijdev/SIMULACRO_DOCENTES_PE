import { Dialog } from './Controls'
import { pluralQuestions, quantity, SCALES } from '../lib/bank'

function Instructions() {
  return (
    <div className="instructions">
      <h3>Elige cómo practicar</h3>
      <p>Pulsa <strong>Empezar</strong> y elige Primaria o Inicial. Para ir directo a la configuración del examen, pulsa <strong>Iniciar un simulacro ahora</strong> y elige tu nivel.</p>
      <p>En <strong>Práctica por tema</strong>, la primera respuesta queda registrada y verás la explicación al instante.</p>
      <p>En <strong>Simulacro</strong>, elige el año y la forma del cuadernillo. Puedes cambiar tu respuesta y marcar preguntas para revisar. Usa el mapa para volver a ellas. La corrección se muestra al terminar.</p>
      <p>En <strong>Mis errores</strong> puedes volver a practicar las preguntas que fallaste. Cada acierto posterior retira la pregunta del repaso al terminar la sesión.</p>
      <p>Los cuadernillos y las claves son del MINEDU. Elaboramos las explicaciones como apoyo para el estudio.</p>
      <h3>Tiempo y lectura</h3>
      <p>El reloj cuenta el tiempo total. Puedes pausarlo o elegir «Sin límite» antes de empezar. Si se agota el tiempo, el simulacro termina automáticamente.</p>
      <p>Usa A- y A+ para cambiar la letra. Con el teclado, usa Tab para avanzar, las flechas para cambiar la modalidad y la barra espaciadora para elegir una respuesta.</p>
      <h3>¿Cómo se calcula tu puntaje?</h3>
      <p>Cada acierto suma 1,5 puntos. Los errores y las preguntas sin responder no restan. Los mínimos se aplican a la prueba completa de 60 preguntas.</p>
      <table>
        <caption>Mínimos por escala</caption>
        <thead><tr><th scope="col">Escala</th><th scope="col">Aciertos</th><th scope="col">Puntos</th></tr></thead>
        <tbody>{SCALES.map(s => <tr key={s.level}><th scope="row">{s.level}.ª</th><td>{s.correct}</td><td>{s.points}</td></tr>)}</tbody>
      </table>
      <a className="text-button" href="https://evaluaciondocente.perueduca.pe/ascenso26/prueba-nacional/" target="_blank" rel="noopener noreferrer">
        Ver la prueba nacional del MINEDU (nueva pestaña)
      </a>
      <h3>Tu historial</h3>
      <p>Las últimas 10 sesiones de cada nivel se guardan en este navegador. Si compartes el dispositivo, puedes borrar tu historial en la página de cada nivel.</p>
    </div>
  )
}

export default function Dialogs({ name, session, dispatch }) {
  const close = () => dispatch({ type: 'dialog', name: null })
  if (name === 'help') return <Dialog title="Ayuda" close={close}><Instructions /></Dialog>
  if (name === 'finish') {
    const left = session.answers.filter(a => !a).length
    const flagged = session.flags.filter(Boolean).length
    return (
      <Dialog title="¿Terminar la sesión?" close={close} actions={
        <>
          <button type="button" className="btn secondary" onClick={close}>Seguir resolviendo</button>
          <button type="button" className="btn primary" onClick={() => dispatch({ type: 'finish' })}>Terminar y ver resultados</button>
        </>
      }>
        <p>{left ? 'Dejaste ' + pluralQuestions(left) + ' sin responder.' : 'Respondiste todas las preguntas.'}</p>
        {flagged > 0 && <p>Marcaste {quantity(flagged, 'pregunta')} para revisar.</p>}
        <p>Al terminar, podrás leer las explicaciones y ya no podrás cambiar tus respuestas.</p>
        {session.deadline && <strong>El reloj sigue en marcha.</strong>}
      </Dialog>
    )
  }
  const clear = name === 'clear'
  return (
    <Dialog title={clear ? '¿Borrar el historial?' : '¿Salir de la sesión?'} close={close} actions={
      <>
        <button type="button" className="btn secondary" onClick={close}>{clear ? 'Conservar historial' : 'Continuar sesión'}</button>
        <button type="button" className="btn danger" onClick={() => dispatch({ type: clear ? 'clear-history' : 'home' })}>
          {clear ? 'Borrar historial' : 'Salir sin guardar'}
        </button>
      </>
    }>
      <p>{clear ? 'Se eliminarán los resultados de este nivel guardados en este navegador. Esta acción no se puede deshacer.' :
        'Si sales ahora, perderás las respuestas de esta sesión.'}</p>
    </Dialog>
  )
}
