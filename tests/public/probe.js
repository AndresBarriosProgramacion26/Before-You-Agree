async url => {
  const tab = (await chrome.tabs.query({})).find(t => t.url === url)
  if (!tab) return {status: 'no-tab'}
  const {document: doc, tooLong, banner} = await scan(tab.id)
  if (!doc) return {status: tooLong ? 'too-long' : 'no-document'}
  const topics = Object.fromEntries(Policy.find(doc.text).map(t => [t.id, t.quotes]))
  const highlights = Policy.highlights(doc.text, [], 12).map(({id, quote, summary}) => ({id, quote, summary}))
  return {status: 'scanned', kind: doc.kind.toLowerCase(), text: doc.text,
    banner: Boolean(banner), topics, highlights}
}
