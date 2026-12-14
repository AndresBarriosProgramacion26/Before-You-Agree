// Use the English catalog for the pure Node analysis tests.
const catalog = require('../extension/_locales/en/messages.json')
globalThis.byaText = (key,...values) => catalog[key].message.replace(/\$(\d)/g,(_,n)=>values[n-1])
