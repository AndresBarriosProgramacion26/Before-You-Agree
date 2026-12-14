const results = $('results')
function openReader(hash) {
  return api.tabs.create({ url: api.runtime.getURL('reader.html') + '#' + hash })
}
$('prefs').onclick = () => openReader('settings')
$('history').onclick = () => openReader('memory')
$('paste').onclick = () => openReader('paste')

function showCookies(banner, priorities) {
  const section = el('section')
  section.append(el('h1', 'Cookie choices'), el('p', 'What the banner says · Tracking not verified'))
  const first = Policy.clauses(banner.text).find(line => line.length > 24 && !banner.buttons.includes(line))
  if (first && !/accept|reject|decline|godta|avvis/i.test(first)) section.append(el('blockquote',first))
  const choices = Policy.cookies(banner.text, banner.buttons)
  for (const choice of choices.slice(0,2)) {
    const card = el('details', null, 'choice')
    const summary = el('summary')
    summary.append(icon(choice.name === 'Accept' ? 'metrics' : 'cookie'),el('strong', choice.button || choice.name))
    summary.append(el('span', choice.evidence[0] || (choice.button ?
      'The effect of this button is unclear from the visible text.' : 'No matching button detected here.'), 'excerpt'))
    card.append(summary,el('blockquote', choice.evidence.join('\n') || banner.text || 'No text extracted.'))
    section.append(card)
  }
  if (choices[0].button && !choices[1].button) {
    section.append(el('p','No direct decline found. Check whether settings offer more choices.', 'warning'))
  }
  const details = el('details', null, 'finding')
  details.append(el('summary','Read banner text'), el('blockquote',banner.text || 'No text extracted.'))
  const settings = choices[2]
  if (settings.button) details.append(el('p',settings.button + ' · ' + (settings.evidence[0] || 'Check this control for more choices.')))
  section.append(details)
  for (const topic of Policy.find(banner.text, priorities)) section.append(finding(topic,true))
  results.append(section)
}
async function run() {
  const [tab] = await api.tabs.query({ currentWindow:true, active:true })
  $('privacy').onclick = () => openReader('privacy')
  const page = await scan(tab.id)
  if (!page) throw new Error('Unsupported page')
  const {priorities = []} = await api.storage.local.get('priorities')
  message('')
  $('site').textContent = page.site
  if (page.banner) showCookies(page.banner, priorities)
  if (page.document) {
    const section = el('section')
    const topics = Policy.highlights(page.document.text, priorities,5)
    section.append(el('h1', page.document.title), el('p',topics.length ?
      'Topics to check in the visible text. Expand for evidence.' : 'No matching topics. Read the text before drawing conclusions.'))
    for (const topic of topics) {
      const item = el('details',null,'finding')
      const heading = el('summary',topic.name)
      heading.append(el('span',(topic.scope ? topic.scope+' · ' : '')+topic.summary,'excerpt'))
      item.append(heading,el('blockquote',topic.quote),el('p',topic.help))
      section.append(item)
    }
    section.append(action('Review & compare →', () => openReader('scan=' + tab.id),'secondary'))
    results.append(section)
  }
  if (page.tooLong) results.append(el('p','Document exceeds scan limits. Paste a shorter section for review.', 'warning'))
  if (page.notice || page.links.length || page.checkedMarketing) {
    const section = el('section')
    section.append(el('h1',page.signup ? 'Before you sign up' : 'Linked policies'))
    for (const line of Agreements.signup(page)) section.append(el('p',line))
    const eligible = page.links.filter(l=>Agreements.eligible(l.url,tab.url && new URL(tab.url).origin))
    if (page.signup && eligible.length) {
      section.append(el('p','Review requests public text from this site. Other links must be opened separately.'))
      section.append(action('Review linked agreements on page',async()=>{
        try {
          const target = {tabId:tab.id}
          await api.scripting.executeScript({target,func:()=>{ globalThis.byaManual = true }})
          await api.scripting.executeScript({target,files:['engine.js','scan.js','agreements.js','hints.js']})
          const [result] = await api.scripting.executeScript({target,args:[tab.url,page.links],func:(url,links)=>{
            if (location.href !== url || JSON.stringify(scanPage('inline')?.links)!==JSON.stringify(links)) return false
            globalThis.beforeYouAgree()
            return true
          }})
          if (!result.result) throw new Error()
          window.close()
        } catch { message('Page changed or blocked. Open a link separately.',true) }
      }, 'primary'))
    }
    for (const link of page.links) {
      const a = el('a', link.name + ' ↗','choice')
      a.href = link.url
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.append(el('small', link.host))
      section.append(a)
    }
    results.append(section)
  }
  if (!results.childElementCount) {
    results.append(el('h1','No policy detected'), el('p','Try opening the full terms, or paste the wording to review it locally. Some embedded banners are inaccessible.'))
  } else if (page.banner && results.querySelectorAll('section').length > 1) {
    const next = results.querySelectorAll('section')[1]
    const jump = action(next.querySelector('h1').textContent + ' ↓', () => {
      next.tabIndex = -1
      next.focus({preventScroll:true})
      next.scrollIntoView()
    })
    results.querySelectorAll('.choice')[1].after(jump)
  }
  if (/^https?:/.test(tab.url)) {
    results.append(action('Manage summaries for this site',()=>openReader('privacy='+tab.id),'text'))
  }
}
run().catch(() => message('This page could not be read. Try a regular website or paste the text below.', true))
