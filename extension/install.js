// Unpacked builds can receive another install event when a profile restarts.
chrome.runtime.onInstalled.addListener(async ({reason}) => {
  if (reason !== 'install' && reason !== 'update') return
  const api = globalThis.browser || chrome
  if (reason === 'update') {
    const id = 'policy-hints'
    const registered = await api.scripting.getRegisteredContentScripts({ids:[id]})
    if (registered.length) await api.scripting.updateContentScripts([{id,allFrames:true,js:['engine.js','scan.js','agreements.js','hints.js']}])
  }
  const {welcomeShown} = await api.storage.local.get('welcomeShown')
  if (welcomeShown) return
  await api.storage.local.set({welcomeShown:true})
  if (reason === 'install') await api.tabs.create({url:api.runtime.getURL('welcome.html')})
})
// Keep document bodies out of storage and URLs. Only the originating frame
// can answer the reader's request for this short-lived bundle.
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if (!sender.tab || sender.id !== chrome.runtime.id || !/^\d{1,10}(-\d{1,10}){3}$/.test(message.openBundle)) return
  const ref = [sender.tab.id,sender.frameId,message.openBundle].join('.')
  const api = globalThis.browser || chrome
  api.tabs.create({url:api.runtime.getURL('reader.html')+'#bundle='+ref}).then(()=>reply(true),()=>reply(false))
  return true
})
