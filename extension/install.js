// Unpacked builds can receive another install event when a profile restarts.
chrome.runtime.onInstalled.addListener(async ({reason}) => {
  if (reason !== 'install' && reason !== 'update') return
  const api = globalThis.browser || chrome
  const {welcomeShown} = await api.storage.local.get('welcomeShown')
  if (welcomeShown) return
  await api.storage.local.set({welcomeShown:true})
  if (reason === 'install') await api.tabs.create({url:api.runtime.getURL('welcome.html')})
})
