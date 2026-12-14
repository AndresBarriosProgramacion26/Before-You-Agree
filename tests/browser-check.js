// Runs only in a temporary copy. The test page receives a loopback URL.
const api = globalThis.browser || chrome
const fixture = location.hash.slice(1)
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
  await load('popup.html')
  const get = id => frame.contentDocument.getElementById(id)
  await until(() => get('results')?.querySelector('a'), 'signup link and cookie banner')
  assert(get('results').querySelectorAll('a').length === 1,'unsafe link shown')
  assert(get('results').textContent.includes('marketing-related box'), 'marketing notice')
  assert(get('results').textContent.includes('only necessary cookies remain'), 'missing decline evidence')
  assert(!get('results').textContent.includes('never-include'), 'form leak')
  await api.tabs.update(tab.id, {url:fixture+'policy.html?secret=never-include'})
  await wait(600)
  await load('reader.html#scan='+tab.id)
  await until(() => get('save'), 'policy scan')
  assert(get('raw').textContent.includes('30 days after deletion'), 'inline formatting')
  assert(!get('raw').textContent.includes('never-include'), 'hidden or editable text')
  assert(!Object.keys(await api.storage.local.get(null)).length,'unrequested save')
  get('save').click()
  await until(() => !get('save'), 'save copy')
  const records = Object.values(await api.storage.local.get(null))
  assert(records.length === 1 && !JSON.stringify(records).includes('never-include'), 'metadata leak')
  frame.contentWindow.location.hash = 'paste'
  await until(() => !get('paste').hidden, 'paste')
  get('service').value = records[0].site
  get('body').value = records[0].text.replace('30 days','365 days') + '\nWe may use public posts to train our AI models.'
  get('manual').requestSubmit()
  await until(() => !get('changes').hidden,'automatic comparison')
  get('announcement').open = true
  get('email').value = 'We updated our AI training policy.'
  get('email').dispatchEvent(new Event('change'))
  assert(get('comparison').textContent.includes('No matching keywords in the email for Retention'), 'announcement')
  assert(get('comparison').textContent.includes('2 added · 1 removed'), 'clause counts')
  get('announcement').open = false
  await api.tabs.update((await api.tabs.getCurrent()).id, {active:true})
  document.title = 'Comparison ready'
  await wait(2400)
  get('save').click()
  await until(() => !get('save'), 'save second copy')
  assert(!JSON.stringify(await api.storage.local.get(null)).includes('We updated our'), 'email persisted')
  frame.contentWindow.location.hash = 'memory'
  await until(() => get('library').children.length === 2, 'timeline')
  frame.contentWindow.location.hash = 'settings'
  await until(() => get('watch').querySelector('input'),'settings')
  get('watch').querySelector('input').click()
  await until(() => get('status').textContent.includes('saved'), 'preferences')
  await api.storage.local.clear()
}
run().then(() => location.replace(fixture+'result?PASS')).catch(error =>
  location.replace(fixture+'result?'+encodeURIComponent(error.message)))
