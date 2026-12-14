require('./locale.js')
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
  browser.permissions = {onRemoved:{addListener:()=>{}},getAll:async()=>({origins:[]})}
  script('install.js',script('access.js',{chrome:browser}))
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
  const sandbox = script('preferences.js',{byaText:globalThis.byaText})
  const choices = Array.from(vm.runInContext('topicGroups.flatMap(g=>g[2])',sandbox))
  assert.deepEqual(choices.sort(),Policy.topics.map(t=>t.id).sort())
  assert.deepEqual(Array.from(vm.runInContext('suggested',sandbox)),['ai','sharing','retention','billing'])
})


function sandbox({allow=true, fail=false}={}) {
  let registered = []
  const grants = new Set(), requests = []
  const api = {
    permissions:{
      getAll:async()=>({origins:[...grants]}),
      request:async ({origins})=>{
        requests.push([...origins])
        if (allow) origins.forEach(p=>grants.add(p))
        return allow
      },
      remove:async ({origins})=>{origins.forEach(p=>grants.delete(p));return true}
    },
    scripting:{
      getRegisteredContentScripts:async()=>registered,
      registerContentScripts:async scripts=>{if (fail) throw Error();registered=scripts},
      updateContentScripts:async scripts=>{registered=scripts},
      unregisterContentScripts:async()=>{registered=[]}
    }
  }
  const access = script('access.js',{browser:api,URL}).SiteAccess
  return {access,api,requests,grants}
}
test('exact scheme and host only, no paths, credentials, queries or wildcards',()=>{
  const {access} = sandbox()
  assert.equal(access.site('example.org'), 'https://example.org/*')
  assert.equal(access.site('http://a.example.org:8888/doc?secret=1'), 'http://a.example.org/*')
  for(const bad of ['https://%2a','https://*.org','file:///etc','http://name:password@host/path','javascript:alert(1)','*','']) assert.equal(access.site(bad),'')
})
test('no registration or escalation on denial',async()=>{
  const {access,requests}=sandbox({allow:false})
  await assert.rejects(access.grant(await access.state(),''))
  assert.equal(await access.grant(await access.state(),'https://example.org/*'),false)
  assert.deepEqual(requests,[['https://example.org/*']])
  assert.equal((await access.state()).mode,'demand')
})
test('two individual grants, precise revoke and removal of broad access',async()=>{
  const {access,api,requests,grants}=sandbox()
  const first='https://example.org/*', second='http://second.test/*'
  for(const pattern of [first,second]) await access.grant(await access.state(),pattern)
  assert.deepEqual(requests,[[first],[second]])
  const [script]=await api.scripting.getRegisteredContentScripts()
  assert.equal(script.allFrames,false)
  assert.equal((await access.state()).mode,'selected')
  await access.revoke(first)
  assert.deepEqual([...grants],[second])
  await access.grant(await access.state())
  assert.equal((await access.state()).mode,'everywhere')
  await assert.rejects(access.grant(await access.state(),first))
  await access.revoke()
  assert.equal(grants.size,0)
  assert.equal((await access.state()).mode,'demand')
})
test('external revocation removes stale registrations',async()=>{
  const {access,grants,api}=sandbox()
  await access.grant(await access.state(),'https://example.org/*')
  grants.clear()
  await access.reconcile()
  assert.deepEqual(await api.scripting.getRegisteredContentScripts(),[])
})
test('failed setup rolls back newly acquired access',async()=>{
  const {access,grants}=sandbox({fail:true})
  await assert.rejects(access.grant(await access.state(),'https://example.org/*'))
  assert.equal(grants.size,0)
})
