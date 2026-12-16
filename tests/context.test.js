require('./locale.js')
require('../extension/engine.js')
const {test} = require('node:test')
const assert = require('node:assert/strict')

test('the summary and source include both actors and their different permissions',()=>{
  const text='We do not use your private uploads to train AI models. However, our partners may use those same uploads to train AI models.'
  const [first]=Policy.highlights(text,[],1)
  assert.equal(first.summary,text)
  assert.equal(first.quote,text)
  const exception='We do not use your data to train AI models. Unless you opt in.'
  assert.equal(Policy.highlights(exception)[0].summary,exception)
  assert.equal(Policy.find('Our partners may use your data for their own purposes.')[0].id,'sharing')
  assert.equal(Policy.find('Our partners may use their office.').length,0)
})

test('retain the cancellation deadline, including adjacent Bokmål sentences',()=>{
  for (const text of ['Your subscription renews automatically. You must cancel at least 48 hours before renewal.',
                      'Abonnementet fornyes automatisk. Du må si opp senest to dager før neste betaling.']) {
    const [first]=Policy.highlights(text,[],1)
    assert.equal(first.id,'billing')
    assert.equal(first.quote,text)
    assert.equal(first.summary,text)
  }
})

test('the headline retains the backup exception alongside the ordinary retention period',()=>{
  const text='We retain account data for 30 days after deletion. We may keep backups for 2 years.'
  assert.equal(Policy.highlights(text)[0].summary,text)
})

test('pair reordered changes using the surrounding text, keeping all source lines',()=>{
  const {groups,added,removed}=Policy.diff(
    'We retain account data for 30 days. We retain backups for 90 days.',
    'We retain backups for 180 days. We retain account data for 365 days.')
  assert.equal(groups.length,2)
  assert.deepEqual(groups.map(g=>g.before[0]),removed)
  assert.deepEqual(groups.map(g=>g.after[0]),[added[1],added[0]])
  assert.deepEqual(groups.map(Policy.changeSummary),[
    'Time period changed from 30 days to 365 days','Time period changed from 90 days to 180 days'])
})

test('avoid guessed pairs for repeated patterns and partial rewrites',()=>{
  const before='We retain logs for 7 days. We retain logs for 30 days.'
  for (const after of ['We retain logs for 15 days. We retain logs for 40 days.',
                       'We retain logs for 15 days. We retain other data for 45 days.']) {
    const {groups}=Policy.diff(before,after)
    assert.equal(groups.length,1)
    assert.equal(Policy.changeSummary(groups[0]),'Wording changed')
  }
})

test('a matching number with different records is flagged as unconfirmed',()=>{
  const text='We retain account data for 365 days.'
  const [group]=Policy.diff('We retain account data for 30 days.',text).groups
  for (const other of ['backups','billing records']) {
    const state={}
    assert.match(Policy.announcement(group,text.replace('account data',other),state),/different data/)
    assert.equal(state.missing,true)
  }
  const exact={}
  assert.match(Policy.announcement(group,text,exact),/New wording/)
  assert.equal(exact.missing,undefined)
})

test('will never introduces a restriction when the remaining wording matches',()=>{
  const [group]=Policy.diff('We may use your data for AI training.','We will never use your data for AI training.').groups
  assert.match(Policy.changeSummary(group),/New restriction/)
})
