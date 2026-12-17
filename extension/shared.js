const api = globalThis.browser || chrome
const $ = id => document.getElementById(id)
const dateLabel = time => new Date(time).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'})
function el(tag, text, cls) {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  if (cls) node.className = cls
  return node
}
function action(label, handler, cls = 'secondary') {
  const button = el('button', label, cls)
  button.type = 'button'
  button.onclick = handler
  return button
}
function message(text, error = false) {
  $('status').textContent = text
  $('status').className = error ? 'warning' : ''
}
async function scan(tabId) {
  const [frame] = await api.scripting.executeScript({ target: { tabId }, func: scanPage })
  return frame.result
}
function highlightText(item, compact = false) {
  const block = el(compact ? 'span' : 'p', null, compact ? 'excerpt' : '')
  if (compact && item.scope) block.append(item.scope+' · ')
  if (item.plain) block.append(el('span',byaText('plainLabel'),'plain-label'))
  if (item.explanation) block.append(el('span',item.explanation,'plain-note'))
  if (!item.parts) {
    block.append(item.summary)
    return block
  }
  block.classList.add('linked-text')
  for (const part of item.parts) {
    const line = el('span',null,'source-part')
    if (part.label) line.append(el('strong',byaText(part.label)))
    line.append(part.text)
    block.append(line)
  }
  return block
}
function finding(topic, compact = false) {
  const item = el('details', null, 'finding')
  const title = el('summary', topic.name)
  if (topic.pinned) title.append(el('span', byaText('priority'), 'badge'))
  if (compact) {
    const symbols = {ai:'tracking', retention:'clock', ads:'tracking', metrics:'metrics', sharing:'privacy', security:'privacy', choices:'sliders'}
    title.prepend(icon(symbols[topic.id] || 'terms'))
    const sample = topic.quotes.find(s => s.length > 20) || topic.quotes[0]
    title.append(el('span',Policy.takeaway(topic,sample),'excerpt'))
  }
  item.append(title, el('p', topic.help))
  for (const quote of topic.quotes.slice(0, compact ? 2 : 20)) item.append(el('blockquote', quote))
  if (topic.quotes.length > (compact ? 2 : 20)) item.append(el('small', byaText('moreMatchesInTheSourceText')))
  return item
}
async function historyList() {
  const data = await api.storage.local.get(null)
  return Object.entries(data).filter(([key]) => key.startsWith('snapshot:'))
    .map(([, value]) => value).sort((a,b) => b.time - a.time)
}
async function digest(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('')
}

function kindName(value) {
  const key = {Privacy:'privacy',Terms:'terms',Cookies:'cookies',Other:'other'}[value]
  return key ? byaText(key) : value
}
