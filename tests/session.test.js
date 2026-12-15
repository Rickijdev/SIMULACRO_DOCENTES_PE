import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createBank, loadLevel, selectQuestions, sample, SCALES } from '../src/lib/bank.js'
import { addToHistory, asClock, canRestore, score, startSession, updateSession } from '../src/lib/session.js'
import { reducer, initialState, keysFor, save, initialSize, MIN_SIZE, MAX_SIZE } from '../src/lib/state.js'

const questions = loadLevel(JSON.parse(readFileSync(new URL('../src/data/primaria.json', import.meta.url)))).questions.slice(0, 2)
const bank = createBank(questions)
const now = 1740000000000
const config = { mode: 'exam', topic: '', minutes: 3, level: 2, count: 0 }
const start = (changes = {}) => {
  const options = { ...config, ...changes }
  return startSession(bank, options, selectQuestions(bank.profiles[0], options), now, 'demo')
}
const step = (s, type, params = {}) => updateSession(s, { type, now: now + 1000, ...params })

test('el banco tiene perfiles y preguntas válidas, sin identificadores duplicados', () => {
  assert.ok(bank.profiles.length)
  assert.deepEqual(bank.invalid, [])
  assert.equal(bank.byId.size, questions.length)
})

test('se descartan registros repetidos, sin alternativa o sin explicación de un distractor', () => {
  const q = questions[0]
  const parsed = createBank([q, q, { ...q, id: '1', explicacionDistractores: {} },
    { ...q, id: '2', alternativas: {} }, null])
  assert.equal(parsed.byId.size, 1)
  assert.deepEqual(parsed.invalid, [2, 3, 4, 5])
})

test('al cambiar el perfil se aíslan temas y especialidades', () => {
  const q = questions[0]
  const math = { ...q, id: 's', nivel: 'Secundaria', especialidad: 'Matemática' }
  const { profiles } = createBank([q, math, { ...math, id: 't', tema: 'Geometría' }])
  assert.equal(profiles.length, 2)
  const profile = profiles.find(p => p.label === 'Secundaria · Matemática')
  const options = { ...config, topic: 'Geometría' }
  assert.equal(selectQuestions(profile, options).count, 2)
  assert.equal(selectQuestions(profile, { ...options, mode: 'practice' }).count, 1)
})

test('el simulacro limita el tamaño a 60 y el muestreo no repite preguntas', () => {
  const profile = { questions: Array.from({ length: 75 }, (_, i) => ({ id: String(i), tema: 'T' })) }
  const { count, pool } = selectQuestions(profile, config)
  assert.equal(count, 60)
  assert.equal(new Set(sample(pool, count, () => .5).map(q => q.id)).size, count)
  assert.equal(selectQuestions(profile, { ...config, count: 15 }).count, 15)
  assert.equal(pool[0].id, '0')
})

test('mínimos de todas las escalas y exactitud en los límites', () => {
  assert.deepEqual(SCALES.map(s => [s.level, s.correct, s.points]), [
    [2, 36, 54], [3, 38, 57], [4, 40, 60], [5, 42, 63],
    [6, 44, 66], [7, 46, 69], [8, 46, 69],
  ])
  const ids = Array.from({ length: 60 }, (_, i) => 'q' + i)
  const generated = createBank(ids.map(id => ({ ...questions[0], id })))
  for (const scale of SCALES) {
    for (const n of [0, scale.correct - 1, scale.correct, 60]) {
      const answers = ids.map((_, i) => i < n ? questions[0].respuestaCorrecta : null)
      const r = score({ ids, level: scale.level, answers }, generated)
      assert.equal(r.points, n * 1.5)
      assert.equal(r.missing, Math.max(0, scale.correct - n))
    }
  }
})

test('la práctica retiene el primer intento, sin cronómetro ni marcas', () => {
  const s = start({ mode: 'practice' })
  const picked = step(s, 'answer', { value: 'a' })
  assert.equal(s.deadline, null)
  assert.equal(step(picked, 'answer', { value: 'b' }).answers[0], 'a')
  assert.equal(step(picked, 'flag').flags[0], false)
})

