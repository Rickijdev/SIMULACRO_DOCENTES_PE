import { addToHistory, canRestore, startSession, updateSession } from './session.js'
import { DURATIONS, scaleFor } from './bank.js'

export const DEFAULT_SIZE = 19
export const MIN_SIZE = 18
export const MAX_SIZE = 32
export const fontKey = 'aula-ascenso:font:v2'
export const keysFor = label => ({
  settings: 'aula-ascenso:settings:v2:' + label,
  history: 'aula-ascenso:history:v2:' + label,
  ongoing: 'aula-ascenso:active:v2:' + label,
})

export function read(storage, key) {
  try { return JSON.parse(window[storage].getItem(key)) } catch { return null }
}

export function save(storage, key, value) {
  try {
    if (value == null) window[storage].removeItem(key)
    else window[storage].setItem(key, JSON.stringify(value))
    return true
  } catch { return false }
}

export function initialSize() {
  const chosen = read('localStorage', fontKey)
  return Number.isInteger(chosen) && chosen >= MIN_SIZE && chosen <= MAX_SIZE ? chosen : DEFAULT_SIZE
}

export function initialState(bank, preferredMode = 'practice') {
  const keys = keysFor(bank.label)
  const config = read('localStorage', keys.settings)
  const saved = read('localStorage', keys.history)
  const active = read('sessionStorage', keys.ongoing)
  const history = Array.isArray(saved)
    ? saved.filter(s => canRestore(s, bank) && !!s.finishedAt).slice(0, 10)
    : []
  const session = canRestore(active, bank) && !active.finishedAt && !history.some(s => s.id === active.id)
    ? active : null
  const specialty = bank.questions?.some(q => q.especialidad === config?.specialty) ? config.specialty : ''
  return {
    config: {
      level: scaleFor(config?.level)?.level ?? 2,
      mode: preferredMode,
      specialty,
      topic: bank.questions?.some(q => (!specialty || q.especialidad === specialty) && q.tema === config?.topic) ? config.topic : '',
      minutes: DURATIONS.includes(config?.minutes) ? config.minutes : 3,
      count: Number.isInteger(config?.count) && config.count > 0 ? config.count : 60,
      practiceCount: Number.isInteger(config?.practiceCount) && config.practiceCount > 0 ? config.practiceCount : 10,
      exam: bank.forms?.find(f => f.id === config?.exam)?.id ?? bank.forms?.[0]?.id ?? '',
    },
    history, session, dialog: null, focus: 0,
  }
}

export function reducer(state, action) {
  const { session, history, config } = state
  const next = { ...state, dialog: null, focus: state.focus + 1 }
  switch (action.type) {
    case 'configure':
      return { ...state, config: { ...config, ...action.patch } }
    case 'start':
      return { ...next, session: startSession(action.bank, config, action.selection, action.now, action.id) }
    case 'open-history':
      return { ...next, session: action.record }
    case 'clear-history':
      return { ...next, history: [] }
    case 'home':
      return { ...next, session: null }
    case 'dialog':
      return { ...state, dialog: action.name }
    default: {
      const updated = updateSession(session, action)
      if (session === updated) return state
      if (updated.finishedAt) {
        return { ...next, session: updated, history: addToHistory(history, updated) }
      }
      if (['go', 'pause', 'resume'].includes(action.type)) return { ...next, session: updated }
      return { ...state, session: updated }
    }
  }
}
