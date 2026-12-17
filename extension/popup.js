const results = $('results')
function openReader(hash) {
  return api.tabs.create({ url: api.runtime.getURL('reader.html') + '#' + hash })
}
$('prefs').onclick = () => openReader('settings')
$('history').onclick = () => openReader('memory')
$('paste').onclick = () => openReader('paste')

function showCookies(banner, priorities) {
  const section = el('section')
  section.append(el('h1', byaText('cookieChoices')), el('p', byaText('whatTheBannerSaysTrackingNot')))
  const {choices,purpose} = Policy.cookieSummary(banner)
  if (purpose) section.append(el('blockquote',purpose))
  for (const choice of choices.slice(0,2)) {
    const card = el('details', null, 'choice')
    const summary = el('summary')
    summary.append(icon(choice.name === 'Accept' ? 'metrics' : 'cookie'),el('strong', choice.button || byaText(choice.name.toLowerCase())))
    summary.append(el('span', choice.plain || choice.evidence[0] || (choice.button ?
      byaText('theEffectOfThisButtonIs') : byaText('noMatchingButtonDetectedHere')), 'excerpt'))
    card.append(summary,el('blockquote', choice.evidence.join('\n') || banner.text || byaText('noTextExtracted')))
    section.append(card)
  }
  if (choices[0].button && !choices[1].button) {
    section.append(el('p',byaText('cookieNoReject'), 'warning'))
  }
  const details = el('details', null, 'finding')
  details.append(el('summary',byaText('readBannerText')), el('blockquote',banner.text || byaText('noTextExtracted')))
  const settings = choices[2]
  if (settings.button) section.append(el('p',settings.button + ' · ' + (settings.evidence[0] || byaText('cookieSettingsGuide'))))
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
  if (page.banner && !page.policyDialog) showCookies(page.banner, priorities)
  if (page.document) {
    const section = el('section')
    const topics = (page.policyDialog ? Policy.dialogHighlights : Policy.highlights)(page.document.text, priorities,5)
    section.append(el('h1', page.document.title), el('p',topics.length ?
      byaText('topicsToCheckInTheVisible') : byaText('noMatchingTopicsReadTheText')))
    for (const topic of topics) {
      const item = el('details',null,'finding')
      const heading = el('summary',topic.name)
      heading.append(highlightText(topic,true))
      item.append(heading,el('blockquote',topic.quote),el('p',topic.help))
      section.append(item)
    }
    if (page.policyDialog) section.append(el('p',byaText('visitorScope')))
    section.append(action(byaText('reviewCompare'), () => openReader('scan=' + tab.id),'secondary'))
    results.append(section)
  }
  if (page.banner && page.policyDialog) showCookies(page.banner, priorities)
  if (page.tooLong) results.append(el('p',byaText('documentExceedsScanLimitsPasteA'), 'warning'))
  if (page.notice || page.links.length || page.checkedMarketing) {
    const section = el('section')
    section.append(el('h1',page.signup ? byaText('beforeYouSignUp') : byaText('linkedPolicies')))
    for (const line of Agreements.signup(page)) section.append(el('p',line))
    if (page.signup && page.links.length) section.append(el('p',byaText('linkedDocumentsHaventBeenRead')))
    const eligible = page.links.filter(l=>Agreements.eligible(l.url,tab.url && new URL(tab.url).origin))
    if (page.signup && eligible.length) {
      section.append(el('p',byaText('reviewRequestsPublicTextFromThis')))
      section.append(action(byaText('reviewLinkedAgreementsOnPage'),async()=>{
        try {
          const target = {tabId:tab.id}
          await api.scripting.executeScript({target,func:()=>{ globalThis.byaManual = true }})
          await api.scripting.executeScript({target,files:['i18n.js','plain.js','engine.js','scan.js','agreements.js','hints.js']})
          const [result] = await api.scripting.executeScript({target,args:[tab.url,page.links],func:(url,links)=>{
            if (location.href !== url || JSON.stringify(scanPage('inline')?.links)!==JSON.stringify(links)) return false
            globalThis.beforeYouAgree()
            return true
          }})
          if (!result.result) throw new Error()
          window.close()
        } catch { message(byaText('pageChangedOrBlockedOpenA'),true) }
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
    results.append(el('h1',byaText('noPolicyDetected')), el('p',byaText('tryOpeningTheFullTermsOr')))
  } else if (page.banner && results.querySelectorAll('section').length > 1) {
    const next = results.querySelectorAll('section')[1]
    const jump = action(next.querySelector('h1').textContent + ' ↓', () => {
      next.tabIndex = -1
      next.focus({preventScroll:true})
      next.scrollIntoView()
    })
    const first = results.querySelector('section')
    if (page.policyDialog) first.querySelector('h1').after(jump)
    else first.querySelectorAll('.choice')[1].after(jump)
  }
  if (/^https?:/.test(tab.url)) {
    results.append(action(byaText('manageSummariesForThisSite'),()=>openReader('privacy='+tab.id),'text'))
  }
}
run().catch(() => message(byaText('thisPageCouldNotBeRead'), true))
