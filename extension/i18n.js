// Safe to inject again in an isolated content script. No host DOM access.
globalThis.byaText = (key,...values) => {
  const api = globalThis.browser || chrome
  return api.i18n.getMessage(key, values.map(String))
}
