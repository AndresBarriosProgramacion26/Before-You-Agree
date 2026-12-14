// Both Settings and the welcome flow use the same IDs, groups and controls.
const topicGroups = [
  ['privacy',byaText('personalData'),['collection','sharing','retention','location','security']],
  ['tracking',byaText('trackingAI'),['ai','ads','metrics','basis','choices']],
  ['terms',byaText('termsAccounts'),['billing','rights','access','disputes','updates']]
]
const suggested = ['ai','sharing','retention','billing']

function priorityPicker(parent, initial, onChange) {
  const selection = new Set(initial)
  const buttons = new Map()
  const head = el('div',null,'picker-head')
  const count = el('span',null,'count')
  count.setAttribute('role','status')
  head.append(el('p',byaText('everyReviewChecksAll15Topics')),count)
  const grid = el('div',null,'topics')
  const commands = el('div',null,'row')
  const starter = action(byaText('star4SuggestedTopics'), () => {
    suggested.forEach(id => selection.add(id))
    update()
  })
  starter.prepend(icon('list'))
  const clear = action(byaText('clearStars'), () => {selection.clear();update()},'text')
  commands.append(starter, clear)
  const all = el('small',byaText('everyTopicHasTheSamePriority'))
  for (const [symbol, title, ids] of topicGroups) {
    const group = el('section', null,'card')
    const heading = el('h2',title)
    heading.prepend(icon(symbol))
    group.append(heading)
    for (const id of ids) {
      const topic = Policy.topics.find(t => t.id === id)
      const button = action(topic.name, () => {
        if (selection.has(id)) selection.delete(id)
        else selection.add(id)
        update()
      }, 'topic')
      button.dataset.id = id
      button.title = topic.help
      button.setAttribute('aria-label', byaText('priorityLabel',topic.name))
      button.append(icon('star'))
      buttons.set(id, button)
      group.append(button)
    }
    grid.append(group)
  }
  parent.replaceChildren(head, grid, commands, all)

  function render() {
    for (const [id, btn] of buttons) btn.setAttribute('aria-pressed', String(selection.has(id)))
    const n = selection.size
    count.replaceChildren(icon('star'), !n ? byaText('noPrioritiesYet') : byaText(n===1?'prioritySingle':'priorityPlural',n))
    count.classList.toggle('selected', n > 0)
    all.hidden = n !== buttons.size
    starter.disabled = suggested.every(id => selection.has(id))
    clear.disabled = !n
  }
  function update() {
    render()
    onChange([...selection])
  }
  render()
}

const accessNames = {demand:byaText('onDemand'),selected:byaText('selectedWebsites'),everywhere:byaText('everywhere'),partial:byaText('partialAccess')}
const descriptions = {
  demand:byaText('useTheToolbarWhenYouWant'),
  selected:byaText('showSummariesOnSitesYouApprove'),
  everywhere:byaText('showSummariesAcrossTheWeb')
}

function permissionKey() {
  const box = el('div',null,'permission-key')
  box.append(el('strong',byaText('includedWithTheExtension')))
  for (const [label,why] of [
    [byaText('activeTab'),byaText('temporarilyReadTheCurrentPageWhen')],
    [byaText('scripting'),byaText('runTheLocalScannerAndDisplay')],
    [byaText('storage'),byaText('keepSetupTopicPrioritiesAndCopies')]
  ]) {
    const p = el('p')
    p.append(el('b',label+' · '),why)
    box.append(p)
  }
  return box
}

