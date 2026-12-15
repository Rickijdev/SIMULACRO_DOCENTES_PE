import { useCallback, useEffect, useLayoutEffect, useReducer, useState } from 'react'
import { Header } from './Controls'
import Dialogs from './Dialogs'
import Home from './Home'
import Session from './Session'
import Results from './Results'
import { initialState, keysFor, reducer, save } from '../lib/state'

function useStorage(label, { config, session, history }) {
  const [warning, setWarning] = useState(false)
  const keys = keysFor(label)
  useEffect(() => {
    if (!save('localStorage', keys.settings, config)) setWarning(true)
  }, [config, keys.settings])
  useEffect(() => {
    if (!save('localStorage', keys.history, history)) setWarning(true)
  }, [history, keys.history])
  useEffect(() => {
    if (!save('sessionStorage', keys.ongoing, session?.finishedAt ? null : session)) setWarning(true)
  }, [session, keys.ongoing])
  return warning
}

export default function Workspace({ bank, preferredMode, font, setFont }) {
  const [state, send] = useReducer(reducer, bank, data => initialState(data, preferredMode))
  const { config, session, history, dialog, focus } = state
  const warning = useStorage(bank.label, state)
  const dispatch = useCallback(action => send({ ...action, now: Date.now() }), [])
  useLayoutEffect(() => {
    const heading = document.querySelector('[data-focus]')
    document.title = (heading?.textContent || bank.label) + ' · Aula Ascenso'
    window.scrollTo(0, 0)
    heading?.focus({ preventScroll: true })
  }, [focus, bank.label])
  const help = () => {
    if (session?.deadline) dispatch({ type: 'pause' })
    dispatch({ type: 'dialog', name: 'help' })
  }

  return (
    <>
      <Header active={bank.label} {...{ font, setFont, session, help }} />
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
