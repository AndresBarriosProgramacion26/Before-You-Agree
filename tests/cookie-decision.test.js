require('./locale.js')
require('../extension/engine.js')
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

const buttons = ['Innstillinger','Godta alle']
const necessary = 'Vi bruker nødvendige informasjonskapsler for at nettsiden skal fungere.'
const purpose = 'Med ditt samtykke kan vi også bruke andre informasjonskapsler for å forbedre brukeropplevelsen og analysere trafikken på nettsiden.'
const pointer = 'Ved å klikke «Godta alle» godtar du at nettsiden bruker informasjonskapsler slik det er beskrevet i vår Personvernerklæring'
const text = [necessary,purpose,pointer,...buttons].join('\n')

test('explain the choice from the consent sentence and keep the referral as evidence',()=>{
  const summary=Policy.cookieSummary({text,buttons})
  const [yes,no,settings]=summary.choices
  assert.equal(summary.purpose,undefined)
  assert.match(yes.plain,/optional cookies to measure site traffic and improve/)
  assert.deepEqual(yes.evidence,[purpose,pointer])
  assert.equal(no.button,undefined)
  assert.deepEqual(settings.evidence,[])
  assert.equal(settings.button,'Innstillinger')
  const nb = require('../extension/_locales/nb/messages.json')
  const context = vm.createContext({byaText:key=>nb[key].message})
  for (const name of ['plain','engine']) vm.runInContext(fs.readFileSync('extension/'+name+'.js','utf8'),context)
  assert.match(context.Policy.cookies(text,buttons)[0].plain,/valgfrie informasjonskapsler.*måle trafikk/)
})

test('a reference alone gives a next step and no invented cookie purposes',()=>{
  const {choices,purpose:lead}=Policy.cookieSummary({text:pointer,buttons})
  assert.equal(lead,undefined)
  assert.match(choices[0].plain,/Check it for the full scope of consent/)
  assert.doesNotMatch(choices[0].plain,/analytics|advertising|traffic|necessary/)
  assert.deepEqual(choices[0].evidence,[pointer])
})

test('avoid inferring the effect of unclear, qualified or contradictory wording',()=>{
  const line='With your consent we may use optional cookies to analyze site traffic.'
  const all=['Settings','Accept all']
  assert.match(Policy.cookies(line,all)[0].plain,/measure site traffic/)
  assert.equal(Policy.cookies(line,['Accept selected'])[0].plain,undefined)
  for (const s of [line+' However, only in some regions.',line.replace('may','may not'),
    'Only if you sign up.\n'+line, text.replace(purpose,purpose+' Men bare av og til.'),
    text.replace(purpose,''),text.replace('analysere','ikke analysere')]) {
    assert.equal(Policy.cookies(s,s.includes('Godta')?buttons:all)[0].plain,undefined)
  }
  const original='With your consent we may use optional cookies for regional statistics.'
  assert.equal(Policy.cookieSummary({text:necessary+'\n'+original,buttons:all}).purpose,original)
})

test('visitor examples and tracking names are scoped to the source list',()=>{
  const source=['Client Data:','Business address','Website Visitor Data:',
    'Technical Information: IP address, browser type, device info.',
    'Usage Data: How visitors interact (clicks, scrolls, form submissions).',
    'Data Collected by Tracking: Cookies, web beacons, etc., including data from:',
    'Example Analytics','Sample Pixel','3. More information','We do not sell it to advertisers.',
    'We do not use it to train AI models.'].join('\n')
  const items=Policy.dialogHighlights(source)
  assert.match(items[0].summary,/IP address.*clicks/)
  assert.match(items[0].quote,/Website Visitor Data/)
  assert.match(items[1].summary,/Example Analytics, Sample Pixel/)
  assert.doesNotMatch(JSON.stringify(items),/Business address|More information|sell it|use it/)
  for (const alt of [source.replace('Visitor','Customer'),source.replace('IP address','not IP address')]) {
    assert.ok(!Policy.dialogHighlights(alt).some(item=>item.summary.includes('Examples of visitor data')))
  }
})
