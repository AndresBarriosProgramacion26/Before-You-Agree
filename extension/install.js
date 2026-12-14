if (typeof importScripts === 'function') importScripts('access.js')
// Unpacked builds can receive another install event when a profile restarts.
chrome.runtime.onInstalled.addListener(async ({reason}) => {
  if (reason !== 'install' && reason !== 'update') return
  const api = globalThis.browser || chrome
  if (reason === 'update') await SiteAccess.reconcile()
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
// A browser-side revocation also stops existing observers in open tabs.
;(globalThis.browser || chrome).permissions.onRemoved.addListener(async removed=>{
  if (!removed.origins?.length) return
  const api = globalThis.browser || chrome
  await SiteAccess.reconcile()
  const tabs = await api.tabs.query({})
  await Promise.allSettled(tabs.filter(t=>t.id!=null).map(t=>api.tabs.sendMessage(t.id,{checkAccess:true})))
})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if (!msg.checkScanner || !sender.tab || sender.id!==chrome.runtime.id) return
  const pattern = SiteAccess.site(new URL(sender.url).origin)
  SiteAccess.state().then(({active})=>reply(active.includes(pattern) ||
    active.includes(new URL(sender.url).protocol+'//*/*')),()=>reply(false))
  return true
})