async function accessPicker(parent, initial = '', preset = '') {
  const state = await SiteAccess.state()
  if (!parent.isConnected) return
  parent.replaceChildren()
  const headline = el('div',null,'row access-state')
  headline.append(el('strong',byaText('currentAccess')),el('span',accessNames[state.mode],'badge'))
  if (state.grants.length && !state.active.length) {
    headline.append(el('small',byaText('automaticScanningIsOffWebsitePermissions')))
  }
  const grid = el('div',null,'modes')
  grid.setAttribute('role','group')
  grid.setAttribute('aria-label',byaText('chooseWebsiteAccess'))
  const detail = el('div',null,'scope-detail')
  const feedback = el('p','','note')
  feedback.hidden = true
  feedback.setAttribute('role','status')
  const buttons = {}
  const broad = state.grants.some(p=>SiteAccess.all.includes(p))
  let busy = false
  async function run(operation,success,after='') {
    if (busy) return
    busy = true
    parent.dataset.busy = 'true'
    parent.querySelectorAll('button,input').forEach(n=>{n.disabled=true})
    let result
    try {
      result = await operation() === false ? byaText('permissionDeclinedNoNewSiteWas') : success
    } catch {
      result = byaText('couldNotCompleteTheChangeCheck')
    }
    try {
      await accessPicker(parent,after)
      const notice = parent.querySelector('[role="status"]')
      notice.textContent = result
      notice.hidden = false
    } catch { message(byaText('cannotReadWebsiteAccessCheckYour'),true) }
    finally { delete parent.dataset.busy }
  }
  function select(mode) {
    for (const [key,button] of Object.entries(buttons)) button.setAttribute('aria-pressed',String(key===mode))
    detail.replaceChildren()
    if (mode === 'demand') {
      detail.append(el('strong',state.grants.length ? byaText('switchToToolbarReviewsOnly') : byaText('noOngoingWebsiteAccess')),
        el('p',byaText('theToolbarCanReadThePage')))
      if (state.grants.length || state.registered.length) {
        detail.append(action(byaText('removeAllWebsiteAccess'),()=>run(()=>SiteAccess.revoke(),byaText('onDemandIsActiveReloadOpen'))))
      }
      return
    }
    if (mode==='selected' && broad) {
      detail.append(el('strong',byaText('removeBroadAccessFirst')),
        el('p',byaText('yourExistingWebsitePermissionsCoverMore')),
        action(byaText('removeAccessChooseSites'),()=>run(()=>SiteAccess.revoke(),byaText('broadAccessRemovedAddASite'),'selected')))
      return
    }
    const explain = el('p')
    const scope = el('strong')
    let pattern
    const confirm = action(byaText('allowAutomaticSummaries'),()=>{
      if (mode==='selected' && !pattern) return
      run(()=>SiteAccess.grant(state,pattern),byaText('accessUpdatedReloadTheWebsiteTo'))
    },'primary')
    if (mode === 'selected') {
      const input = el('input')
      input.id = 'site-input'
      input.placeholder = 'example.org'
      input.value = preset
      input.autocomplete = 'off'
      input.spellcheck = false
      const label = el('label',byaText('websiteOrURL'))
      label.append(input)
      detail.append(label)
      input.oninput = ()=>{
        pattern = SiteAccess.site(input.value)
        const name = pattern.slice(0,-2)
        const allowed = state.active.includes(pattern)
        scope.textContent = pattern ? byaText('accessScope',name) : byaText('enterOneWebsiteHTTPSIsThe')
        explain.textContent = byaText('toSpotNoticesAsTheyAppear')
        confirm.textContent = allowed ? byaText('alreadyEnabled') : byaText('requestAccessToThisSite')
        confirm.disabled = !pattern || allowed
      }
      input.oninput()
    } else {
      scope.textContent = byaText('allHTTPAndHTTPSWebsites')
      explain.textContent = byaText('toFindSignupTermsCookieBanners')
      confirm.textContent = state.mode==='everywhere' ? byaText('everywhereIsActive') : byaText('requestAccessToAllWebsites')
      confirm.disabled = state.mode==='everywhere'
    }
    detail.append(scope,explain,el('p',byaText('thisAccessCanIncludeTypedData')),confirm)
  }
  for (const [mode,copy] of Object.entries(descriptions)) {
    const btn = action('',()=>select(mode),'mode')
    btn.id = 'mode-'+mode
    btn.append(el('strong',accessNames[mode]),el('small',copy))
    grid.append(btn)
    buttons[mode] = btn
  }
  parent.append(headline,grid,detail,feedback)
  if (state.grants.length) {
    const list = el('div',null,'grants')
    list.append(el('h3',byaText('websitePermissionsGrantedByYourBrowser')))
    for (const p of state.grants) {
      const line = el('div',null,'entry')
      const name = p.replace('://*/*','://*').replace(/\/\*$/,'')
      line.append(el('span',name+(state.active.includes(p) || state.mode==='everywhere' ? '' : ' · '+byaText('scannerInactive'))))
      if (!broad) {
        const remove = action(byaText('revoke'),()=>run(()=>SiteAccess.revoke(p),byaText('websiteAccessRemovedRefreshOpenPages'),'selected'),'text')
        remove.setAttribute('aria-label',byaText('revokeHost',name))
        line.append(remove)
      }
      list.append(line)
    }
    if (broad) list.append(action(byaText('revokeAllWebsiteAccess'),()=>run(()=>SiteAccess.revoke(),byaText('websiteAccessRemovedRefreshOpenPages')),'text'))
    parent.append(list)
  }
  parent.append(permissionKey())
  select(initial || (state.mode==='partial' ? 'demand' : state.mode))
}
