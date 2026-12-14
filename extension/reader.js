let current, snapshots = [], priorities = [], generation = 0
const key = doc => 'snapshot:' + doc.id
const label = doc => doc.site + ' · ' + doc.kind + ' · ' + dateLabel(doc.time) + ' · ' + doc.hash.slice(0,6)
const same = (a,b) => a.site === b.site && a.kind === b.kind
const pages = ['memory','paste','review','settings']
function display(id) {
  for (const name of pages) $(name).hidden = name !== id
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + id) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  window.scrollTo(0,0)
}
function library() {
  const list = $('library')
  list.replaceChildren()
  $('clear').disabled = $('export').disabled = !snapshots.length
  if (!snapshots.length) {
    const empty = el('div',null,'card empty')
    empty.append(icon('clock'), el('h2','No saved versions yet'),
      el('p','Open a policy, click Before You Agree in your toolbar and choose Review & compare. Check the wording, then choose Save copy.'))
    list.append(empty)
  }
  for (const doc of snapshots) {
    const row = el('div', null, 'entry')
    const link = el('a', doc.site + ' · ' + doc.title)
    link.href = '#saved=' + doc.id
    link.append(el('small', dateLabel(doc.time) + ' · ' + doc.origin + ' · ' + doc.hash.slice(0,10)))
    row.append(link, action('Remove',async () => {
      if (!confirm('Delete this saved copy?')) return
      await api.storage.local.remove(key(doc))
      await route()
    }, 'text'))
    list.append(row)
  }
}
$('clear').onclick = async () => {
  if (!confirm('Delete all listed policy copies permanently?')) return
  await api.storage.local.remove(snapshots.map(key))
  await route()
}
$('export').onclick = () => {
  const a = el('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify({version:1, snapshots},null,2)], {type:'application/json'}))
  a.download = 'policy-memory.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
async function save() {
  const doc = current
  $('save').disabled = true
  try {
    const stored = await historyList()
    const latest = stored.find(s => same(doc,s))
    if (latest?.hash === doc.hash && latest.origin === doc.origin) {
      message('The latest copy already contains this text.')
      return
    }
    const record = {...doc, id:crypto.randomUUID(), time:Date.now()}
    await api.storage.local.set({[key(record)]: record})
    if (doc === current) {
      snapshots = [record,...stored]
      history.replaceState(null,'','#saved=' + record.id)
      review(record)
      message('Copy saved on this device. This records the wording only.')
    }
  } catch {
    message('Could not save. Check browser storage space and try again.',true)
  } finally {
    if ($('save')) $('save').disabled = false
  }
}

function panel(id) {
  for (const [button, area] of [['overview','highlights'],['compare','changes'],['original','full']]) {
    $(area).hidden = id !== area
    $(button).setAttribute('aria-pressed', String(id === area))
  }
  if (id === 'changes') compare()
}
$('overview').onclick = () => panel('highlights')
$('compare').onclick = () => panel('changes')
$('original').onclick = () => panel('full')
$('baseline').onchange = compare
$('email').onchange = compare
$('email').oninput = () => {
  clearTimeout(window.emailTimer)
  window.emailTimer = setTimeout(() => { if (!$('changes').hidden && current) compare() }, 250)
}

function compare() {
  const target = $('comparison')
  target.replaceChildren()
  const base = snapshots.find(d => d.id === $('baseline').value)
  if (!base) {
    target.append(el('p','Save a previous version first. You can paste older wording from an archive and label the service yourself.'))
    return
  }
  if (!same(base,current)) target.append(el('p','Different services or document types. Verify that these versions belong together.','warning'))
  if (base.time > current.time) target.append(el('p','The comparison copy was saved later than the version on the right.','warning'))
  const result = Policy.diff(base.text, current.text, priorities)
  const email = $('email').value.trim()
  if (!result.groups.length) {
    target.append(el('h2',current.hash === base.hash ? 'Identical text' : 'No changed clauses'),
      el('p','Order and spacing alone are ignored. Check the full text for changes in context.'))
    return
  }
  target.append(el('h2', result.added.length + ' added · ' + result.removed.length + ' removed'),
    el('p','Grouped by topic. A rewrite can show up on both sides. Check whether each change matters to you.'))
  const emailTopics = new Set(Policy.find(email).map(t => t.id))
  for (const group of result.groups) {
    const card = el('section', null,'card')
    const heading = el('h3',group.name)
    if (group.pinned) heading.append(el('span','★ Priority','badge'))
    card.append(heading)
    card.append(el('p', Policy.changeSummary(group), 'change-label'))
    if (email && group.tags.size) {
      const names = Policy.topics.filter(t => group.tags.has(t.id) && !emailTopics.has(t.id)).map(t => t.name)
      card.append(el('p', names.length ? 'No matching keywords in the email for ' + names.join(', ') + '.' :
        'Related keywords appear in the email. Check the details.', names.length ? 'warning' : 'note'))
    }
    const pair = el('div',null,'pair')
    for (const [title, lines, cls] of [['Comparison copy',group.before,'minus'],['This version',group.after,'plus']]) {
      const side = el('div',null,cls)
      side.append(el('strong',title))
      if (!lines.length) side.append(el('p','No matching changed text.'))
      else side.append(el('p',lines.join('\n\n')))
      pair.append(side)
    }
    card.append(pair)
    target.append(card)
  }
}

function review(doc) {
  current = doc
  display('review')
  $('source').textContent = doc.site + ' / ' + doc.origin
  $('title').textContent = doc.title
  $('meta').textContent = doc.text.split(/\s+/).length.toLocaleString() + ' words · ' +
    (doc.id ? 'Saved ' : 'Reviewed ') + dateLabel(doc.time)
  $('tools').replaceChildren()
  if (!doc.id) {
    const button = action('Save copy', save, 'primary')
    button.id = 'save'
    $('tools').append(button,el('small','Check the source for personal details before saving.'))
  } else $('tools').append(el('small','Saved wording does not establish acceptance or the effective date.'))
  const topics = Policy.find(doc.text, priorities)
  const highlights = $('highlights')
  highlights.replaceChildren()
  const intro = el('div',null,'card')
  intro.append(el('h2',topics.length ? 'At a glance' : 'No topics detected'))
  if (!topics.length) intro.append(el('p','This can happen with unfamiliar language. Review the source text.'))
  const seen = new Set()
  for (const topic of topics) {
    const quote = topic.quotes.find(s => s.length > 20 && !seen.has(s))
    if (!quote) continue
    seen.add(quote)
    intro.append(el('strong',topic.name),el('p',quote))
    if (seen.size === 3) break
  }
  highlights.append(intro)
  for (const t of topics) highlights.append(finding(t))
  $('raw').textContent = doc.text
  $('hash').textContent = 'SHA-256 · ' + doc.hash
  $('email').value = ''
  $('announcement').open = false
  const others = snapshots.filter(d => d.id !== doc.id)
  const earlier = others.find(d => same(d,doc) && d.time <= doc.time)
  $('baseline').replaceChildren(new Option('Choose a saved version…',''))
  for (const other of others) $('baseline').add(new Option(label(other),other.id))
  $('baseline').value = earlier?.id || ''
  $('context').replaceChildren(el('div','Policy Memory','kicker'),
    el('h2', earlier ? 'Previous copy found' : 'Start a timeline'),
    el('p',earlier ? label(earlier) : 'Save a copy to compare against a future update.'))
  if (others.length) $('context').append(action('Compare versions →', () => panel('changes')))
  panel(earlier && earlier.hash !== doc.hash ? 'changes' : 'highlights')
}

async function loadDraft(doc, origin) {
  const ticket = ++generation
  const hash = await digest(doc.text)
  if (ticket === generation) review({...doc,origin,time:Date.now(),hash})
}
$('manual').onsubmit = async e => {
  e.preventDefault()
  const site = $('service').value.trim().toLowerCase()
  const text = $('body').value.trim()
  const kind = $('kind').value
  if (!site || !text || text.length > Policy.limit) return message('Enter a service and 1–300,000 characters of policy text.',true)
  message('')
  const title = {Privacy:'Privacy policy',Terms:'Terms and conditions',Cookies:'Cookie policy',Other:'Legal document'}[kind]
  await loadDraft({site, text, kind, title},'Manual paste')
  $('body').value = ''
  history.replaceState(null,'','#draft')
}

let hintSettings
async function refreshHints() {
  $('hints').disabled = true
  $('permission').hidden = true
  try {
    hintSettings = await hintState()
    const enabled = hintSettings.access && hintSettings.registered
    $('hints').setAttribute('aria-checked', String(enabled))
    $('hint-value').textContent = enabled ? 'On' : 'Off'
    $('hints').disabled = false
    $('hint-info').textContent = enabled ?
      'Reminders are on. Turning them off also removes optional website access.' :
      'Show a reminder when you visit a signup page, policy or cookie banner.'
  } catch {
    message('Could not check website permissions. Toolbar review is still available.',true)
  }
}
async function toggleHints(enable) {
  $('hints').disabled = $('grant-hints').disabled = $('cancel-hints').disabled = true
  try {
    if (enable) {
      const granted = await enableHints(hintSettings)
      message(granted ? 'Hints enabled for new page loads.' : 'Access was declined. Toolbar review still works.')
    } else {
      await disableHints()
      message('Hints disabled. Reload any open pages to clear existing reminders.')
    }
  } catch {
    message('Check the extension’s website permissions in your browser.',true)
  } finally {
    $('grant-hints').disabled = $('cancel-hints').disabled = false
    await refreshHints()
    $('hints').focus()
  }
}
$('hints').onclick = () => {
  if (hintSettings.registered && hintSettings.access) return toggleHints(false)
  $('permission').hidden = !$('permission').hidden
  if (!$('permission').hidden) $('cancel-hints').focus()
}
$('cancel-hints').onclick = () => {
  $('permission').hidden = true
  $('hints').focus()
}
$('grant-hints').onclick = () => toggleHints(true)
$('storage-toggle').onclick = () => {
  $('storage-info').hidden = !$('storage-info').hidden
  $('storage-toggle').setAttribute('aria-expanded',String(!$('storage-info').hidden))
}
async function settings() {
  priorityPicker($('watch'), priorities, async selection => {
    try {
      await api.storage.local.set({priorities: selection})
      priorities = selection
      $('priority-status').textContent = 'Priorities saved.'
    } catch {
      message('Could not save priorities. Check browser storage and try again.',true)
      await settings()
    }
  })
  await refreshHints()
}
window.addEventListener('focus', () => {
  if (!$('settings').hidden && !$('hints').disabled && $('permission').hidden) refreshHints()
})

async function route() {
  const ticket = ++generation
  const hash = location.hash.slice(1)
  current = null
  $('email').value = ''
  $('body').value = ''
  for (const id of ['raw','highlights','comparison','tools','context','source','title','meta','hash','baseline','library']) $(id).replaceChildren()
  message('')
  try {
    snapshots = await historyList()
    priorities = (await api.storage.local.get('priorities')).priorities || []
    if (ticket !== generation) return
    if (hash === 'settings') { display('settings'); return await settings() }
    if (hash === 'paste' || hash === 'draft') { display('paste'); return }
    if (hash.startsWith('saved=')) {
      const doc = snapshots.find(d => d.id === hash.slice(6))
      if (doc) return review(doc)
      message('This copy is no longer available.',true)
    }
    if (/^scan=\d+$/.test(hash)) {
      const page = await scan(Number(hash.slice(5)))
      if (ticket !== generation) return
      if (page?.document) {
        history.replaceState(null,'','#draft')
        return await loadDraft(page.document,'Page scan')
      }
      message('The document changed or could not be read. Try pasting the wording.',true)
    }
    display('memory')
    library()
  } catch {
    display('paste')
    message('Unable to load this copy or tab. Try pasting the text.',true)
  }
}
window.addEventListener('hashchange',route)
route()
