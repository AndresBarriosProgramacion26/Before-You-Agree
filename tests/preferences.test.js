const {test} = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
require('../extension/engine.js')

function script(file, context) {
  vm.runInNewContext(fs.readFileSync('extension/' + file, 'utf8'), context)
  return context
}

test('only fresh installation opens the local welcome page', async () => {
  let dispatch
  const tabs = []
  const storage = {priorities:['ai']}
  const browser = {scripting:{getRegisteredContentScripts:async()=>[]},runtime: {
    onMessage:{addListener:()=>{}},
    onInstalled:{addListener: fn => { dispatch = fn }},
    getURL: url => 'local/' + url
  },tabs:{create:tab => tabs.push(tab)},storage:{local:{
    get: async () => storage, set: async patch => Object.assign(storage,patch)
  }}}
  script('install.js',{chrome:browser})
  for (const reason of ['update','browser_update','chrome_update','shared_module_update','install']) await dispatch({reason})
  assert.deepEqual(tabs,[])
  assert.deepEqual(storage.priorities,['ai'])
  delete storage.welcomeShown
  await dispatch({reason:'install'})
  await dispatch({reason:'install'})
  assert.deepEqual(tabs.map(t => t.url),['local/welcome.html'])
})

test('all topic IDs are presented once and the preset is a subset', () => {
  // Read the declarations from the same isolated context.
  const sandbox = script('preferences.js',{})
  const choices = Array.from(vm.runInContext('topicGroups.flatMap(g=>g[2])',sandbox))
  assert.deepEqual(choices.sort(),Policy.topics.map(t=>t.id).sort())
  assert.deepEqual(Array.from(vm.runInContext('suggested',sandbox)),['ai','sharing','retention','billing'])
})

function mockHints(granted, fail = false) {
  const calls = []
  const api = {
    permissions: {
      request: async () => {calls.push('ask'); return granted},
      contains: async () => granted,
      remove: async () => {calls.push('remove')}
    },
    scripting: {
      registerContentScripts: async scripts => {
        calls.push('register')
        assert.deepEqual(Array.from(scripts[0].js), ['engine.js','scan.js','agreements.js','hints.js'])
        if (fail) throw new Error('could not register')
      },
      getRegisteredContentScripts: async () => fail ? [] : [{}],
      unregisterContentScripts: async () => {calls.push('unregister')}
    }
  }
  return {...script('preferences.js',{api}),calls}
}

test('declining access never registers a reminder', async () => {
  const hints = mockHints(false)
  assert.equal(await hints.enableHints({}),false)
  assert.deepEqual(hints.calls,['ask'])
})
test('opt-in registers the scanner, disable removes the script and permissions',async () => {
  const hints = mockHints(true)
  assert.equal(await hints.enableHints({}),true)
  await hints.disableHints()
  assert.deepEqual(hints.calls,['ask','register','unregister','remove'])
})
test('registration failure returns newly granted access only',async () => {
  for (const access of [true,false]) {
    const hints = mockHints(true,true)
    await assert.rejects(hints.enableHints({access}),/could not register/)
    assert.equal(hints.calls.includes('remove'),!access)
  }
})
test('upgrade refreshes existing opt-ins only',async()=>{
  let dispatch, updates = [], registrations = []
  const chrome = {
    runtime:{onInstalled:{addListener:f=>{dispatch=f}},onMessage:{addListener:()=>{}}},
    storage:{local:{get:async()=>({welcomeShown:true})}},
    scripting:{getRegisteredContentScripts:async()=>registrations,
      updateContentScripts:async list=>updates.push(...list)}
  }
  script('install.js',{chrome})
  await dispatch({reason:'update'})
  assert.equal(updates.length,0)
  registrations = [{id:'policy-hints'}]
  await dispatch({reason:'update'})
  assert.equal(updates[0].allFrames,true)
  assert.deepEqual(Array.from(updates[0].js),['engine.js','scan.js','agreements.js','hints.js'])
})
