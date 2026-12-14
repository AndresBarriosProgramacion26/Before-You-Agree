// Pure local analysis shared by both browser builds and the Node tests.
// The labels explain what to look for. Only the source is evidence of a practice.
globalThis.Policy = (() => {
  const topics = [
    ['ai', 'AI training', 'Can they use your work to train models? Look for an opt-out and limits on private content.',
      /\b(ai|artificial intelligence|machine learning|ki|kunstig intelligens)\b|train(?:ing)? (?:our |their )?(?:\w+ ){0,2}models?|modelltrening/i],
    ['sharing', 'Data sharing', 'Check who receives your information and whether money or other benefits change hands.',
      /third[- ]part|shar(?:e|ing) (?:your |personal |information|data)|sell (?:your |personal )|data broker|partners?|tredjepart|deler (?:dine|opplysninger)|selger/i],
    ['retention', 'Retention & deletion', 'Check when the clock starts and whether backups or legal exceptions extend the deadline.',
      /retain|retention|delet|eras(?:e|ure)|ke(?:ep|pt) (?:your|personal|data)|\d+ (?:days?|years?|months?|dager|måneder|år)|slett|oppbevar|lagres/i],
    ['billing', 'Renewal & cancellation', 'Check the next charge, cancellation deadline and refund conditions.',
      /renew|subscription|refund|cancell?|free trial|recurring|forny|abonnement|angrerett|refusjon|prøveperiode|oppsig/i],
    ['rights', 'Content rights', 'Keeping ownership can still let the service reuse or sublicense your work.',
      /licen[cs]e|royalty|perpetual|ownership|intellectual property|rights? to (?:use|modify)|lisens|opphavsrett|eierskap/i],
    ['ads', 'Ads & profiling', 'Look for profiling across sites and separate choices for personalized ads.',
      /advertis|\bads\b|profiling|cross[- ]site|targeting|markedsføring|annonser|reklame|profilering/i],
    ['location', 'Location', 'Check whether they use an approximate area or precise coordinates.',
      /location|\bgps\b|posisjon|lokasjon/i],
    ['disputes', 'Disputes', 'Look for limits on where and how you can bring a claim, including deadlines to opt out.',
      /arbitrat|class action|governing law|jurisdiction|voldgift|verneting/i],
    ['access', 'Account access', 'Check when the service can restrict or close your account.',
      /suspend|terminat|deactivat|utesteng|sperre konto/i],
    ['choices', 'Your choices', 'Check how to withdraw a choice, object or request a copy.',
      /opt[- ]out|withdraw|object to|portability|request (?:a copy|access)|trekke tilbake|innsyn|reservere/i],
    ['metrics', 'Analytics', 'Look for what is measured, who runs the analytics and how to decline.',
      /analyt|audience measurement|performance cookies|statistikk|analyse/i],
    ['basis', 'Legitimate interest', 'Look for separate objection controls in the detailed settings.',
      /legitimate interest|berettiget interesse/i],
    ['collection', 'Information collected', 'Check which identifiers and activity are included.',
      /collect|ip address|device id|browser history|browsing|samler inn|ip-adresse/i],
    ['security', 'Security', 'Check which safeguards the service describes and what they cover.',
      /encrypt|security measures|data breach|krypter|sikkerhetstiltak/i],
    ['updates', 'Changes to terms', 'Check when new rules take effect and how you will be notified.',
      /effective (?:date|from|on)|update (?:these|this|our)|change (?:these|this|our)|trer i kraft|endrer (?:disse|våre)/i]
  ].map(([id, name, help, pattern]) => ({ id, name, help, pattern }))

  function clauses(text) {
    return text.normalize('NFC').split(/\n+|(?<=[.!?])\s+(?=[A-ZÆØÅ“"0-9])/u)
      .map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean)
  }

  function find(text, priorities = []) {
    const lines = clauses(text)
    return topics.map(topic => ({
      ...topic, pinned: priorities.includes(topic.id),
      quotes: lines.filter(line => topic.pattern.test(line))
    })).filter(t => t.quotes.length).sort((a, b) => Number(b.pinned) - Number(a.pinned))
  }

  // Count duplicates. A move does not count as a textual change.
  function subtract(left, right) {
    const count = new Map()
    for (const s of right) count.set(s, (count.get(s) || 0) + 1)
    return left.filter(s => {
      if (!count.get(s)) return true
      count.set(s, count.get(s) - 1)
      return false
    })
  }

  function diff(before, after, priorities = []) {
    const a = clauses(before), b = clauses(after)
    const removed = subtract(a, b), added = subtract(b, a)
    const groups = new Map()
    for (const [side, lines] of [['before', removed], ['after', added]]) {
      for (const line of lines) {
        const matches = topics.filter(t => t.pattern.test(line))
        const topic = matches.find(t => priorities.includes(t.id)) || matches[0]
        const id = topic?.id || 'other'
        if (!groups.has(id)) groups.set(id, { id, name: topic?.name || 'Other wording',
          pinned: priorities.includes(id), before: [], after: [], tags: new Set() })
        const group = groups.get(id)
        group[side].push(line)
        for (const match of matches) group.tags.add(match.id)
      }
    }
    return { added, removed, groups: [...groups.values()].sort((a, b) =>
      Number(b.pinned) - Number(a.pinned) || Number(a.id === 'other') - Number(b.id === 'other')) }
  }

  function cookies(text, buttons) {
    const lines = clauses(text)
    return [
      ['Accept', /accept|allow all|godta|tillat/i, /accept|allow all|godta|tillat/i],
      ['Decline', /reject|decline|necessary only|only necessary|avvis|kun nødvendige/i,
        /reject|decline|necessary only|only necessary|avvis|kun nødvendige/i],
      ['Settings', /settings|manage|options|customi[sz]e|preferenc|innstillinger|tilpass|valg/i,
        /manage|settings|options|customi[sz]e|preferenc|innstillinger|tilpass|valg/i]
    ].map(([name, label, explanation]) => ({
      name, button: buttons.find(b => label.test(b)),
      evidence: lines.filter(s => !buttons.includes(s) && explanation.test(s) && s.length > 20)
    }))
  }

  function changeSummary(group) {
    if (!group.before.length) return 'New wording'
    if (!group.after.length) return 'Removed wording'
    if (group.before.length === 1 && group.after.length === 1) {
      const periods = /\b\d+\s+(?:hours?|days?|weeks?|months?|years?|timer|dager|uker|måneder|år)(?!\p{L})/giu
      const [a,b] = [group.before[0], group.after[0]]
      const left = a.match(periods), right = b.match(periods)
      if (left?.length === 1 && right?.length === 1 &&
          a.replace(periods, '#') === b.replace(periods, '#')) {
        return 'Time period changed from ' + left[0] + ' to ' + right[0]
      }
    }
    return 'Wording changed'
  }

  return { topics, clauses, find, diff, cookies, changeSummary, limit: 300000 }
})()
