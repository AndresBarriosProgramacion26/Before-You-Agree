// Only run on packaged interface pages before rendering untrusted source text.
;(() => {
  const api = globalThis.browser || chrome
  const translate = text => text.replace(/__MSG_(\w+)__/g,(_,key)=>byaText(key))
  const walker = document.createTreeWalker(document,NodeFilter.SHOW_TEXT)
  let node
  while ((node = walker.nextNode())) {
    if (node.nodeValue.includes('__MSG_')) node.nodeValue = translate(node.nodeValue)
  }
  for (const name of ['aria-label','placeholder']) {
    for (const el of document.querySelectorAll('['+name+']')) {
      el.setAttribute(name,translate(el.getAttribute(name)))
    }
  }
  document.documentElement.lang = api.i18n.getUILanguage()
  document.documentElement.dir = api.i18n.getMessage('@@bidi_dir') || 'ltr'
})()
