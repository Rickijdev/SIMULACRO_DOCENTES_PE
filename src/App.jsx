import { useCallback, useEffect, useLayoutEffect, useReducer, useState } from 'react'
import { Header } from './components/Controls'
import Dialogs from './components/Dialogs'
import Home from './components/Home'
import Session from './components/Session'
import Results from './components/Results'
import { createBank } from './lib/bank'
import { initialState, keys, reducer, save } from './lib/state'
import questions from './data/questions.json'

const bank = createBank(questions)

function usePreferences({ config, font, session, history }) {
  const [warning, setWarning] = useState(false)
  useLayoutEffect(() => {
    document.documentElement.style.fontSize = 'max(' + font + 'px, ' + font / 16 * 100 + '%)'
  }, [font])
  useEffect(() => {
    if (!save('localStorage', keys.settings, { config, font })) setWarning(true)
  }, [config, font])
  useEffect(() => {
    if (!save('localStorage', keys.history, history)) setWarning(true)
  }, [history])
  useEffect(() => {
    if (!save('sessionStorage', keys.ongoing, session?.finishedAt ? null : session)) setWarning(true)
  }, [session])
  return warning
}

export default function App() {
  const [state, send] = useReducer(reducer, bank, initialState)
  const { font, config, session, history, dialog, focus } = state
  const warning = usePreferences(state)
  const dispatch = useCallback(action => send({ ...action, now: Date.now() }), [])

  useLayoutEffect(() => {
    const heading = document.querySelector('[data-focus]')
    if (!heading) return
    document.title = heading.textContent + ' · Aula Ascenso'
    if (focus) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      heading.focus({ preventScroll: true })
    }
  }, [focus])

  const help = () => {
    if (session?.deadline) dispatch({ type: 'pause' })
    dispatch({ type: 'dialog', name: 'help' })
  }
  return (
    <>
      <Header {...{ font, dispatch, help }} />
      <main id="contenido" tabIndex={-1}>
        {warning && <p role="alert" className="wrap notice">El navegador ha limitado el almacenamiento. Tus avances podrían perderse al cerrar la página.</p>}
        {!session ? <Home {...{ config, bank, history, dispatch }} />
          : session.finishedAt ? <Results {...{ session, bank, dispatch }} />
          : <Session {...{ session, bank, dispatch }} />}
      </main>
      {dialog && <Dialogs key={dialog} name={dialog} {...{ session, dispatch }} />}
    </>
  )
}
