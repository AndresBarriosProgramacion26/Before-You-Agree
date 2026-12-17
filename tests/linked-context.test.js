require('./locale.js')
require('../extension/engine.js')
const {test} = require('node:test')
const assert = require('node:assert/strict')

function highlight(text,id) {
  const item = Policy.highlights(text, [id],12).find(h=>h.id===id)
  assert.ok(item,id)
  const compact = text.normalize('NFC').trim().replace(/\s+/g,' ')
  assert.equal(compact.slice(item.sourceOffset,item.sourceOffset+item.quote.length),item.quote)
  if (item.parts) {
    assert.equal(item.parts.map(p=>p.text).join(' '),item.quote)
    assert.equal(item.summary,item.quote)
  }
  return item
}

test('keep a denial of sale together with permitted sharing in English and Bokmål',()=>{
  for (const text of [
    'We never sell your personal information. We may share your information with shipping partners.',
    'Vi selger ikke dine personopplysninger. Vi deler dine opplysninger med transportører.'
  ]) {
    const h = highlight(text,'sharing')
    assert.equal(h.summary,text)
    assert.equal(h.parts[1].label,'linkedSharing')
  }
})

test('restore a named actor before pronouns without guessing what they refers to',()=>{
  const text = 'Our external providers must meet these requirements:\nThey do not train AI models on uploads.\nThey do not use messages for AI training.'
  const h = highlight(text,'ai')
  assert.equal(h.summary,text.replaceAll('\n',' '))
  assert.equal(h.parts[0].label,'linkedContext')
  assert.equal(highlight('We offer two plans. They may train AI models.', 'ai').quote,'They may train AI models.')
})

test('preserve a leading condition even when the next sentence fits a paraphrase',()=>{
  for (const prefix of ['Only if you give consent,','For paid accounts only:','Hvis du samtykker,']) {
    const text = prefix+'\nWe use your data to train AI models.'
    const h = highlight(text,'ai')
    assert.equal(h.summary,text.replaceAll('\n',' '))
    assert.equal(h.parts[0].label,'linkedCondition')
  }
})

test('distinguish third-party activity and a restriction on that activity',()=>{
  const text = 'We do not train AI models on your content. Our partners may train AI models on your uploads. Only if you opt in.'
  const h=highlight(text,'ai')
  assert.equal(h.quote,text)
  assert.deepEqual(h.parts.map(p=>p.label),[undefined,'linkedParty','linkedCondition'])
  const nb='Vi bruker ikke dine data til KI. Våre partnere kan bruke opplysningene dine. Bare hvis du samtykker.'
  assert.equal(highlight(nb,'ai').quote,nb)
})

test('include retention exceptions for the same record, excluding unrelated conditions',()=>{
  const main = 'We retain activity logs for 14 days.'
  const extra = 'If you dispute a payment, we retain those logs for longer.'
  assert.equal(highlight(main+' '+extra,'retention').quote,main+' '+extra)
  assert.equal(highlight(main+' If you use the chat, we delete messages after a week.','retention').quote,main)
  assert.equal(highlight(main+' However, we charge a subscription fee.','retention').quote,main)
  assert.equal(highlight(main+'\nOther plan · Terms\nExcept for premium accounts.','retention').quote,main)
})

test('preserve the deadline with the opt-out and stop at the next section',()=>{
  const text='Opt out of binding arbitration. You can opt out within 21 days.'
  const h=highlight(text+'\nOther terms\nHowever, delivery is free.','disputes')
  assert.equal(h.quote,text)
  assert.equal(h.parts[1].label,'linkedDeadline')
})

test('identical clauses in different sections retain separate source offsets',()=>{
  const line = 'Your subscription automatically renews every month.'
  const text='Team · Plan\n'+line+'\nIndividual · Plan\n'+line+'\nYou must cancel at least 24 hours before renewal.'
  const entries=Policy.highlights(text).filter(h=>h.id==='billing')
  assert.equal(entries.length,2)
  assert.equal(entries[0].quote,line)
  assert.equal(entries[1].sourceOffset,text.lastIndexOf(line))
  assert.ok(entries[1].quote.includes('24 hours'))
})

test('cookie caveats stay with their button, without importing another decision',()=>{
  const a = 'Accept all enables analytics and personalized advertising.'
  const b = 'Reject all disables optional cookies.'
  const c = 'However, essential cookies remain active.'
  const [accept,reject]=Policy.cookies([a,b,c,'Accept all','Reject all'].join('\n'),['Accept all','Reject all'])
  assert.deepEqual(accept.evidence,[a])
  assert.deepEqual(reject.evidence,[b+' '+c])
  assert.deepEqual(Policy.cookies(b+' However, if you accept all, we use ads.',[])[1].evidence,[b])
  const nb='Avvis alle stopper valgfrie informasjonskapsler. Vi kan fortsatt bruke nødvendige informasjonskapsler.'
  assert.deepEqual(Policy.cookies(nb,['Avvis alle'])[1].evidence,[nb])
})

test('retaining ownership is separate from storing records',()=>{
  const ids=text=>Policy.find(text).map(h=>h.id)
  assert.deepEqual(ids('You retain full ownership of your contributions.'),['rights'])
  assert.ok(ids('We retain account data for 10 days.').includes('retention'))
})
