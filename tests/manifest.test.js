const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
for (const browser of ['firefox','chrome']) {
  test(browser + ' package permissions and files', () => {
    const root = 'build/' + browser + '/'
    const manifest = JSON.parse(fs.readFileSync(root + 'manifest.json'))
    assert.equal(manifest.default_locale,'en')
    for (const lang of ['en', browser==='chrome'?'no':'nb']) assert.ok(fs.existsSync(root+'_locales/'+lang+'/messages.json'))
    assert.deepEqual(manifest.permissions, ['activeTab','scripting','storage'])
    assert.deepEqual(manifest.optional_host_permissions,['https://*/*','http://*/*'])
    assert.equal(manifest.host_permissions, undefined)
    assert.deepEqual(manifest.background, browser === 'firefox' ? {scripts:['access.js','install.js']} : {service_worker:'install.js'})
    assert.equal(manifest.content_scripts, undefined)
    assert.match(manifest.content_security_policy.extension_pages,/connect-src 'none'/)
    if (browser === 'firefox') assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions.required,['none'])
    for (const file of [...Object.values(manifest.icons),'popup.html','reader.html','hints.js']) assert.ok(fs.existsSync(root+file))
    for (const file of ['install.js','fonts/plex-sans-latin.woff2','fonts/OFL.txt']) assert.ok(fs.existsSync(root+file))
    for (const page of ['popup.html','reader.html','welcome.html']) {
      const html = fs.readFileSync(root+page,'utf8')
      for (const [,script] of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(fs.existsSync(root + script))
    }
  })
}
