// Both Settings and the welcome flow use the same IDs, groups and controls.
const topicGroups = [
  ['privacy','Personal data',['collection','sharing','retention','location','security']],
  ['tracking','Tracking & AI',['ai','ads','metrics','basis','choices']],
  ['terms','Terms & accounts',['billing','rights','access','disputes','updates']]
]
const suggested = ['ai','sharing','retention','billing']

function priorityPicker(parent, initial, onChange) {
  const selection = new Set(initial)
  const buttons = new Map()
  const head = el('div',null,'picker-head')
  const count = el('span',null,'count')
  count.setAttribute('role','status')
  head.append(el('p','Every review checks all 15 topics. Star the ones you want to see first.'),count)
  const grid = el('div',null,'topics')
  const commands = el('div',null,'row')
  const starter = action('Star 4 suggested topics', () => {
    suggested.forEach(id => selection.add(id))
    update()
  })
  starter.prepend(icon('list'))
  const clear = action('Clear stars', () => {selection.clear();update()},'text')
  commands.append(starter, clear)
  const all = el('small','Every topic has the same priority. Clear some stars to bring specific topics to the top.')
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
      button.setAttribute('aria-label', 'Prioritize ' + topic.name)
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
    count.replaceChildren(icon('star'), !n ? 'No priorities yet' : n + (n === 1 ? ' priority' : ' priorities'))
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

const accessNames = {demand:'On demand',selected:'Selected websites',everywhere:'Everywhere',partial:'Partial access'}
const descriptions = {
  demand:'Use the toolbar when you want a review.',
  selected:'Show summaries on sites you approve.',
  everywhere:'Show summaries across the web.'
}

function permissionKey() {
  const box = el('div',null,'permission-key')
  box.append(el('strong','Included with the extension'))
  for (const [label,why] of [
    ['Active tab','Temporarily read the current page when you open the toolbar.'],
    ['Scripting','Run the local scanner and display on-page summaries.'],
    ['Storage','Keep setup, topic priorities and copies you save in this browser.']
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
  headline.append(el('strong','Current access'),el('span',accessNames[state.mode],'badge'))
  if (state.grants.length && !state.active.length) {
    headline.append(el('small','Automatic scanning is off. Website permissions are still granted.'))
  }
  const grid = el('div',null,'modes')
  grid.setAttribute('role','group')
  grid.setAttribute('aria-label','Choose website access')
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
      result = await operation() === false ? 'Permission declined. No new site was enabled.' : success
    } catch {
      result = 'Could not complete the change. Check the grants below and your browser’s extension settings.'
    }
    try {
      await accessPicker(parent,after)
      const notice = parent.querySelector('[role="status"]')
      notice.textContent = result
      notice.hidden = false
    } catch { message('Cannot read website access. Check your browser settings.',true) }
    finally { delete parent.dataset.busy }
  }
  function select(mode) {
    for (const [key,button] of Object.entries(buttons)) button.setAttribute('aria-pressed',String(key===mode))
    detail.replaceChildren()
    if (mode === 'demand') {
      detail.append(el('strong',state.grants.length ? 'Switch to toolbar reviews only' : 'No ongoing website access'),
        el('p','The toolbar can read the page you open it on. Pasting text needs no site permission.'))
      if (state.grants.length || state.registered.length) {
        detail.append(action('Remove all website access',()=>run(()=>SiteAccess.revoke(),'On demand is active. Reload open tabs to clear any remaining cards.')))
      }
      return
    }
    if (mode==='selected' && broad) {
      detail.append(el('strong','Remove broad access first'),
        el('p','Your existing website permissions cover more than one site. Remove them, then approve each site you want to keep.'),
        action('Remove access & choose sites',()=>run(()=>SiteAccess.revoke(),'Broad access removed. Add a site below.','selected')))
      return
    }
    const explain = el('p')
    const scope = el('strong')
    let pattern
    const confirm = action('Allow automatic summaries',()=>{
      if (mode==='selected' && !pattern) return
      run(()=>SiteAccess.grant(state,pattern),'Access updated. Reload the website to see summaries.')
    },'primary')
    if (mode === 'selected') {
      const input = el('input')
      input.id = 'site-input'
      input.placeholder = 'example.org'
      input.value = preset
      input.autocomplete = 'off'
      input.spellcheck = false
      const label = el('label','Website or URL')
      label.append(input)
      detail.append(label)
      input.oninput = ()=>{
        pattern = SiteAccess.site(input.value)
        const name = pattern.slice(0,-2)
        const allowed = state.active.includes(pattern)
        scope.textContent = pattern ? 'All pages on '+name : 'Enter one website. HTTPS is the default.'
        explain.textContent = 'To spot notices as they appear, the scanner needs permission to read every page on this host and protocol, including other paths and ports. Other subdomains need separate approval.'
        confirm.textContent = allowed ? 'Already enabled' : 'Request access to this site'
        confirm.disabled = !pattern || allowed
      }
      input.oninput()
    } else {
      scope.textContent = 'All HTTP and HTTPS websites'
      explain.textContent = 'To find signup terms, cookie banners and policies without a toolbar click, the scanner runs on every permitted page, including sensitive sites. Your browser may say “Access your data for all websites”.'
      confirm.textContent = state.mode==='everywhere' ? 'Everywhere is active' : 'Request access to all websites'
      confirm.disabled = state.mode==='everywhere'
    }
    detail.append(scope,explain,el('p','This access can include typed data. Our scanner skips input values and analyzes visible text locally. Linked documents load only if you click Review. Declining keeps your current access.'),confirm)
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
    list.append(el('h3','Website permissions granted by your browser'))
    for (const p of state.grants) {
      const line = el('div',null,'entry')
      const name = p.replace('://*/*','://*').replace(/\/\*$/,'')
      line.append(el('span',name+(state.active.includes(p) || state.mode==='everywhere' ? '' : ' · Scanner inactive')))
      if (!broad) {
        const remove = action('Revoke',()=>run(()=>SiteAccess.revoke(p),'Website access removed. Refresh open pages.','selected'),'text')
        remove.setAttribute('aria-label','Revoke '+name)
        line.append(remove)
      }
      list.append(line)
    }
    if (broad) list.append(action('Revoke all website access',()=>run(()=>SiteAccess.revoke(),'Website access removed. Refresh open pages.'),'text'))
    parent.append(list)
  }
  parent.append(permissionKey())
  select(initial || (state.mode==='partial' ? 'demand' : state.mode))
}
