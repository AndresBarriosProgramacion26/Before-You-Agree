// Run from the checkout root. No browser, network or customer data.
require('../locale.js')
require('../../extension/engine.js')
const fs = require('node:fs')
const path = require('node:path')
const cases = require('./cases.js')
const accepted = require('./known-failures.json')
const rows = new Map(), failures = [], ids = new Set()
function assess({family,input,expect}) {
  if (family==='cookies') {
    const actual=Policy.cookies('',[input]).filter(c=>c.button).map(c=>c.name)
    return actual.length===1 && actual[0]===expect
  }
  if (Array.isArray(input)) {
    const [old,current,email] = input
    const {groups} = Policy.diff(old,current)
    if (email) {
      if (groups.length!==1) return false
      const state = {}
      const note = Policy.announcement(groups[0],email,state)
      return expect.exact ? note.startsWith('New wording') && !state.missing : state.missing===true
    }
    const labels = groups.map(Policy.changeSummary).sort()
    return JSON.stringify(labels)===JSON.stringify([...expect].sort())
  }
  const highlights=Policy.highlights(input)
  if (expect.none) return !highlights.length && !Policy.find(input).length
  return highlights.some(h=>h.id===expect.topic && h.quote.length && input.includes(h.quote) &&
    expect.contains.every(part=>h.summary.includes(part)))
}
for (const entry of cases) {
  if (ids.has(entry.id)) throw Error('Duplicate case '+entry.id)
  ids.add(entry.id)
  const row=rows.get(entry.family)||[0,0]
  row[1]++
  if (assess(entry)) row[0]++
  else failures.push(entry.id)
  rows.set(entry.family,row)
}
const report = [
  '# Synthetic accuracy checks','',
  'English and Bokmål inputs, English interface. These are correlated, developer-authored examples. A pass checks the expectation in [cases.js](../tests/accuracy/cases.js). It does not measure accuracy on unseen policies or certify a legal interpretation.','',
  '| Family | Passed | Cases |','| --- | ---: | ---: |',
  ...[...rows].map(([key,[passed,total]])=>'| '+key+' | '+passed+' | '+total+' |'),
  '| **Total** | **'+(cases.length-failures.length)+'** | **'+cases.length+'** |','',
  '## Known failures','',...(failures.length ? failures.map(id=>'- '+id) : ['No outstanding failures in this synthetic set. See the [public policy study](PUBLIC-POLICIES.md) for real-world limitations.']),'',
  '## Method','',
  'Run **node tests/accuracy/run.js** from the repository root. Add --write to update this report. The required test job checks the report and the individual [known failures](../tests/accuracy/known-failures.json). Diagnose changes case by case. Remove resolved failures and add a regression test. Explain any new exception in review.','',
  'Highlights must include the expected detail in the same finding and quote text from the input. Unrelated examples should produce no matches. Cookie cases check one button label at a time. Comparison cases check the set of change labels. Notice cases distinguish exact wording from a number attached to another record type. See the unit tests for source pairing and ambiguous wording.','',
  'Counts include repeated sentence patterns with different subjects, actors, prices and durations. Cases used to design rules are regression tests. Independent review, unseen documents, extraction, browser interaction and real-world precision and recall require separate evaluation.',''
].join('\n')
const file=path.resolve(__dirname,'../../docs/ACCURACY.md')
console.log(report)
if (process.argv.includes('--write')) fs.writeFileSync(file,report)
if (process.argv.includes('--check') && fs.readFileSync(file,'utf8')!==report) {
  console.error('Refresh docs/ACCURACY.md with --write')
  process.exitCode=1
}
if (JSON.stringify([...failures].sort())!==JSON.stringify([...accepted].sort())) {
  console.error('Unexpected failures:',failures.filter(id=>!accepted.includes(id)))
  console.error('Resolved or removed cases:',accepted.filter(id=>!failures.includes(id)))
  process.exitCode=1
}
