import { MAX_QUESTIONS, MODES, POINTS, LETTERS, scaleFor, sample, profileLabel } from './bank.js'

export function startSession(bank, config, selection, now, id) {
  const { mode, level, topic, minutes } = config
  const items = mode === 'exam'
    ? selection.pool.slice(0, selection.count)
    : sample(selection.pool, selection.count)
  const time = mode === 'exam' ? minutes * items.length * 60_000 : 0
  return {
    id, mode, level, topic: mode === 'practice' ? topic : '',
    label: bank.label || profileLabel(items[0]),
    specialty: mode === 'practice' ? config.specialty || '' : '',
    exam: selection.exam?.id || '',
    examLabel: selection.exam?.label || '', 
    ids: items.map(q => q.id),
    versions: items.map(q => bank.versions.get(q.id)),
    answers: items.map(() => null),
    flags: items.map(() => false),
    index: 0,
    deadline: time ? now + time : null,
    pausedMs: null,
    finishedAt: null,
    timedOut: false,
  }
}

export function canRestore(s, bank) {
  return !!(s && typeof s.id === 'string' && Object.hasOwn(MODES, s.mode) && scaleFor(s.level)
    && typeof s.topic === 'string' && typeof s.label === 'string'
    && Array.isArray(s.ids) && s.ids.length > 0 && s.ids.length <= MAX_QUESTIONS
    && new Set(s.ids).size === s.ids.length
    && Number.isInteger(s.index) && s.index >= 0 && s.index < s.ids.length
    && [s.versions, s.answers, s.flags].every(a => Array.isArray(a) && a.length === s.ids.length)
    && s.ids.every((id, i) => bank.byId.has(id) && s.versions[i] === bank.versions.get(id)
      && (s.answers[i] === null || LETTERS.includes(s.answers[i])) && typeof s.flags[i] === 'boolean')
    && (s.finishedAt === null || (Number.isFinite(s.finishedAt) && s.finishedAt > 0 && s.finishedAt < 8.64e15))
    && [s.deadline, s.pausedMs].every(v => v === null || (Number.isFinite(v) && v > 0))
    && !(s.deadline && s.pausedMs))
}

export function score(s, bank) {
  const statuses = s.ids.map((id, i) => {
    if (s.answers[i] === null) return 'skipped'
    return s.answers[i] === bank.byId.get(id).respuestaCorrecta ? 'right' : 'wrong'
  })
  const count = key => statuses.filter(k => k === key).length
  const right = count('right')
  const scale = scaleFor(s.level)
  return {
    statuses, total: s.ids.length, scale, right, wrong: count('wrong'), skipped: count('skipped'),
    points: right * POINTS, missing: Math.max(0, scale.correct - right),
  }
}

export function asClock(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const mm = Math.floor(seconds / 60) % 60
  const parts = hours ? [hours, mm, seconds % 60] : [mm, seconds % 60]
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}

export function finish(s, now, timedOut = false) {
  return { ...s, finishedAt: timedOut ? s.deadline : now, timedOut, deadline: null, pausedMs: null }
}

export function updateSession(s, action) {
  if (!s || s.finishedAt) return s
  const { now, type } = action
  // The deadline remains authoritative even when the tab has been throttled.
  if (s.deadline && now >= s.deadline) return finish(s, now, true)
  if (s.pausedMs && type !== 'resume') return s
  const i = s.index
  switch (type) {
    case 'answer': {
      if (s.mode !== 'exam' && s.answers[i] !== null) return s
      if (!LETTERS.includes(action.value) && !(action.value === null && s.mode === 'exam')) return s
      return { ...s, answers: s.answers.map((answer, j) => j === i ? action.value : answer) }
    }
    case 'flag':
      return s.mode === 'exam' ? { ...s, flags: s.flags.map((flag, j) => j === i ? !flag : flag) } : s
    case 'go':
      return Number.isInteger(action.index) && action.index >= 0 && action.index < s.ids.length
        ? { ...s, index: action.index } : s
    case 'pause':
      return s.deadline ? { ...s, pausedMs: s.deadline - now, deadline: null } : s
    case 'resume':
      return s.pausedMs ? { ...s, deadline: now + s.pausedMs, pausedMs: null } : s
    case 'finish':
      return finish(s, now)
    default:
      return s
  }
}

export function addToHistory(history, session) {
  return [session, ...history.filter(s => s.id !== session.id)].slice(0, 10)
}
