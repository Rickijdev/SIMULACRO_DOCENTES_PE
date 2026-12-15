import { addToHistory, canRestore, startSession, updateSession } from './session.js'
import { DURATIONS, MODES, scaleFor } from './bank.js'

export const DEFAULT_SIZE = 19
export const MIN_SIZE = 18
export const MAX_SIZE = 32

export const keys = {
  settings: 'aula-ascenso:settings:v1',
  history: 'aula-ascenso:history:v1',
  ongoing: 'aula-ascenso:active:v1',
}

function read(storage, key) {
  try { return JSON.parse(window[storage].getItem(key)) } catch { return null }
}

export function save(storage, key, value) {
  try {
    if (value == null) window[storage].removeItem(key)
    else window[storage].setItem(key, JSON.stringify(value))
    return true
  } catch { return false }
}

export function initialState(bank) {
  const settings = read('localStorage', keys.settings)
  const saved = read('localStorage', keys.history)
  const active = read('sessionStorage', keys.ongoing)
  const config = settings?.config
  const profile = bank.profiles.find(p => p.key === config?.profile) ?? bank.profiles[0]
  const history = Array.isArray(saved)
    ? saved.filter(s => canRestore(s, bank) && !!s.finishedAt).slice(0, 10)
    : []
  const session = canRestore(active, bank) && !active.finishedAt && !history.some(s => s.id === active.id)
    ? active : null
  return {
    font: Number.isInteger(settings?.font) && settings.font >= MIN_SIZE && settings.font <= MAX_SIZE
      ? settings.font : DEFAULT_SIZE,
    config: {
      profile: profile?.key ?? '',
      level: scaleFor(config?.level)?.level ?? 2,
      mode: Object.hasOwn(MODES, config?.mode) ? config.mode : 'practice',
      topic: profile?.questions.some(q => q.tema === config?.topic) ? config.topic : '',
      minutes: DURATIONS.includes(config?.minutes) ? config.minutes : 3,
      count: Number.isInteger(config?.count) && config.count > 0 ? config.count : 0,
    },
    history, session, dialog: null, focus: 0,
  }
}

export function reducer(state, action) {
  const { session, history, config } = state
  const next = { ...state, dialog: null, focus: state.focus + 1 }
  switch (action.type) {
    case 'size':
      return { ...state, font: Math.max(MIN_SIZE, Math.min(MAX_SIZE, action.value)) }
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
