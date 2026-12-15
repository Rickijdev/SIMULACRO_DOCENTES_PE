import { useId, useLayoutEffect, useRef } from 'react'
import { ChevronDown, CircleHelp, X } from 'lucide-react'
import { DEFAULT_SIZE, MAX_SIZE, MIN_SIZE } from '../lib/state'

export function Header({ font, dispatch, help }) {
  const top = useRef(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const measure = () => root.style.setProperty('--header-height', top.current.offsetHeight + 'px')
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(top.current)
    return () => observer.disconnect()
  }, [])
  const adjust = value => dispatch({ type: 'size', value })
  return (
    <>
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <header className="site-header" ref={top}>
        <div className="wrap header-row">
          <div className="brand">
            <img src="./aula.svg" alt="" width="60" height="54" />
            <span>Aula<span className="brand-color"> Ascenso</span></span>
          </div>
          <div className="size-tools" role="group" aria-label="Tamaño de letra">
            <span className="size-title" aria-hidden="true">Tamaño de letra</span>
            <div className="size-buttons">
              <button type="button" aria-label="A- Disminuir letra" disabled={font <= MIN_SIZE}
                data-selected={font < DEFAULT_SIZE} onClick={() => adjust(font === MAX_SIZE ? MAX_SIZE - 1 : font - 2)}>A-</button>
              <button type="button" data-selected={font === DEFAULT_SIZE}
                aria-label="Normal, restablecer tamaño de letra" onClick={() => adjust(DEFAULT_SIZE)}>Normal</button>
              <button type="button" aria-label="A+ Aumentar letra" disabled={font >= MAX_SIZE}
                data-selected={font > DEFAULT_SIZE} onClick={() => adjust(font === MIN_SIZE ? DEFAULT_SIZE : font + 2)}>A+</button>
            </div>
            <span className="sr-only" role="status">{'Tamaño de letra ' + font + ' píxeles'}</span>
          </div>
          <div className="help-slot">
            <button type="button" className="link-button" onClick={help} aria-haspopup="dialog">
              <CircleHelp />Ayuda
            </button>
          </div>
        </div>
      </header>
    </>
  )
}

export function SelectField({ label, value, onChange, icon: Icon, note, options, ...props }) {
  const id = useId()
  return (
    <div className="field">
      <div className="field-row">
        <label htmlFor={id}>{label}</label>
        {note && <span className="field-note" role="status">{note}</span>}
      </div>
      <div className={'select-box' + (Icon ? ' with-icon' : '')}>
        {Icon && <Icon className="select-icon" />}
        <span className="select-value" aria-hidden="true">{options.find(([key]) => key === value)?.[1]}</span>
        <select id={id} value={value} onChange={e => onChange(e.target.value)} {...props}>
          {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
        <ChevronDown className="select-arrow" />
      </div>
    </div>
  )
}

export function Dialog({ title, children, close, actions }) {
  const ref = useRef(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('h2').focus({ preventScroll: true })
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close() }}>
      <div className="dialog-body">
        <h2 tabIndex={-1} id={titleId}>{title}</h2>
        {children}
        <div className="dialog-actions">
          {actions ?? <button type="button" className="btn primary" onClick={close}><X />Cerrar ayuda</button>}
        </div>
      </div>
    </dialog>
  )
}