test('el simulacro permite corregir o quitar una respuesta sin perder marcas', () => {
  const s = step(start(), 'answer', { value: 'b' })
  const flagged = step(s, 'flag')
  const changed = step(flagged, 'answer', { value: 'a' })
  assert.equal(changed.answers[0], 'a')
  const cleared = step(changed, 'answer', { value: null })
  assert.equal(cleared.answers[0], null)
  assert.equal(cleared.flags[0], true)
  assert.equal(step(cleared, 'flag').flags[0], false)
  assert.equal(step(cleared, 'go', { index: -1 }).index, 0)
  assert.equal(step(cleared, 'go', { index: cleared.ids.length }).index, 0)
})

test('errores y omisiones no penalizan ni se agrupan al revisar', () => {
  const ids = ['p1', 'p2', 'p3']
  const generated = createBank(ids.map(id => ({ ...questions[0], id })))
  const right = questions[0].respuestaCorrecta
  const answers = [right, right === 'a' ? 'b' : 'a', null]
  const result = score({ ids, level: 2, answers }, generated)
  assert.deepEqual(result.statuses, ['right', 'wrong', 'skipped'])
  assert.equal(result.points, 1.5)
  assert.equal(result.missing, 35)
})

test('el reloj parte de la cantidad elegida, conserva los milisegundos y permite desactivar el límite', () => {
  const s = start({ count: 1 })
  assert.equal(s.deadline, now + 180000)
  const paused = step(s, 'pause', { now: now + 1234 })
  assert.equal(paused.pausedMs, 178766)
  assert.strictEqual(step(paused, 'answer', { value: 'b' }), paused)
  const resumed = step(paused, 'resume', { now: now + 400000 })
  assert.equal(resumed.deadline, now + 400000 + 178766)
  assert.equal(start({ minutes: 0 }).deadline, null)
  assert.equal(asClock(180 * 60000), '03:00:00')
  assert.equal(asClock(1), '00:01')
  assert.equal(asClock(-999), '00:00')
})

test('al vencer se cierra el diálogo, no entran respuestas tardías y se guarda una sola vez', () => {
  const session = start()
  const state = { ...initialState(bank), session, dialog: 'finish' }
  const closed = reducer(state, { type: 'answer', value: 'c', now: session.deadline })
  assert.equal(closed.session.timedOut, true)
  assert.equal(closed.session.answers[0], null)
  assert.equal(closed.dialog, null)
  assert.equal(closed.history.length, 1)
  assert.equal(reducer(closed, { type: 'expire', now: session.deadline + 5000 }).history.length, 1)
  assert.equal(step(session, 'expire', { now: session.deadline + 20000 }).finishedAt, session.deadline)
})

test('el historial mantiene diez intentos recientes y evita duplicados', () => {
  const saved = step(start(), 'finish')
  let history = []
  for (let i = 0; i < 12; i++) history = addToHistory(history, { ...saved, id: String(i) })
  assert.equal(history.length, 10)
  assert.equal(history[0].id, '11')
  assert.equal(history.at(-1).id, '2')
  assert.equal(addToHistory(history, history[0])[1].id, '10')
})

test('la sesión solo se restaura frente a la misma versión de sus preguntas', () => {
  const s = start()
  assert.ok(canRestore(JSON.parse(JSON.stringify(s)), bank))
  assert.equal(canRestore({ ...s, answers: [] }, bank), false)
  assert.equal(canRestore(s, createBank([])), false)
  assert.equal(canRestore(s, createBank(questions.map(q => ({ ...q, enunciado: 'Modificado' })))), false)
})

test('con almacenamiento no disponible se puede iniciar y terminar sin cuenta', () => {
  assert.equal(save('localStorage', keysFor('Primaria').settings, {}), false)
  const state = initialState(bank)
  const active = reducer(state, {
    type: 'start', bank, selection: selectQuestions(bank.profiles[0], state.config), now, id: 'x',
  })
  assert.equal(reducer(active, { type: 'finish', now: now + 1000 }).history.length, 1)
})

test('la personalización de letra respeta el mínimo y el máximo', () => {
  assert.equal(initialSize(), 19)
  assert.equal(MIN_SIZE, 18)
  assert.equal(MAX_SIZE, 32)
  try {
    globalThis.window = { localStorage: { getItem: () => '25' } }
    assert.equal(initialSize(), 25)
    window.localStorage.getItem = () => '12'
    assert.equal(initialSize(), 19)
    window.localStorage.getItem = () => '36'
    assert.equal(initialSize(), 19)
  } finally { delete globalThis.window }
})
