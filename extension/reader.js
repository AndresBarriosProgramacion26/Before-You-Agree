let current, snapshots = [], priorities = [], generation = 0
const key = doc => 'snapshot:' + doc.id
const label = doc => doc.site + ' · ' + doc.title + ' · ' + dateLabel(doc.time) + ' · ' + doc.hash.slice(0,6)
const same = (a,b) => a.site === b.site && a.kind === b.kind &&
  !!a.sourceId && a.sourceId === b.sourceId
const decisionLabel = d => ({accepted:'Accepted (self-reported)',declined:'Declined (self-reported)'})[d.decision] || 'Reviewed only'
function details(doc) {
  return Object.entries(doc.metadata || {}).map(([k,v])=>k+' '+v).join(' · ')
}
const pages = ['memory','paste','review','settings','bundle','privacy']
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
    link.append(el('small', dateLabel(doc.time) + ' · ' + doc.origin + ' · ' + decisionLabel(doc) + ' · ' + (details(doc) || doc.hash.slice(0,10))))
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
  a.href = URL.createObjectURL(new Blob([JSON.stringify({version:2, snapshots},null,2)], {type:'application/json'}))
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
    if (latest?.hash === doc.hash) {
      history.replaceState(null,'','#saved=' + latest.id)
      review(latest)
      message('Showing the latest saved copy with this wording.')
      return
    }
    const record = {...doc, id:crypto.randomUUID(), savedAt:Date.now()}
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
  if (!same(base,current)) target.append(el('p','Source match unconfirmed. Check that these copies belong together.','warning'))
  if (base.time > current.time) target.append(el('p','The comparison copy was saved later than the version on the right.','warning'))
  const result = Policy.diff(base.text, current.text, priorities)
  const email = $('email').value.trim()
  if (!result.groups.length) {
    target.append(el('h2',current.hash === base.hash ? 'Identical text' : 'Formatting or order changed'),
      el('p','Order and spacing alone are ignored. Check the full text for changes in context.'))
    return
  }
  target.append(el('h2', result.added.length + ' added · ' + result.removed.length + ' removed'),
    el('p','Grouped by topic. A rewrite can show up on both sides. Check whether each change matters to you.'))

  for (const group of result.groups) {
    const card = el('section', null,'card')
    const heading = el('h3',group.name)
    if (group.pinned) heading.append(el('span','★ Priority','badge'))
    card.append(heading)
    card.append(el('p', Policy.changeSummary(group), 'change-label'))
    if (email) {
      const note = Policy.announcement(group,email)
      card.append(el('p',note, note.startsWith('No matching') || note.includes('but no') ? 'warning' : 'note'))
    }
    const tokens = group.before.length === 1 && group.after.length === 1 ?
      Policy.words(group.before[0],group.after[0]) : null
    const pair = el('div',null,'pair')
    for (const [title, lines, cls] of [['Comparison copy',group.before,'minus'],['This version',group.after,'plus']]) {
      const side = el('div',null,cls)
      side.append(el('strong',title))
      if (!lines.length) side.append(el('p','No matching changed text.'))
      else if (tokens) {
        const p = el('p')
        const old = cls === 'minus'
        for (const [value,changed] of tokens[old ? 0 : 1]) p.append(changed ? el(old?'del':'ins',value) : value)
        side.append(p)
      } else side.append(el('p',lines.join('\n\n')))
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
    'Captured ' + dateLabel(doc.time) + (details(doc) ? ' · '+details(doc) : '')
  $('decision').hidden = !doc.id
  $('decision').open = false
  $('decision').querySelector('summary').textContent = decisionLabel(doc) + (doc.decisionDate ? ' · '+doc.decisionDate : '') + ' · Edit decision'
  $('accepted').value = doc.decision || ''
  $('decision-date').value = doc.decisionDate || ''
  $('choices').value = doc.choices || ''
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
  const facts = Policy.highlights(doc.text, priorities,12)
  intro.append(el('h2',facts.length ? 'What this means for you' : 'No specific clauses detected'))
  if (!facts.length) intro.append(el('p','This can happen with unfamiliar language. Review the source text.'))
  const scopes = new Map()
  for (const item of facts) {
    const scope = item.scope || ''
    if (!scopes.has(scope)) scopes.set(scope,[])
    scopes.get(scope).push(item)
  }
  const sections = []
  if (scopes.size>1) {
    const select = el('select')
    select.setAttribute('aria-label','Filter highlights by section')
    select.add(new Option('All sections',''))
    for (const scope of scopes.keys()) select.add(new Option(scope || 'Other passages',String(select.length)))
    select.onchange = ()=>{
      sections.forEach((section,i)=>{section.hidden=!!select.value && Number(select.value)!==i+1})
    }
    intro.append(select)
  }
  for (const [scope,items] of scopes) {
    const section = el('div')
    sections.push(section)
    intro.append(section)
    if (scope || scopes.size>1) section.append(el('h3',scope || 'Other passages','scope-title'))
    for (const item of items) {
      const block = el('section',null,'insight')
      const title = el('strong',item.name)
      if (priorities.includes(item.id)) title.append(el('span','★ Priority','badge'))
      block.append(title,el('p',item.summary),el('small',item.help))
      section.append(block)
      block.append(action('View source wording',()=>{
        panel('full')
        const text = doc.text.normalize('NFC')
        const offsets = []
        let compact = ''
        for (const token of text.matchAll(/\s+|\S/g)) {
          offsets.push(token.index)
          compact += /\s/.test(token[0]) ? ' ' : token[0]
        }
        offsets.push(text.length)
        const pos = compact.indexOf(item.quote)
        if (pos < 0) return
        const start = offsets[pos], end = offsets[pos+item.quote.length]
        const mark = el('mark',text.slice(start,end))
        $('raw').replaceChildren(text.slice(0,start),mark,text.slice(end))
        mark.scrollIntoView({block:'center'})
      },'text'))
    }
  }
  highlights.append(intro)
  if (topics.length) highlights.append(el('h2','Topic matches across the document'))
  for (const t of topics) highlights.append(finding(t))
  $('raw').textContent = doc.text
  $('hash').textContent = 'SHA-256 · ' + doc.hash + (doc.sourceId ? '\nSource fingerprint · '+doc.sourceId : '')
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

$('record').onclick = async ()=>{
  const doc = current
  if (!doc?.id) return
  const updated = {...doc,decision:$('accepted').value,decisionDate:$('decision-date').value,
    choices:$('choices').value.trim(),recordedAt:Date.now()}
  try {
    if (!(await api.storage.local.get(key(doc)))[key(doc)]) return message('This copy was removed.',true)
    await api.storage.local.set({[key(doc)]:updated})
    if (current === doc) {
      review(updated)
      message('Decision updated on this device.')
    }
  } catch { message('Could not save this decision.',true) }
}
async function prepare(doc, origin) {
  const {site,kind,title,text,path} = doc
  const sourceId = path ? await digest(JSON.stringify([site,kind,path])) : null
  const metadata = Policy.metadata(text)
  const excerpts = Policy.highlights(text,priorities,15).map(({id,quote})=>({id,quote}))
  return {site,kind,title,text,origin,time:Date.now(),hash:await digest(text),sourceId,metadata,excerpts}
}
async function loadDraft(doc, origin) {
  const ticket = ++generation
  const draft = await prepare(doc,origin)
  if (ticket === generation) review(draft)
}
async function loadBundle(ref,ticket) {
  const [tab,frame,bundle] = ref.split('.')
  const response = await api.tabs.sendMessage(Number(tab),{bundle},{frameId:Number(frame)})
  if (!response?.length) throw new Error('Unavailable')
  const docs = await Promise.all(response.map(d=>prepare(d,'Linked agreement')))
  if (ticket !== generation) return
  display('bundle')
  history.replaceState(null,'','#draft')
  const list = $('bundle-list')
  list.replaceChildren()
  for (const doc of docs) {
    const card = el('section',null,'card')
    card.append(el('h2',doc.title),el('small',doc.site+' · '+doc.kind+' · '+dateLabel(doc.time)))
    for (const item of Policy.highlights(doc.text,priorities)) card.append(el('strong',item.name),el('p',item.summary))
    const source = el('details')
    source.append(el('summary','Source text'),el('p',doc.text,'bundle-text'))
    card.append(source,action('Review & compare individually',()=>review(doc),'secondary'))
    list.append(card)
  }
  const saveAll = $('save-all')
  saveAll.disabled = false
  saveAll.onclick = async()=>{
    saveAll.disabled = true
    try {
      const stored = await historyList()
      const records = docs.filter(d=>stored.find(other=>same(d,other))?.hash !== d.hash)
        .map(d=>({...d,id:crypto.randomUUID(),savedAt:Date.now()}))
      if (records.length) await api.storage.local.set(Object.fromEntries(records.map(d=>[key(d),d])))
      if (generation === ticket) location.hash = 'memory'
    } catch { message('Could not save copies. Check storage space.',true);saveAll.disabled=false }
  }
}
$('manual').onsubmit = async e => {
  e.preventDefault()
  const service = $('service').value.trim()
  const site = /^https?:\/\//i.test(service) ? SiteAccess.site(service).split('/')[2] : service
  const text = $('body').value.trim()
  const kind = $('kind').value
  if (!site || !text || text.length > Policy.limit) return message('Enter a service and 1–300,000 characters of policy text.',true)
  message('')
  const title = $('document-title').value.trim() || {Privacy:'Privacy policy',Terms:'Terms and conditions',Cookies:'Cookie policy',Other:'Legal document'}[kind]
  await loadDraft({site, text, kind, title},'Manual paste')
  $('body').value = ''
  $('document-title').value = ''
  history.replaceState(null,'','#draft')
}

async function dashboard(tabId) {
  display('privacy')
  const parent = $('permissions')
  parent.replaceChildren(el('p','Checking permissions…'))
  const data = $('inventory')
  const notes = snapshots.filter(d=>d.decision || d.choices || d.decisionDate)
  data.replaceChildren(el('strong',snapshots.length+' saved copies'),
    el('small',notes.length+' with decision details · '+priorities.length+' starred topics'),
    el('small','Setup status and topic preferences are also stored here.'))
  let preset = ''
  if (tabId) {
    history.replaceState(null,'','#privacy')
    try {
      const url = new URL((await api.tabs.get(Number(tabId))).url)
      preset = SiteAccess.site(url.origin).slice(0,-2)
    } catch { /* No tab permission left. Let the user enter a site. */ }
  }
  try {
    await accessPicker(parent,preset ? 'selected' : '',preset)
  } catch { parent.replaceChildren(el('p','Could not check permissions. Check the extension in your browser settings.')) }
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
  const state = await SiteAccess.state()
  $('access-description').textContent = 'Current access · '+accessNames[state.mode]+'. Manage website permissions and saved data.'
}
window.addEventListener('focus',async()=>{
  if (!$('privacy').hidden && !$('permissions').dataset.busy && !$('site-input')?.value) {
    snapshots = await historyList()
    priorities = (await api.storage.local.get('priorities')).priorities || []
    if (!$('privacy').hidden) await dashboard()
  }
})

async function route() {
  const ticket = ++generation
  const hash = location.hash.slice(1)
  current = null
  $('email').value = ''
  $('body').value = ''
  $('choices').value = ''
  $('save-all').onclick = null
  for (const id of ['bundle-list','raw','highlights','comparison','tools','context','source','title','meta','hash','baseline','library']) $(id).replaceChildren()
  message('')
  try {
    snapshots = await historyList()
    priorities = (await api.storage.local.get('priorities')).priorities || []
    if (ticket !== generation) return
    if (/^privacy(?:=\d+)?$/.test(hash)) return await dashboard(hash.split('=')[1])
    if (hash === 'settings') { display('settings'); return await settings() }
    if (hash === 'paste' || hash === 'draft') { display('paste'); return }
    if (/^bundle=\d+\.\d+\.\d+(-\d+){3}$/.test(hash)) return await loadBundle(hash.slice(7),ticket)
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
