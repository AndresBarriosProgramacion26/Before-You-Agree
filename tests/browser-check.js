// The disposable test package supplies a constant loopback URL in fixture.js.
const api = globalThis.browser || chrome
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(condition, label) {
  for (let i = 0; i < 80; i++) {
    if (condition()) return
    await wait(100)
  }
  throw new Error('Timed out: ' + label)
}
function assert(ok, name) {
  if (!ok) throw new Error(name)
}
// Use rendered text with the evidence still closed. A hidden source quote
// must never satisfy a check for a useful first explanation.
function assertDecision(screen, visible, effect, alternative, limit) {
  for (const [part,expected] of Object.entries({effect,alternative,limit})) {
    assert(visible?.includes(expected), screen+' missing '+part+': '+expected)
  }
}
async function run() {
  const tab = await api.tabs.create({url:fixture + 'signup.html', active:true})
  await wait(600)
  const frame = document.createElement('iframe')
  frame.style.cssText = 'border:none;width:100%;height:100vh'
  document.body.style.margin = 0
  const load = path => new Promise(resolve => {
    frame.onload = resolve
    frame.src = path
    document.body.append(frame)
  })
  const get = id => frame.contentDocument.getElementById(id)
  await load('welcome.html')
  assert(!get('intro').hidden, 'welcome not shown')
  get('start').click()
  await until(() => !get('priorities').hidden, 'first install priorities')
  assert(get('watch').querySelectorAll('.topic').length === 15, 'topic coverage')
  assert(!get('watch').querySelector('.topic[aria-pressed=true]'), 'unexpected defaults')
  get('watch').querySelector('.secondary').click()
  assert(get('watch').querySelectorAll('.topic[aria-pressed=true]').length === 4, 'suggestions')
  get('next').click()
  await until(() => !get('access').hidden, 'optional hints')
  get('skip').click()
  await until(() => get('memory') && !get('memory').hidden,'skip setup')
  const initial = await api.storage.local.get(null)
  assert(initial.welcomeShown && Object.keys(initial).length === 1, 'skip saved preferences')
  assert(!(await api.scripting.getRegisteredContentScripts()).length,'unexpected hint registration')
  await load('popup.html')
  await until(() => get('results')?.querySelector('a'), 'signup link and cookie banner')
  assert(get('results').querySelectorAll('a').length === 1,'unsafe link shown')
  assert(get('results').textContent.includes('marketing-related box'), 'marketing notice')
  assertDecision('Toolbar banner',get('results').innerText,'measure usage and personalize ads',
    'only necessary cookies remain','Tracking not verified')
  assert(get('results').innerText.includes('Linked documents haven’t been read'), 'toolbar implies linked terms were read')
  assert(get('results').textContent.includes('only necessary cookies remain'), 'missing decline evidence')
  const accept = get('results').querySelector('.choice')
  assert(accept.querySelector('summary').textContent.includes('measure usage and personalize ads'), 'cookie summary')
  assert(accept.querySelector('blockquote').textContent.includes('you consent to the use of cookies'), 'original cookie wording')
  assert([...get('results').querySelectorAll('.choice summary')].some(n=>n.textContent.includes('Reject all') &&
    n.textContent.includes('fraud prevention cookies still run')), 'decline qualifier missing from summary')
  assert(!get('results').textContent.includes('never-include'), 'form leak')
  assert(frame.contentDocument.body.scrollWidth <= 370, 'popup overflow')
  document.title = 'Popup ready'
  if (location.search === '?screenshots') await until(() => document.title === 'Popup captured','popup screenshot')
  document.title = 'Reading policy'
  for (const [file,expected] of [['embedded-article','90 days'], ['navigation-article','10 days']]) {
    await api.tabs.update(tab.id, {url:fixture+file+'.html'})
    await wait(600)
    await load('reader.html#scan='+tab.id)
    await until(() => get('raw')?.textContent.includes(expected), file+' policy body')
    assert(!get('raw').textContent.includes('never-include'), file+' unrelated text')
    if (file==='embedded-article') {
      assert(get('raw').textContent.includes('Device IDs Analytics providers'), 'table boundaries')
      const summary = get('highlights').querySelector('.plain-label')?.closest('.insight')
      assert(summary?.textContent.includes('To stop it, cancel at least 48 hours'), 'plain renewal cutoff')
      summary.querySelector('button').click()
      assert(get('raw').querySelector('mark')?.textContent==='Your subscription automatically renews unless you cancel at least 48 hours before renewal.', 'original renewal wording')
    }
    await load('about:blank')
  }
  await api.tabs.update(tab.id, {url:fixture+'policy.html?secret=never-include'})
  await wait(600)
  await load('reader.html#scan='+tab.id)
  await until(() => get('save'), 'policy scan')
  assert(get('raw').textContent.includes('30 days after deletion'), 'inline formatting')
  assert(!get('raw').textContent.includes('never-include'), 'hidden or editable text')
  const sharing = get('highlights').querySelector('.linked-text')
  assert(sharing?.textContent.includes('How sharing works') && sharing.textContent.includes('delivery partners'), 'missing sharing context')
  sharing.closest('.insight').querySelector('button').click()
  const source = get('raw').querySelector('mark')?.textContent
  assert(source?.includes('do not sell') && source.includes('delivery partners'), 'source jump lost one sentence')
  get('overview').click()
  assert(Object.keys(await api.storage.local.get(null)).length === 1,'unrequested save')
  get('highlights').querySelector('button').click()
  assert(get('raw').querySelector('mark')?.textContent.includes('30 days') || get('raw').querySelector('mark')?.textContent.includes('sell'), 'source jump')
  get('save').click()
  await until(() => !get('save'), 'save copy')
  const records = Object.values(await api.storage.local.get(null)).filter(r => r.text)
  assert(records.length === 1 && !JSON.stringify(records).includes('never-include'), 'metadata leak')
  await load('reader.html#scan='+tab.id)
  await until(()=>get('baseline')?.value===records[0].id,'match same source')
  frame.contentWindow.location.hash = 'paste'
  await until(() => !get('paste').hidden, 'paste')
  get('service').value = records[0].site
  get('body').value = records[0].text.replace('30 days','365 days') + '\nWe may use public posts to train our AI models.'
  get('manual').requestSubmit()
  await until(() => get('save'), 'pasted draft')
  assert(!get('baseline').value,'unrelated source matched')
  get('compare').click()
  get('baseline').value = records[0].id
  get('baseline').dispatchEvent(new Event('change'))
  assert(get('comparison').querySelector('ins').textContent === '365','word changes')
  assertDecision('Comparison',get('comparison').innerText,'Time period changed from 30 days to 365 days',
    'Check that these copies belong together','Source match unconfirmed')
  get('announcement').open = true
  get('email').value = 'We retain backups for 365 days after deletion.'
  get('email').dispatchEvent(new Event('change'))
  assert([...get('comparison').querySelectorAll('.warning')].some(p=>p.textContent.includes('different data')), 'ambiguous announcement')
  get('email').value = 'We updated our AI training policy.'
  get('email').dispatchEvent(new Event('change'))
  assert(get('comparison').textContent.includes('No matching keywords in the email for Retention'), 'announcement')
  assert(get('comparison').textContent.includes('2 added · 1 removed'), 'clause counts')
  get('announcement').open = false
  await api.tabs.update((await api.tabs.getCurrent()).id, {active:true})
  document.title = 'Comparison ready'
  if (location.search === '?screenshots') await until(() => document.title === 'Comparison captured','comparison screenshot')
  get('save').click()
  await until(() => !get('save'), 'save second copy')
  assert(!JSON.stringify(await api.storage.local.get(null)).includes('We updated our'), 'email persisted')
  get('accepted').value='accepted'
  get('choices').value='No marketing'
  get('record').click()
  await until(()=>get('decision').textContent.includes('self-reported'),'explicit decision')
  frame.contentWindow.location.hash = 'memory'
  await until(() => get('library').children.length === 2, 'timeline')
  frame.contentWindow.location.hash = 'paste'
  await until(() => !get('paste').hidden, 'second paste')
  get('service').value = 'example.org'
  const renewal = 'Your subscription renews automatically. You must cancel at least 48 hours before renewal.'
  get('body').value = renewal+'\nWe do not use your uploads to train AI models. However, our partners may use your uploads for AI training.'
  get('manual').requestSubmit()
  await until(() => get('highlights').querySelector('.insight p strong')?.textContent==='Deadline','deadline in first highlight')
  const deadlineLines = get('highlights').querySelectorAll('.insight:first-of-type .linked-text > .source-part')
  assert([...deadlineLines].map(line=>line.lastChild.textContent).join(' ')===renewal,'full renewal and deadline wording')
  assert([...get('highlights').querySelectorAll('.insight p')].some(p=>p.textContent.includes('However, our partners')), 'partner caveat')
  get('highlights').querySelector('.insight button').click()
  assert(get('raw').querySelector('mark')?.textContent===renewal, 'source includes cancellation deadline')
  frame.contentWindow.location.hash = 'privacy'
  await until(()=>get('mode-demand'),'privacy dashboard')
  assert(get('inventory').textContent.includes('2 saved copies'),'inventory')
  get('mode-selected').click()
  get('site-input').value='https://example.org/secret'
  get('site-input').dispatchEvent(new Event('input'))
  assert(get('permissions').textContent.includes('All pages on https://example.org'), 'explain selected access')
  get('mode-everywhere').click()
  assert(get('permissions').textContent.includes('Access your data for all websites'), 'missing broad warning')
  frame.contentWindow.location.hash = 'settings'
  await until(() => get('watch').querySelector('.topic'),'settings')
  get('watch').querySelector('[data-id="security"]').click()
  await until(() => get('priority-status').textContent.includes('saved'), 'preferences')
  await load('welcome.html')
  get('start').click()
  await until(() => !get('priorities').hidden,'revisit preferences')
  assert(get('watch').querySelector('[data-id="security"]').getAttribute('aria-pressed') === 'true','lost priority')
  get('watch').querySelector('.secondary').click()
  get('next').click()
  await until(() => !get('access').hidden,'finish setup')
  get('finish').click()
  await until(() => get('library')?.children.length === 2, 'saved history after setup')
  assert((await api.storage.local.get('priorities')).priorities.length === 5,'star changes not saved')
  assert(!(await api.scripting.getRegisteredContentScripts()).length,'unexpected access after finish')
  await api.storage.local.clear()
  // The test package already holds loopback access. Exercise the real picker
  // and script registration without granting any new access to the browser.
  frame.contentWindow.location.hash = 'privacy'
  await until(()=>get('mode-selected'),'site access controls')
  get('mode-selected').click()
  get('site-input').value=fixture
  get('site-input').dispatchEvent(new Event('input'))
  get('permissions').querySelector('.scope-detail button').click()
  await until(()=>get('permissions').querySelector('.access-state .badge')?.textContent==='Selected websites','selected site registration')
  const [registered] = await api.scripting.getRegisteredContentScripts()
  assert(registered.matches.length===1 && registered.matches[0]==='http://127.0.0.1/*' && !registered.allFrames,'invalid scanner scope')
  await api.tabs.update(tab.id,{active:true,url:fixture+'inline.html'})
  const inspect = async func => (await api.scripting.executeScript({target:{tabId:tab.id},func}))[0].result
  await wait(2100)
  assert(await inspect(()=>performance.getEntriesByType('resource').every(r=>!r.name.endsWith('/membership.html')&&!r.name.endsWith('/policy.html'))),'unrequested policy fetch')
  const visibleCard = () => inspect(()=>globalThis.testCard?.querySelector('article')?.innerText)
  const notice = await visibleCard()
  assertDecision('Signup',notice,'confirms you’re an adult','opt out at any time','Linked documents haven’t been read')
  assert(notice.includes('Review 2 linked agreements'), 'missing signup review action')
  assert(!Object.keys(await api.storage.local.get(null)).length,'automatic storage')
  if (location.search === '?screenshots') {
    document.title = 'Inline ready'
    await until(()=>document.title==='Inline clicked','inline click')
  } else await inspect(()=>globalThis.beforeYouAgree())
  await wait(650)
  const read = await inspect(()=>globalThis.testCard.querySelector('article').textContent)
  assert(read.includes('How sharing works') && read.includes('delivery partners'), 'linked policy lost context')
  assert(read.includes('If you break these terms, the service may suspend your account.'), 'plain linked agreement')
  assert(read.includes('2 of 2 documents read') && read.includes('rules out using') && read.includes('30 days'), 'linked summary: '+read)
  assert(!Object.keys(await api.storage.local.get(null)).length,'unrequested bundle save')
  if (location.search === '?screenshots') {
    document.title = 'Bundle ready'
    await until(()=>document.title==='Bundle saved','bundle handoff')
    const copies = Object.values(await api.storage.local.get(null))
    assert(copies.length===2 && copies.every(d=>d.sourceId && !d.path && !d.text.includes('never-include') && d.excerpts.length && !d.decision),'bundle storage')
  }
  await inspect(()=>document.querySelector('#banner').click())
  await wait(950)
  const banner = await inspect(()=>globalThis.testCard.querySelector('article').textContent)
  assert(banner.includes('only necessary cookies remain') && !banner.includes('Before you continue'),'dynamic cookie')
  assert(banner.includes('fraud prevention cookies still run'), 'on-page decline qualifier')
  assert(banner.includes('measure usage and personalize ads'), 'plain on-page cookie choice')
  await inspect(()=>document.querySelector('#cookies button').click())
  await wait(850)
  assert(!await inspect(()=>globalThis.testCard.host.isConnected),'stale card')
  await api.tabs.update(tab.id,{url:fixture+'consent.html'})
  await wait(1250)
  const decision = await visibleCard()
  assertDecision('Cookie banner',decision,'Godta alle · Allows optional cookies to measure site traffic',
    'Innstillinger · Look here','Tracking isn’t verified')
  assert(decision.includes('No direct reject') && !decision.includes('Privacy Policy for') &&
    !decision.includes('Innstillinger Godta alle') && !decision.includes('Ved å klikke'), 'consent before click: '+decision)
  assert(await inspect(()=>document.querySelector('#policy').hidden &&
    !document.querySelector('[data-clicked]') && !performance.getEntriesByType('resource').some(e=>/fetch|xmlhttprequest/.test(e.initiatorType))), 'automatic interaction')
  await inspect(()=>document.querySelector('#open').click())
  await wait(850)
  assert((await visibleCard()).startsWith('Privacy Policy for Fieldnotes'), 'banner masked policy')
  await wait(1250)
  const expanded = await visibleCard()
  assertDecision('Policy dialog',expanded,'Examples of visitor data include IP address',
    'Innstillinger · Look here','doesn’t establish which tools run here')
  assert(expanded.includes('IP address') && expanded.includes('form submissions') &&
    expanded.includes('Sample Pixel') && expanded.includes('Godta alle') &&
    !/Business address|advertisers|30 days|never-include/.test(expanded), 'visitor context: '+expanded)
  await load('popup.html')
  await until(()=>get('results')?.querySelector('.choice'), 'combined popup')
  assert(get('results').querySelector('section button')?.innerText.includes('Cookie choices'), 'jump must start in the policy section')
  assert(get('results').querySelector('h1').textContent==='Privacy Policy for Fieldnotes' &&
    get('results').textContent.includes('form submissions') &&
    get('results').querySelector('.choice summary').textContent.includes('measure site traffic'), 'popup context')
  const doc = await inspect(()=>scanPage().document)
  assert(doc.text.includes('Business address') && !/Unrelated catalog|Godta alle|advertisers|never-include/.test(doc.text),'policy isolation')
  await inspect(()=>document.querySelector('#close').click())
  await wait(850)
  assert(await visibleCard()===decision, 'cookie decision after policy closed')
  await api.tabs.update(tab.id,{url:fixture+'policy.html'})
  await wait(1200)
  assertDecision('Policy',await visibleCard(),'30 days','Use the toolbar to compare or save a copy','Visible wording only')
  await api.storage.local.clear()
}
run().then(() => location.replace(fixture+'result?PASS')).catch(error =>
  location.replace(fixture+'result?'+encodeURIComponent(error.message)))
