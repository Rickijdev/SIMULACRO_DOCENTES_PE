import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { LETTERS, loadLevel, selectQuestions, reviewMistakes } from '../src/lib/bank.js'
import { startSession, score, updateSession } from '../src/lib/session.js'
import { initialState, keysFor } from '../src/lib/state.js'

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)))
const keys = read('./keys.json')
const figures = new Set()
const labels = ['primaria', 'inicial']
for (const label of labels) {
  const data = read('../src/data/' + label + '.json')
  const bank = loadLevel(data)
  test(label + ' · preguntas, alternativas, casos, imágenes y explicaciones', () => {
    assert.deepEqual(bank.invalid, [])
    assert.equal(bank.examItems, 180)
    const distinct = label === 'primaria' ? 178 : 175
    assert.equal(bank.questions.length, distinct)
    assert.equal(bank.forms.length, 6)
    assert.equal(new Set(bank.questions.map(q => q.id)).size, distinct)
    assert.ok(bank.questions.every(q => !q.equivalente))
    for (const q of bank.byId.values()) {
      if (q.equivalente) {
        const base = bank.byId.get(q.equivalente)
        assert.ok(base && !base.equivalente)
        assert.equal(base.respuestaCorrecta, q.respuestaCorrecta)
        assert.equal(base.tema, q.tema)
      }
    }
    for (const q of bank.byId.values()) {
      if (q.caso) assert.ok(q.contexto?.trim().length, q.id)
      if (q.imagenUrl) {
        assert.ok(q.imagenAlt?.trim().length, q.id)
        assert.ok(existsSync(new URL('../public/' + q.imagenUrl, import.meta.url)), q.imagenUrl)
        figures.add(q.imagenUrl)
      }
      assert.deepEqual(Object.keys(q.alternativas).sort(), LETTERS, q.id)
      assert.deepEqual(Object.keys(q.explicacionDistractores).sort(), LETTERS.filter(k => k !== q.respuestaCorrecta), q.id)
      const feedback = [q.explicacionCorrecta, ...Object.values(q.explicacionDistractores)]
      assert.equal(new Set(feedback).size, 3, q.id)
      assert.ok(feedback.every(t => t.length > 20 && !t.includes('�')), q.id)
      assert.equal(new Set(Object.values(q.alternativas)).size, 3, q.id)
    }
    for (const year of [2021, 2023, 2024]) {
      const forms = bank.forms.filter(f => f.year === year)
      assert.equal(forms.length, 2)
      const sets = forms.map(f => new Set(f.questions.map(q => q.equivalente || q.id)))
      assert.deepEqual(sets[0], sets[1])
      assert.equal(sets[0].size, 60)
      assert.ok(forms.every(f => f.questions.every(q => q.anio === year)))
    }
  })
  for (const f of bank.forms) {
    test(label + ' · cotejo de las 60 claves en ' + f.label, () => {
      const config = { ...initialState(bank, 'exam').config, exam: f.id }
      const start = options => startSession(bank, options, selectQuestions(bank, options), 100, 't')
      const s = start(config)
      assert.equal(s.ids.length, 60)
      assert.deepEqual(s.ids, f.questions.map(q => q.id))
      assert.equal(s.deadline, 100 + 180 * 60000)
      assert.equal(s.ids.map(id => bank.byId.get(id).respuestaCorrecta).join(''), keys[f.id])
      assert.equal(score({ ...s, answers: [...keys[f.id]] }, bank).points, 90)
      const short = start({ ...config, count: 7, minutes: 2 })
      assert.deepEqual(short.ids, s.ids.slice(0, 7))
      assert.equal(short.deadline, 100 + 14 * 60_000)
    })
  }
  test(label + ' · repaso sin duplicados y práctica por tema', () => {
    const q = [...bank.byId.values()].find(q => q.equivalente) || bank.questions[0]
    const right = q.respuestaCorrecta
    const wrong = LETTERS.find(l => l !== right)
    const record = (answer, id = q.id) => ({ ids: [id], answers: [answer] })
    const attempts = [record(null), record(wrong), record(wrong, q.equivalente)]
    assert.deepEqual(reviewMistakes(bank, attempts), [q])
    const options = { ...initialState(bank).config, mode: 'retry' }
    const s = startSession(bank, options, selectQuestions(bank, options, attempts), 0, 't')
    assert.equal(s.deadline, null)
    const picked = updateSession(s, { type: 'answer', value: right })
    assert.equal(updateSession(picked, { type: 'answer', value: wrong }).answers[0], right)
    assert.equal(reviewMistakes(bank, [record(right, q.equivalente), ...attempts]).length, 0)
    const pool = selectQuestions(bank, { mode: 'practice', topic: q.tema }).pool
    assert.ok(pool.length && pool.every(row => row.tema === q.tema && !row.equivalente))
  })
}
test('doce cuadernillos, diecisiete figuras y espacios separados por nivel', () => {
  assert.equal(Object.keys(keys).length, 12)
  assert.equal(figures.size, 17)
  assert.notEqual(keysFor('Primaria').history, keysFor('Inicial').history)
})

test('la especialidad adicional solo aparece en las prácticas de su nivel', () => {
  const data = read('../src/data/primaria.json')
  const custom = { ...loadLevel(data).questions[0], id: 'ejemplo', especialidad: 'Educación Física', tema: 'Motricidad' }
  const bank = loadLevel(data, [custom, { ...custom, id: 'otro', nivel: 'Inicial' }])
  const setup = selectQuestions(bank, { mode: 'practice', specialty: custom.especialidad })
  assert.deepEqual(setup.specialties, ['Educación Física', 'Primaria'])
  assert.deepEqual(setup.topics, ['Motricidad'])
  assert.equal(setup.pool.length, 1)
  assert.equal(setup.pool[0].id, custom.id)
  assert.ok(bank.forms.every(f => f.questions.every(q => q.id !== custom.id)))
})
