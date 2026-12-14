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

const hintConfig = {
  id: 'policy-hints',
  matches: ['https://*/*','http://*/*'],
  allFrames: true,
  js: ['engine.js','scan.js','agreements.js','hints.js']
}
const origins = {origins: hintConfig.matches}
const registration = {ids: [hintConfig.id]}

async function hintState() {
  const [scripts, access] = await Promise.all([
    api.scripting.getRegisteredContentScripts(registration), api.permissions.contains(origins)
  ])
  return {registered: scripts.length > 0, access}
}

// Call directly from a click so the browser sees an explicit user gesture.
async function enableHints(previous) {
  if (!await api.permissions.request(origins)) return false
  if (!previous.registered) {
    try {
      await api.scripting.registerContentScripts([hintConfig])
    } catch (error) {
      // Never remove permissions if another open Settings tab already enabled hints.
      if ((await hintState()).registered) return true
      if (!previous.access) await api.permissions.remove(origins)
      throw error
    }
  }
  return true
}

async function disableHints() {
  const {registered} = await hintState()
  if (registered) await api.scripting.unregisterContentScripts(registration)
  await api.permissions.remove(origins)
}
