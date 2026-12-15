export const LETTERS = ['a', 'b', 'c']
export const MAX_QUESTIONS = 60
export const POINTS = 1.5
export const SCALES = [36, 38, 40, 42, 44, 46, 46].map((correct, i) => ({
  level: i + 2, correct, points: correct * POINTS,
}))
export const MODES = { practice: 'Práctica por tema', exam: 'Simulacro', retry: 'Repaso de errores' }
export const DURATIONS = [1, 2, 3, 4, 5, 6, 10, 15, 30, 0]
export const scaleFor = level => SCALES.find(s => s.level === level)
export const profileKey = q => JSON.stringify([q.nivel, q.especialidad])
export const profileLabel = q => q.nivel === q.especialidad ? q.nivel : [q.nivel, q.especialidad].join(' · ')
export const number = n => n.toLocaleString('es-PE').replace('.', ',')
export const quantity = (n, singular, plural = singular + 's') => [n, n === 1 ? singular : plural].join(' ')
export const pluralQuestions = n => quantity(n, 'pregunta')
export const sortEs = (a, b) => a.localeCompare(b, 'es-PE', { numeric: true })
export const sourceLabel = s => [s.label, s.specialty, s.examLabel || s.topic || MODES[s.mode]].filter(Boolean).join(' · ')

const hasText = value => typeof value === 'string' && value.trim().length > 0

export function validQuestion(q) {
  return q && [q.id, q.nivel, q.especialidad, q.tema, q.enunciado, q.explicacionCorrecta].every(hasText)
    && LETTERS.includes(q.respuestaCorrecta)
    && LETTERS.every(k => hasText(q.alternativas?.[k])
      && (k === q.respuestaCorrecta || hasText(q.explicacionDistractores?.[k])))
    && (q.contexto == null || hasText(q.contexto))
    && (q.imagenUrl == null || hasText(q.imagenUrl))
    && (q.imagenAlt == null || hasText(q.imagenAlt))
}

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

// Una pregunta se guarda una sola vez. Cada forma enumera sus identificadores
// en el orden exacto de impresión. Los textos compartidos se expanden en memoria.
export function loadLevel(data, extra = []) {
  const all = data.preguntas.map(q => ({
    ...q, nivel: data.nivel, especialidad: data.nivel,
    contexto: q.caso ? data.contextos[q.caso] : q.contexto,
  }))
  // Algunas formas varían en una palabra. Solo se almacenan los campos que cambian.
  const originals = new Map(all.map(q => [q.id, q]))
  const variantId = (form, id) => form.variantes?.[id] ? id + '-' + form.forma : id
  for (const form of data.examenes) {
    for (const [id, patch] of Object.entries(form.variantes || {})) {
      all.push({ ...originals.get(id), ...patch, id: variantId(form, id), equivalente: originals.get(id).equivalente || id })
    }
  }
  const bank = createBank([...all, ...extra.filter(q => q?.nivel === data.nivel)])
  const forms = data.examenes.map(form => {
    const questions = form.orden.map(id => bank.byId.get(variantId(form, id)))
    if (questions.some(q => !q) || new Set(form.orden).size !== MAX_QUESTIONS || questions.length !== MAX_QUESTIONS) {
      throw new Error('El cuadernillo está incompleto. Revisa ' + form.id)
    }
    return { id: form.id, year: form.anio, form: form.forma, label: form.anio + ' · Forma ' + form.forma, questions }
  })
  const unique = new Map()
  for (const q of bank.byId.values()) {
    if (!unique.has(q.equivalente || q.id)) unique.set(q.equivalente || q.id, q)
  }
  return { ...bank, label: data.nivel, forms, examItems: data.preguntas.length, questions: [...unique.values()] }
}

// El último intento contestado prevalece sobre los anteriores. Una omisión
// no elimina un error y un acierto posterior lo retira del repaso.
export function reviewMistakes(bank, history) {
  const latest = new Map()
  for (const session of history) {
    session.ids.forEach((id, index) => {
      const q = bank.byId.get(id)
      const answer = session.answers[index]
      if (!answer || !q) return
      const key = q.equivalente || id
      if (!latest.has(key)) latest.set(key, answer === q.respuestaCorrecta ? null : q)
    })
  }
  return [...latest.values()].filter(Boolean)
}

export function selectQuestions(profile, config, history = []) {
  const source = profile?.questions ?? []
  const specialties = [...new Set(source.map(q => q.especialidad).filter(Boolean))].sort(sortEs)
  const all = config.mode === 'practice' && config.specialty
    ? source.filter(q => q.especialidad === config.specialty) : source
  const topics = [...new Set(all.map(q => q.tema))].sort(sortEs)
  const exam = config.mode === 'exam' ? profile?.forms?.find(f => f.id === config.exam) ?? profile?.forms?.[0] : null
  let pool = exam?.questions ?? all
  if (config.mode === 'practice' && config.topic) pool = pool.filter(q => q.tema === config.topic)
  if (config.mode === 'retry') pool = reviewMistakes(profile, history)
  const max = Math.min(MAX_QUESTIONS, pool.length)
  const limit = config.mode === 'exam' ? config.count : config.practiceCount
  const count = limit ? Math.min(max, limit) : max
  return { topics, specialties, pool, count, max, exam }
}

export function sample(pool, count, random = Math.random) {
  const questions = [...pool]
  if (count >= pool.length) return questions
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(random() * (pool.length - i))
    ;[questions[i], questions[j]] = [questions[j], questions[i]]
  }
  return questions.slice(0, count)
}
