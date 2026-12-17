// Re-evaluate local scanner text with today's rules, without contacting any sites.
const { readFileSync } = require('node:fs')
const assert = require('node:assert/strict')
require('../locale.js')
require('../../extension/engine.js')

const documents = JSON.parse(readFileSync(0, 'utf8'))
const results = {}
for (const [name, text] of Object.entries(documents)) {
  const topics = Object.fromEntries(Policy.find(text).map(t => [t.id, t.quotes]))
  const highlights = Policy.highlights(text, [], 12)
  assert.deepEqual(Policy.highlights(text), highlights.slice(0, 3), name)
  const source = text.normalize('NFC').trim().replace(/\s+/g,' ')
  for (const h of highlights) {
    assert.ok(Number.isInteger(h.sourceOffset) && source.startsWith(h.quote,h.sourceOffset),name)
    if (h.parts) {
      assert.equal(h.parts.map(p=>p.text).join(' '),h.quote,name)
      assert.equal(h.summary,h.quote,name)
    }
  }
  results[name] = { topics, highlights: highlights.map(({id, quote, summary, plain, explanation}) =>
    ({id, quote, summary, plain, explanation})) }
}
process.stdout.write(JSON.stringify(results))
