// Local diagnostic for the paired captures. No policy text leaves the machine.
const fs = require('node:fs')
const path = require('node:path')
require('../locale.js')
require('../../extension/engine.js')

const cases = [
  // service, topic, anchor, adjacent phrase, expected in the same highlight
  ['Cloudflare','sharing','sell or rent','will only share',true],
  ['Automattic','sharing','never directly sell','we may share',true],
  ['Slack','sharing','does not sell','may also share',true],
  ['Duolingo','retention','thirty (30) days','retain your IP address for longer',true],
  ['Slack','retention','may retain other information','after you have deactivated',true],
  ['EFF','sharing','does not sell','this restriction applies',true],
  ['StackOverflow','ai','they do not use the input','third-party GAI services',true],
  ['StackOverflow','ai','they do not use the input','do not use the output',true],
  ['Spotify','ai','this includes development','develop new features',true],
  ['Zoom','ads','analytics partners','these third-party partners',true],
  ['Dropbox','choices','opt out of agreement','within 30 days',true],
  ['Stripe','security','we use security measures','these measures include',true],
  ['Vimeo','choices','opt out of the arbitration','if you opt out of a change',true],
  ['Discord','retention','potential legal claims','court order',true],
  ['AliExpress','ads','users identified as minors','other purposes that are compatible',false],
  ['Stripe','sharing','we do not share mobile data','if you are an end user',false],
  ['Telegram','ads','use the contents','we only store the data',false]
]

const folder = path.resolve(__dirname,'../../build/public-policy/paired')
const norm = s => s.normalize('NFC').toLowerCase().replace(/\s+/g,' ')
const results = new Map()
let passed=0, skipped=0
for (const [name,topic,anchor,adjacent,want] of cases) {
  if (!results.has(name)) {
    const file = path.join(folder,name+'.json')
    const retry = path.join(folder,'retry',name+'.json')
    const data = fs.existsSync(file) && JSON.parse(fs.readFileSync(file,'utf8'))
    const capture = data && ['timeout','page-changed','empty'].includes(data.status) &&
      fs.existsSync(retry) && fs.statSync(retry).mtimeMs>fs.statSync(file).mtimeMs
      ? JSON.parse(fs.readFileSync(retry,'utf8')) : data
    const text = capture?.text || ''
    results.set(name,{source:norm(text), highlights:Policy.highlights(text,[],12)})
  }
  const {source,highlights} = results.get(name)
  const has = (text,part) => norm(text).includes(norm(part))
  let state = 'miss'
  if (!has(source,anchor) || !has(source,adjacent)) {
    skipped++
    state='check source'
  } else if (highlights.some(h=>h.id===topic && [h.quote,h.summary].every(s=>
    has(s,anchor) && has(s,adjacent)===want))) {
    passed++
    state='pass'
  }
  console.log(name,topic,want?'include':'exclude',state)
}
console.log({passed, skipped, total:cases.length})
if (passed + skipped < cases.length) process.exitCode = 1
