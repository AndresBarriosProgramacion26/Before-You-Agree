require('./locale.js')
require('../extension/engine.js')
const {test} = require('node:test')
const assert = require('node:assert/strict')
const topics = s => Policy.find(s).map(t=>t.id)

test('keep explicit no-storage statements and concrete limits ahead of boilerplate',()=>{
  const broad = 'We retain your data for as long as necessary.'
  const never = 'We never store device activity logs.'
  const timed = 'We retain identifiers for at most seven (7) days, unless required by law.'
  assert.equal(Policy.highlights(broad+' '+never+' '+timed)[0].quote,never)
  assert.equal(Policy.highlights(broad+' '+timed)[0].quote,timed)
  const until = 'Session tokens are deleted when you close the browser.'
  assert.equal(Policy.highlights(broad+' '+until)[0].quote,until)
  assert.deepEqual(topics('We never store goods in this building.'),[])
})

test('rights surviving deletion differ from retention and personal access rights',()=>{
  const line = 'Utgiveren beholder disse rettighetene etter at innlegget er slettet.'
  assert.deepEqual(topics(line), ['rights'])
  assert.deepEqual(Policy.diff('',line).groups.map(g=>g.id), ['rights'])
  assert.ok(!topics('Dine rettigheter – innsyn, sletting, retting.').includes('rights'))
  assert.ok(topics('Vi sletter alle personopplysninger etter tre måneder.').includes('retention'))
})

test('security promises and contact listings are not retention or dispute clauses',()=>{
  assert.deepEqual(topics('We keep your data secure.'), ['security'])
  assert.deepEqual(topics('Our representatives are listed in these jurisdictions.'), [])
  assert.ok(topics('The courts of this jurisdiction hear all disputes.').includes('disputes'))
  assert.ok(topics('We use technical and organisational measures to protect your files.').includes('security'))
})

test('selling goods and third-party listings do not imply selling personal data',()=>{
  for (const text of ['We display information about goods sold by local shops.',
                      'En avtale mellom kjøper og selger.', 'Vi viser tredjepartsannonser.']) {
    assert.ok(!topics(text).includes('sharing'))
  }
  assert.ok(topics('Vi selger ikke personopplysningene dine.').includes('sharing'))
  assert.ok(topics('Vi gir tredjeparter tilgang til data.').includes('sharing'))
})

test('prefer direct answers over headings and introductions without dropping the exception',()=>{
  const text = 'How we share your information\nOur notice describes how we share your information.\nWe never sell personal data. However, advertisers may use your data for analytics.'
  const [first] = Policy.highlights(text)
  assert.equal(first.id,'sharing')
  assert.equal(first.quote,'We never sell personal data. However, advertisers may use your data for analytics.')
  assert.deepEqual(Policy.highlights('How we share your information\nData retention and deletion'),[])
  assert.ok(Policy.find('How we share your information').length)
})

test('automatic renewal and explicit sharing conditions keep evidence and starred ordering',()=>{
  const billing = 'Each subscription will automatically renew at the current price.'
  const sharing = 'If a third party requests personal data, we refuse to share it without your permission.'
  const text = billing+' '+sharing
  assert.equal(Policy.highlights(text)[0].quote,billing)
  assert.equal(Policy.highlights(text,['sharing'])[0].quote,sharing)
  assert.deepEqual(Policy.highlights(text),Policy.highlights(text,[],12).slice(0,3))
})

test('recognize recurring plans and model improvement while excluding unrelated senses',()=>{
  assert.deepEqual(topics('Your subscription rolls over each year.'),['billing'])
  assert.deepEqual(topics('Payments recur on the first day of the month.'),['billing'])
  assert.deepEqual(topics('We use messages to improve our language models.'),['ai'])
  assert.deepEqual(topics('The office has a different location. Delete the selected cells. The battery holds a charge.'),[])
  assert.ok(topics('We charge a fee for battery replacement.').includes('billing'))
  assert.ok(topics('We collect your location near a retail store.').includes('location'))
})
