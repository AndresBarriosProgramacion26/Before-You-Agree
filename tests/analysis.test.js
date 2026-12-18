require('./locale.js')
const {test} = require('node:test')
const assert = require('node:assert/strict')
require('../extension/engine.js')
require('../extension/agreements.js')

const from = 'We do not use your private uploads to train AI models.'
const to = from.replace('do not ','')
const change = (a,b)=>Policy.diff(a,b).groups[0]
test('distinguish restrictions, permissions and qualifications with source wording',()=>{
  const [rule] = Policy.highlights(from)
  assert.equal(rule.quote,from)
  assert.match(rule.summary,/rules out/)
  assert.match(Policy.highlights(to)[0].summary,/service uses/)
  assert.match(Policy.highlights(to.replace('We use','We may use'))[0].summary,/may use/)
  assert.match(Policy.changeSummary(change(from,to)),/restriction removed/)
  assert.match(Policy.changeSummary(change(to,from)),/New restriction/)
  const conditional = from.slice(0,-1)+' unless you opt in.'
  assert.ok(Policy.highlights(conditional)[0].summary.includes(conditional))
  assert.match(Policy.changeSummary(change(from,conditional)),/exceptions/)
})
test('highlight only the changed words and bound long comparisons',()=>{
  const [old,next] = Policy.words(from,to)
  assert.equal(old.filter(t=>t[1]).map(t=>t[0]).join('').trim(),'do not')
  assert.equal(next.map(t=>t[0]).join(''),to)
  assert.equal(Policy.words('a '.repeat(500),'b '.repeat(500)),null)
  assert.equal(Policy.diff('These are\nthe terms.','These are the terms.').groups.length,0)
})
test('match notice dates and amounts without treating renewal as retention',()=>{
  assert.deepEqual(Policy.metadata('Version 1.2\nEffective date: 2026-12-14\nPublished on March 4, 2025'),{version:'1.2',effective:'2026-12-14',published:'March 4, 2025'})
  assert.equal(Policy.find('Cancel 30 days before renewal.')[0].id,'billing')
  assert.match(Policy.changeSummary(change('We charge $10.','We charge $20.')),/Amount changed/)
})
test('distinguish topic mentions, matching figures and literal wording',()=>{
  const group = change('We retain data for 30 days.','We retain data for 365 days.')
  assert.match(Policy.announcement(group,'Our retention policy changed.'),/no matching 365 days/)
  assert.match(Policy.announcement(group,'We retain backups for 365 days.'),/figures/)
  assert.match(Policy.announcement(group,'We retain data for 365 days.'),/New wording/)
  assert.match(Policy.announcement(group,'We retain data for 1365 days.'),/no matching/)
})
test('necessary-only labels never become broad acceptance',()=>{
  for (const text of ['Accept necessary cookies only','Accept only essential cookies','Do not accept']) {
    const choices = Policy.cookies('',[text])
    assert.equal(choices[0].button,undefined)
    assert.equal(choices[1].button,text)
  }
})
test('reject foreign hosts, opaque links, credentials and stateful URLs',()=>{
  const origin = 'https://example.org'
  assert.ok(Agreements.eligible(origin+'/terms',origin))
  for(const url of ['https://user@example.org/terms','https://other.org/terms','javascript:foo','/terms',origin+'/terms?secret=1',origin+'/reset',origin+'/terms#part']) assert.equal(Agreements.eligible(url,origin),false)
})
test('software components, commercial partners and code licences are not data or content rights',()=>{
  const copy = 'Third-party components. Our third-party licenses page lists their source. We are an independent Marketplace Partner. The tool uses the MIT licence.'
  assert.equal(Policy.find(copy).length,0)
  assert.equal(Policy.find('We share account data with advertising partners.')[0].id,'sharing')
})
test('separate product clauses and cite actionable terms',()=>{
  const text = 'Cloud apps · Licensing\nPurchase, renewal, billing and refunds are handled by Example under the Example Terms.\nScanner · Conditions\nIf a scan errors, the check passes and notes it.\nOur total liability is limited to the amount paid in the past year.'
  const facts=Policy.highlights(text)
  assert.equal(facts[0].scope,'Cloud apps')
  assert.ok(facts[0].summary.includes('Example handles'))
  assert.equal(facts[1].scope,'Scanner')
  assert.equal(facts[2].id,'liability')
  assert.ok(facts.every(f=>text.includes(f.quote)))
})
test('a withdrawn product is not a right to withdraw consent',()=>{
  assert.equal(Policy.find('A paid tier existed and was withdrawn.').length,0)
  assert.ok(Policy.find('You can withdraw consent at any time.').some(t=>t.id==='choices'))
})

test('preserve ordinary payment wording without confusing electrical or legal charges',()=>{
  for(const text of [
    'We will charge you $9.99 per month.',
    'Your card will be charged automatically every month.',
    'We charge a 3% processing fee.',
    'Additional charges may apply for international calls.',
    'You will not be charged unless you upgrade.',
    'We charge a monthly fee.',
    'We may charge you for additional storage.',
    'We charge 49 kr per month.',
    'We charge $20 per replacement battery.',
  ]) {
    const billing=Policy.highlights(text).find(item=>item.id==='billing')
    assert.equal(billing?.quote,text,'Missing billing classification: '+text)
  }
  for(const text of [
    'The battery needs a charge.',
    'Your device will be charged automatically every night.',
    'Your battery will not be charged unless you plug it in.',
    'You will not be charged unless prosecutors file a complaint.',
  ]) assert.ok(!Policy.find(text).some(item=>item.id==='billing'),text)
})

test('preserve a starred billing classification in Policy Memory price changes',()=>{
  const from='We will charge you $9.99 per month.'
  const to='We will charge you $12.99 per month.'
  const result=Policy.diff(from,to,['billing']).groups[0]
  assert.equal(result.id,'billing')
  assert.equal(result.pinned,true)
  assert.deepEqual(result.before,[from])
  assert.deepEqual(result.after,[to])
  assert.match(Policy.changeSummary(result),/Amount changed from \$9\.99 to \$12\.99/)
})

test('recognize fee amounts separated from the charge verb by fee wording',()=>{
  for(const text of [
    "We charge a processing fee of $10.",
    "You will be charged a monthly fee of $15.",
    "We charge you an annual service fee of USD 25.",
    "We charge a fee of 15 euros.",
    "Users are charged a one-time setup fee of €8."
  ]) {
    assert.equal(Policy.highlights(text).find(item=>item.id==='billing')?.quote,text,text)
  }
  for(const text of [
    "Your battery will be charged automatically every month.",
    "The cells hold an electric charge.",
    "You were charged with a crime and paid a fee of $10.",
    "The device charges overnight. A setup fee of $10 applies.",
    "The battery can be charged with a power bank."
  ]) assert.ok(!Policy.find(text).some(item=>item.id==='billing'),text)
})
