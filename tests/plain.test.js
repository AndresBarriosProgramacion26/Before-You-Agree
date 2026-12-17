require('./locale.js')
require('../extension/engine.js')
const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')

function result(text, id, policy=Policy) {
  const item = policy.highlights(text,[id],12).find(x=>x.id===id)
  assert.ok(item, id+' missing')
  assert.equal(text.normalize('NFC').trim().replace(/\s+/g,' ').slice(item.sourceOffset,item.sourceOffset+item.quote.length),item.quote)
  return item
}

test('keep automatic renewal, action, minimum notice and reference date together',()=>{
  for (const n of [2,12,48,120]) {
    const text = 'Your subscription automatically renews unless you cancel at least '+n+' hours before renewal.'
    const item = result(text,'billing')
    assert.equal(item.summary,'Your subscription renews automatically. To stop it, cancel at least '+n+' hours before renewal.')
    assert.equal(item.plain,true)
    assert.equal(item.quote,text)
  }
})

test('an authorization to charge does not predict a charge',()=>{
  const text='Unless you cancel your subscription before your billing date, you authorize us to charge the subscription fee for the next billing cycle to your Payment Method.'
  const item=result(text,'billing')
  assert.match(item.summary,/cancel before your billing date/)
  assert.match(item.summary,/give the service permission to charge/)
  assert.doesNotMatch(item.summary,/will charge/)
})

test('keep storage, maximum duration and deletion distinct',()=>{
  const fixed = result('Your personal data will be retained for a period of 20 weeks following the closure of your account.','retention')
  const upper = result('We retain your personal information for no more than 20 weeks after you close your account.','retention')
  const remove = result('Your personal data will be deleted within 20 weeks after closure of your account.','retention')
  assert.match(fixed.summary,/kept for 20 weeks after your account closes/)
  assert.match(upper.summary,/up to 20 weeks/)
  assert.match(remove.summary,/deleted within 20 weeks/)
  assert.doesNotMatch(upper.summary,/deleted/)
  const mismatch='We retain billing and payment information for ten (12) years after your last transaction to comply with accounting, tax, and financial regulations.'
  assert.equal(result(mismatch,'retention').summary,mismatch)
})

test('do not convert a qualified or scoped claim to a broader claim',()=>{
  const rule='We reserve the right to suspend your account in the event that you breach these terms'
  assert.equal(result(rule+'.','access').summary,'If you break these terms, the service may suspend your account.')
  for (const text of [rule+' unless the breach is minor.',rule+'. This does not apply to existing customers.',
                      'For business accounts only:\n'+rule+'.',rule+' for more than 60 days.']) {
    const item=result(text,'access')
    assert.ok(!item.plain)
    assert.equal(item.summary,text.replaceAll('\n',' '))
  }
  const scoped='We do not use your data to train our AI models.'
  assert.equal(result(scoped,'ai').summary,scoped)
  const consent='We will not use your content to train our AI models without your explicit consent.'
  assert.match(result(consent,'ai').summary,/its AI models without your explicit consent/)
})

test('the user ending an agreement differs from a service revoking access',()=>{
  const end=result('You may terminate these Terms at any time and for any reason by deleting your Account and discontinuing use of all Services.','access')
  assert.equal(end.name,'How can you end this agreement?')
  assert.match(end.summary,/delete your account and stop using all services/)
  assert.match(end.summary,/anytime, for any reason/)
  const ref=result('If you disagree with a fee change you may terminate this agreement at any time pursuant to Section 14.2.','access')
  assert.match(ref.summary,/If you disagree with a fee change.*at any time under section 14\.2\./)
})

test('explain unfamiliar terms without turning exemptions into obligations',()=>{
  const text='This agreement does not require binding arbitration for small claims.'
  const item=result(text,'disputes')
  assert.ok(!item.plain)
  assert.match(item.explanation,/arbitrator/)
  assert.equal(item.summary,text)
  assert.equal(item.quote,text)
  const optional=result('You may choose non-binding arbitration for these disputes.','disputes')
  assert.equal(optional.explanation,undefined)
  assert.equal(optional.summary,optional.quote)
  const license='You retain ownership of your content but grant us a non-exclusive, royalty-free license to publicly display your content.'
  assert.match(result(license,'rights').summary,/still own.*publicly.*royalties/)
  const limited=license.replace('publicly display','privately store')
  assert.equal(result(limited,'rights').summary,limited)
})

test('only summarize cookie choices with a corresponding button and sole clear statement',()=>{
  const text='By clicking “Accept all”, you consent to the use of cookies for analytics and personalized advertising.'
  const accept=Policy.cookies(text,['Accept all'])[0]
  assert.match(accept.plain,/measure usage and personalize ads/)
  assert.deepEqual(accept.evidence,[text])
  for (const buttons of [[],['Allow all'],['Accept necessary cookies only']]) {
    assert.equal(Policy.cookies(text,buttons)[0].plain,undefined)
  }
  assert.equal(Policy.cookies(text+' However, this excludes ads on certain pages.',['Accept all'])[0].plain,undefined)
  const reject=Policy.cookies('If you select “Reject all”, only strictly necessary cookies will be used.',['Reject all'])[1]
  assert.match(reject.plain,/only essential/)
})

test('Bokmål labels and parameters work with both English and Norwegian source text',()=>{
  const catalog = require('../extension/_locales/nb/messages.json')
  const context = vm.createContext({byaText:(key,...args)=>catalog[key].message.replace(/\$(\d)/g,(_,n)=>args[n-1])})
  for (const name of ['plain','engine']) vm.runInContext(fs.readFileSync('extension/'+name+'.js','utf8'),context)
  const nb=context.Policy
  const item=result('Abonnementet ditt fornyes automatisk med mindre du sier det opp minst 14 dager før neste fornyelse.','billing',nb)
  assert.match(item.summary,/minst 14 dager før/)
  assert.match(result('We retain your personal data for up to 18 months after you close your account.','retention',nb).summary,/opptil 18 måneder/)
  const sharing=result('Vi kan dele personopplysningene dine med eksterne tjenesteleverandører utelukkende for å behandle betalinger.','sharing',nb)
  assert.match(sharing.summary,/kan dele.*bare for å behandle betalinger/)
  assert.match(nb.cookies('Hvis du velger «Avvis alle», brukes bare strengt nødvendige informasjonskapsler.',['Avvis alle'])[1].plain,/bare nødvendige/)
})
