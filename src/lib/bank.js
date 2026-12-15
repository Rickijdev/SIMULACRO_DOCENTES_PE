export const LETTERS = ['a', 'b', 'c']
export const MAX_QUESTIONS = 60
export const POINTS = 1.5
export const SCALES = [36, 38, 40, 42, 44, 46, 46].map((correct, i) => ({
  level: i + 2, correct, points: correct * POINTS,
}))
export const MODES = { practice: 'Práctica por tema', exam: 'Simulacro real' }
export const DURATIONS = [1, 2, 3, 4, 5, 6, 10, 15, 30, 0]
export const scaleFor = level => SCALES.find(s => s.level === level)
export const profileKey = q => JSON.stringify([q.nivel, q.especialidad])
export const profileLabel = q => q.nivel === q.especialidad ? q.nivel : [q.nivel, q.especialidad].join(' · ')
export const number = n => n.toLocaleString('es-PE').replace('.', ',')
export const quantity = (n, singular, plural = singular + 's') => [n, n === 1 ? singular : plural].join(' ')
export const pluralQuestions = n => quantity(n, 'pregunta')
export const sortEs = (a, b) => a.localeCompare(b, 'es-PE', { numeric: true })

const hasText = value => typeof value === 'string' && value.trim().length > 0

export function validQuestion(q) {
  return q && [q.id, q.nivel, q.especialidad, q.tema, q.enunciado, q.explicacionCorrecta].every(hasText)
    && LETTERS.includes(q.respuestaCorrecta)
    && LETTERS.every(k => hasText(q.alternativas?.[k])
      && (k === q.respuestaCorrecta || hasText(q.explicacionDistractores?.[k])))
    && (q.imagenUrl == null || hasText(q.imagenUrl))
    && (q.imagenAlt == null || hasText(q.imagenAlt))
}

// Fingerprint only for detecting edits to the local bank between sessions.
function fingerprint(row) {
  const serialized = JSON.stringify(row)
  let h = 2166136261
  for (let i = 0; i < serialized.length; i++) {
    h = Math.imul(h ^ serialized.charCodeAt(i), 16777619)
  }
  return (h >>> 0).toString(36)
}

export function createBank(data) {
  const byId = new Map()
  const versions = new Map()
  const groups = new Map()
  const invalid = []
  if (!Array.isArray(data)) return { byId, versions, profiles: [], invalid: [1] }
  data.forEach((q, i) => {
    if (!validQuestion(q) || byId.has(q.id)) {
      invalid.push(i + 1)
      return
    }
    const key = profileKey(q)
    if (!groups.has(key)) groups.set(key, { key, label: profileLabel(q), questions: [] })
    groups.get(key).questions.push(q)
    byId.set(q.id, q)
    versions.set(q.id, fingerprint(q))
  })
  const profiles = Array.from(groups.values()).sort((a, b) => sortEs(a.label, b.label))
  return { byId, versions, profiles, invalid }
}

export function selectQuestions(profile, config) {
  const all = profile?.questions ?? []
  const topics = [...new Set(all.map(q => q.tema))].sort(sortEs)
  const pool = config.mode === 'practice' && config.topic
    ? all.filter(q => q.tema === config.topic) : all
  const max = Math.min(MAX_QUESTIONS, pool.length)
  const count = config.mode === 'exam' && config.count ? Math.min(max, config.count) : max
  return { topics, pool, count, max }
}

// Sample without replacement. Small banks keep their teaching sequence.
export function sample(pool, count, random = Math.random) {
  const questions = [...pool]
  if (count >= pool.length) return questions
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i))
    ;[questions[i], questions[j]] = [questions[j], questions[i]]
  }
  return questions.slice(0, count)
}
