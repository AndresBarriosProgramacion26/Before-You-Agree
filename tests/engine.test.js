require('./locale.js')
const { test } = require('node:test')
const assert = require('node:assert/strict')
require('../extension/engine.js')

test('preserve negation and exceptions in the original quotation', () => {
  const text = 'We do not train AI models on private uploads unless you opt in.'
  assert.deepEqual(Policy.find(text)[0].quotes, [text])
  assert.equal(Policy.find('Nothing recognized here.').length, 0)
})
test('watch list moves matches up without suppressing other matches', () => {
  const matches = Policy.find('AI. We retain data.', ['retention'])
  assert.deepEqual(matches.map(t => t.id), ['retention','ai'])
})
test('recognize some Norwegian legal wording', () => {
  assert.deepEqual(Policy.find('Vi deler dine opplysninger med tredjeparter.').map(t => t.id), ['sharing'])
  assert.equal(Policy.cookies('Kun nødvendige informasjonskapsler.', ['Avvis alle'])[1].button, 'Avvis alle')
})
test('compare exact clauses including small numerical changes', () => {
  const diff = Policy.diff('We retain data for 30 days.', 'We retain data for 365 days. We train AI models.')
  assert.equal(diff.groups.length, 2)
  assert.deepEqual(diff.removed, ['We retain data for 30 days.'])
  assert.equal(diff.added.length, 2)
  assert.equal(Policy.changeSummary(diff.groups[0]),'Time period changed from 30 days to 365 days')
  assert.equal(Policy.changeSummary(diff.groups[1]),'New wording')
})
test('do not infer a deadline change across different conditions', () => {
  const diff = Policy.diff('We retain data for 30 days.', 'We retain backups for 90 days.')
  assert.equal(Policy.changeSummary(diff.groups[0]), 'Wording changed')
})
test('ignore line moves and redundant spaces, preserve duplicate counts', () => {
  const diff = Policy.diff('A. B. B.', 'B.\n  A.')
  assert.deepEqual(diff.removed, ['B.'])
  assert.deepEqual(diff.added, [])
  assert.equal(diff.groups[0].id,'other')
})
test('compare all text even without matched topics', () => {
  const diff = Policy.diff('One thing.', 'A different thing.')
  assert.deepEqual(diff.groups[0].after, ['A different thing.'])
})
test('do not invent consequences for unlabeled actions', () => {
  const choices = Policy.cookies('Cookies for analytics.\nAccept all\nReject all', ['Accept all','Reject all'])
  assert.deepEqual(choices[1].evidence, [])
  assert.equal(choices[2].button, undefined)
})
test('retain multiple topics for the announcement check', () => {
  const diff = Policy.diff('', 'We share your data with third parties for AI training.', ['sharing'])
  assert.equal(diff.groups[0].pinned, true)
  assert.deepEqual([...diff.groups[0].tags], ['ai','sharing'])
})
