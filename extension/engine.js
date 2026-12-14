// Pure local analysis shared by both browser builds and the Node tests.
// The labels explain what to look for. Only the source is evidence of a practice.
globalThis.Policy = (() => {
  const topics = [
    ['ai', 'AI training', 'Can they use your work to train models? Look for an opt-out and limits on private content.',
      /\b(ai|artificial intelligence|machine learning|ki|kunstig intelligens)\b|train(?:ing)? (?:our |their )?(?:\w+ ){0,2}models?|modelltrening/i],
    ['sharing', 'Data sharing', 'Check who receives your information and whether money or other benefits change hands.',
      /\b(?:disclos(?:e|ing)|sell(?:ing)?|shar(?:e|ing)|transfer(?:ring)?|send(?:ing)?)\b.{0,85}\b(?:personal|your (?:details|information|data|address|email|name|location)|data|information|identifiers|third[- ]parties|advertisers|partners)\b|\b(?:data|information|identifiers)\b.{0,60}\b(?:shared|sold|disclosed|transferred|third[- ]parties|advertisers)\b|data broker|tredjepart|deler (?:dine|opplysninger)|selger/i],
    ['retention', 'Retention & deletion', 'Check when the clock starts and whether backups or legal exceptions extend the deadline.',
      /retain|retention|delet|eras(?:e|ure)|ke(?:ep|pt) (?:your|personal|data)|slett|oppbevar|lagres/i],
    ['billing', 'Renewal & cancellation', 'Check the next charge, cancellation deadline and refund conditions.',
      /renew|charge[ds]?\b|subscription|refund|cancell?|free trial|recurring|forny|abonnement|angrerett|refusjon|prøveperiode|oppsig/i],
    ['rights', 'Content rights', 'Keeping ownership can still let the service reuse or sublicense your work.',
      /(?:your|user|uploaded) (?:work|content|post|file|photo).{0,60}licen[cs]e|licen[cs]e.{0,70}(?:your|user) (?:work|content|post|file|photo)|royalty|perpetual|ownership|intellectual property|rights? to (?:use|modify)|lisens|opphavsrett|eierskap/i],
    ['ads', 'Ads & profiling', 'Look for profiling across sites and separate choices for personalized ads.',
      /marketing|advertis|\bads\b|profiling|cross[- ]site|targeting|markedsføring|annonser|reklame|profilering/i],
    ['location', 'Location', 'Check whether they use an approximate area or precise coordinates.',
      /location|\bgps\b|posisjon|lokasjon/i],
    ['disputes', 'Disputes', 'Look for limits on where and how you can bring a claim, including deadlines to opt out.',
      /arbitrat|class action|governing law|jurisdiction|voldgift|verneting/i],
    ['access', 'Account access', 'Check when the service can restrict or close your account.',
      /suspend|terminat|deactivat|utesteng|sperre konto/i],
    ['choices', 'Your choices', 'Check how to withdraw a choice, object or request a copy.',
      /opt[- ]out|\bwithdraw(?:al|ing)?\b|object to|portability|request (?:a copy|access)|trekke tilbake|innsyn|reservere/i],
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
    if (before.replace(/\s+/g,' ').trim() === after.replace(/\s+/g,' ').trim()) {
      return {added:[], removed:[], groups:[]}
    }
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
    const necessary = /(?:necessary|essential|required)(?: cookies)? only|only (?:strictly )?(?:necessary|essential|required)|kun nødvendige/i
    const decline = /reject|decline|avvis|do not accept|refuse|deny all/i
    const accept = /\baccept\b|allow all|godta|tillat/i
    const settings = /settings|manage|options|customi[sz]e|preferenc|innstillinger|tilpass|valg/i
    function choice(s) {
      if (decline.test(s) || necessary.test(s)) return 'Decline'
      if (settings.test(s)) return 'Settings'
      if (accept.test(s)) return 'Accept'
    }
    return ['Accept','Decline','Settings'].map(name => ({
      name, button: buttons.find(b => choice(b) === name),
      evidence: lines.filter(s => !buttons.includes(s) && choice(s) === name && s.length > 20 &&
        !(accept.test(s) && decline.test(s) && !/do not accept/i.test(s)))
    }))
  }

  // Restrict paraphrases to short, unambiguous constructions. All other
  // findings retain the complete sentence, including exceptions and qualifiers.
  function takeaway(topic, quote) {
    const s = quote.trim()
    const conditional = /\b(unless|except|only if|provided that|subject to|however|but|where required|if|until)\b/i
    if (conditional.test(s)) return 'Check the condition · ' + s
    const training = /^we (do not |may |will |never |will not )?(?:use (your (?:private |public )?(?:uploads|content|posts|data)) to train (?:our )?AI models|train (?:our )?AI models on (your (?:private |public )?(?:uploads|content|posts|data)))\.?$/i.exec(s)
    if (topic.id === 'ai' && training) {
      const verb = /not|never/i.test(training[1]) ? 'rules out using' :
        /may/i.test(training[1]) ? 'may use' : /will/i.test(training[1]) ? 'will use' : 'uses'
      return 'The service ' + verb + ' ' + (training[2] || training[3]) + ' for AI training.'
    }
    const keep = /^we (?:retain|keep) ([\w ]{1,60}) for (\d+ (?:days?|months?|years?)) after ([\w ]{1,50})\.?$/i.exec(s)
    if (topic.id === 'retention' && keep) return 'After ' + keep[3] + ', the service keeps ' + keep[1] + ' for ' + keep[2] + '.'
    if (topic.id === 'billing' && /^your (?:trial|subscription) (?:automatically renews|renews automatically)/i.test(s)) return 'Check when to cancel · ' + s
    if (topic.id === 'sharing' && /^we (?:do not|never) sell (?:your )?personal (?:data|information)(?: to advertisers)?\.?$/i.test(s)) {
      return s + ' Check separately for other sharing.'
    }
    return s
  }

  // Identify decision-relevant statements before falling back to topic excerpts.
  // A heading provides scope only, never evidence by itself.
  function practical(text) {
    const seen = new Set(), facts = []
    let scope = ''
    for (const quote of clauses(text)) {
      const heading = /^(.{1,65}?)\s+[·|–—]\s+(.{1,65})$/.exec(quote)
      if (heading && !/[.!?]$/.test(quote)) {
        scope = heading[1]
        continue
      }
      if (/^(?:Support|Trademarks|Contact us|General terms|Governing law)$/i.test(quote)) scope = ''
      const fact = (id,name,summary,help) => {
        const key = scope+'|'+name
        if (seen.has(key) || facts.length >= 40) return
        seen.add(key)
        facts.push({id,name,scope,summary,help,quote})
      }
      const billing = /^(?:purchase,? )?renewal,? billing and refunds are handled by ([\p{L} &-]{2,48}) under (?:the )?(.{3,110})\.$/iu.exec(quote)
      const terms = /^(.{2,110}) (?:are|is) licensed under (?:the )?([^,]{3,95}agreement)(?:, adopted through the marketplace)?\.$/i.exec(quote)
      const cap = /(?:total )?liability (?:under these terms )?is limited to (.{3,160})\.$/i.exec(quote)
      if (billing) fact('billing','Who handles billing?',billing[1]+' handles renewals, billing and refunds.','Check '+billing[2]+' for cancellation and refund rules.')
      else if (terms) fact('contract','Which terms apply?',terms[1]+' use the '+terms[2]+'.','Read the referenced agreement too. This review covers only the supplied text.')
      else if (/\bno (?:separate )?(?:uptime|availability) (?:guarantee|commitment)\b/i.test(quote)) {
        fact('availability','Is uptime guaranteed?',quote,'Check which service agreement covers an outage.')
      } else if (/\b(?:if|when) (?:a |the )?scan (?:errors|fails), (?:the )?check passes\b/i.test(quote)) {
        fact('security','Can a failed scan pass?',quote,'Check the log before relying on a passing result.')
      } else if (/\b(?:free|no cost)\b/i.test(quote) && /\b(?:amount is nothing|liability is zero|warranty disclaimer)\b/i.test(quote)) {
        fact('liability','What if you use the free version?',quote,'Check the warranty disclaimer before relying on the free version.')
      } else if (/\b(?:commercially|commercial use)\b/i.test(quote) && /\b(?:you may|permitted|allowed)\b/i.test(quote)) {
        fact('contract','Can you use it commercially?',quote,'Check the licence conditions for redistribution.')
      } else if (cap) {
        fact('liability','What limits compensation?',quote,'Check the cap, the time period and any exceptions for the product you use.')
      } else if (/\b(?:data processing addendum|data processing agreement)\b.{0,80}\b(?:applies|part of|incorporated)\b/i.test(quote)) {
        fact('contract','When do extra data terms apply?',quote,'Read the separate data terms if this applies to your use.')
      } else if (/\b(?:data (?:stays|remains) (?:inside|within)|data is (?:stored|hosted) (?:in|within))\b/i.test(quote)) {
        fact('collection','Where does the data stay?',quote,'Check the storage location for the specific product you use.')
      } else if (/permission scopes|what an app can access/i.test(quote) && /install screen/i.test(quote)) {
        fact('collection','What can the app access?',quote,'Check the permissions shown during installation for your app.')
      } else if (/\b(?:shall not|may not|must not|prohibited from)\b.{0,70}\b(?:resell|redistribute|reverse engineer|sublicen[cs]e)\b/i.test(quote)) {
        fact('contract','Which uses are restricted?',quote,'Check whether your intended use is covered by an exception.')
      } else if (/\b(?:may|can|reserve the right to) (?:immediately )?(?:terminate|suspend)\b/i.test(quote)) {
        fact('access','When could you lose access?',quote,'Look for notice periods and how to retrieve your data.')
      } else if (/automatically renews|renews automatically|automatic renewal|cancel at least|cancellation deadline/i.test(quote)) {
        fact('billing','When should you cancel?',quote,'Check the deadline before the next charge.')
      } else if (/\b(?:binding arbitration|waive.{0,45}class action)\b/i.test(quote)) {
        fact('disputes','How are disputes handled?',quote,'Look for an opt-out deadline.')
      } else if (/\b(?:royalty.free|perpetual|irrevocable)\b/i.test(quote) && /licen[cs]e|your content/i.test(quote)) {
        fact('rights','Can the service reuse your work?',quote,'Check whether the licence continues after account deletion.')
      }
    }
    return facts
  }

  function highlights(text, priorities = [], limit = 3) {
    const result = practical(text)
    const seen = new Set(result.map(f=>f.quote))
    const covered = new Set(result.map(f=>f.id))
    for (const t of find(text, priorities)) {
      if (covered.has(t.id)) continue
      const quote = t.quotes.find(q => q.length > 18 && !seen.has(q))
      if (!quote) continue
      seen.add(quote)
      result.push({id:t.id, name:t.name, summary:takeaway(t,quote), quote, help:t.help})
    }
    result.sort((a,b)=>Number(priorities.includes(b.id))-Number(priorities.includes(a.id)))
    return result.slice(0,limit)
  }

  function metadata(text) {
    const date = /^(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|[a-z]{3,9} \d{1,2},? \d{4}|\d{1,2} [a-z]{3,9} \d{4})\b/i
    const data = {}
    for (const line of clauses(text.slice(0,5000))) {
      const m = /^(effective(?: date| from| on)?|published(?: on)?|last updated|version)\s*[:–-]?\s+(.+)/i.exec(line)
      if (!m) continue
      const key = m[1].toLowerCase().split(' ')[0]
      const value = key === 'version' ? m[2].match(/^v?\d+(?:\.\d+){0,4}/i)?.[0] : m[2].match(date)?.[0]
      if (value) data[key === 'last' ? 'updated' : key] ??= value
    }
    return data
  }

  // Token LCS is bounded so that pathological clauses fall back to full quotes.
  function words(left,right) {
    const split = s => s.match(/\s+|[\p{L}\p{N}]+|[^\s]/gu) || []
    const a = split(left), b = split(right)
    if (!a.length || !b.length || a.length * b.length > 90000 || Math.max(a.length,b.length)>1200) return null
    const grid = Array.from({length:a.length+1},()=>new Uint16Array(b.length+1))
    for (let i=a.length-1; i>=0; i--) for (let j=b.length-1; j>=0; j--) {
      grid[i][j] = a[i] === b[j] ? 1+grid[i+1][j+1] : Math.max(grid[i+1][j],grid[i][j+1])
    }
    const removed=[], added=[]
    let i=0,j=0
    while (i<a.length || j<b.length) {
      if (a[i] === b[j]) {
        removed.push([a[i++],false])
        added.push([b[j++],false])
      } else if (j===b.length || i<a.length && grid[i+1][j] >= grid[i][j+1]) removed.push([a[i++],true])
      else added.push([b[j++],true])
    }
    return [removed,added]
  }

  function announcement(group, email) {
    const normalize = s => s.toLowerCase().replace(/\s+/g,' ').trim()
    const lines = clauses(email)
    const exact = new Set(lines.map(normalize))
    if (group.after.length && group.after.every(s => exact.has(normalize(s)))) return 'New wording also appears in the email.'
    const topics = topicsForGroup(group)
    const related = lines.filter(s => topics.some(t => t.pattern.test(s)))
    if (!related.length) return 'No matching keywords in the email for ' + group.name + '.'
    const amounts = /\b\d+(?:[.,]\d+)?\s*(?:days?|hours?|weeks?|months?|years?|USD|EUR|NOK)\b|[$€£]\d+(?:[.,]\d+)?/gi
    const values = group.after.join(' ').match(amounts) || []
    const found = new Set((related.join(' ').match(amounts)||[]).map(normalize))
    const missing = values.filter(v => !found.has(normalize(v)))
    if (missing.length) return 'Related topic, but no matching ' + missing.slice(0,3).join(', ') + ' in the related email text.'
    return values.length ? 'Topic and figures appear in the email. Check the conditions.' :
      'Related topic only. Check whether the email explains the change.'
  }

  function topicsForGroup(group) {
    return topics.filter(t => group.tags.has(t.id))
  }

  function changeSummary(group) {
    if (!group.before.length) return group.after.some(s => /^we may (?:use|sell|share|train|collect)\b/i.test(s)) ? 'New wording about a possible use or permission' : 'New wording'
    if (!group.after.length) return group.before.some(s => /^we (do not|never|will not) /i.test(s)) ? 'Possible protection removed · check for replacement wording' : 'Removed wording'
    if (group.before.length === 1 && group.after.length === 1) {
      const periods = /\b\d+\s+(?:hours?|days?|weeks?|months?|years?|timer|dager|uker|måneder|år)(?!\p{L})/giu
      const [a,b] = [group.before[0], group.after[0]]
      const neg = /^we (?:do not |never |will not )(?=use |train |sell |share |collect |retain )/i
      const positive = s => s.replace(/^we (?:may |will )?/i,'')
      if (neg.test(a) && a.replace(neg,'') === positive(b) && /^we /i.test(b)) return 'Previous restriction removed · check the new permission'
      if (neg.test(b) && b.replace(neg,'') === positive(a) && /^we /i.test(a)) return 'New restriction on this practice'
      const money = /[$€£]\s?\d+(?:[.,]\d+)?|\b\d+(?:[.,]\d+)?\s?(?:USD|EUR|NOK)\b/gi
      if (a.match(money)?.length === 1 && b.match(money)?.length === 1 && a.replace(money,'#') === b.replace(money,'#')) {
        return 'Amount changed from ' + a.match(money)[0] + ' to ' + b.match(money)[0]
      }
      const left = a.match(periods), right = b.match(periods)
      if (left?.length === 1 && right?.length === 1 &&
          a.replace(periods, '#') === b.replace(periods, '#')) {
        return 'Time period changed from ' + left[0] + ' to ' + right[0]
      }
    }
    if ([...group.before,...group.after].some(s => /\b(unless|except|subject to|only if|provided that)\b/i.test(s))) return 'Check changes to conditions or exceptions'
    return 'Wording changed'
  }

  return { topics, clauses, find, diff, cookies, changeSummary, takeaway, highlights, metadata, words, announcement, limit: 300000 }
})()
