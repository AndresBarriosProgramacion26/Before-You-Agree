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
  results[name] = { topics, highlights: highlights.map(({id, quote, summary}) => ({id, quote, summary})) }
}
process.stdout.write(JSON.stringify(results))
