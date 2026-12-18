// Pure local analysis shared by both browser builds and the Node tests.
// The labels explain what to look for. Only the source is evidence of a practice.
globalThis.Policy = (() => {
  const topics = [
    ['ai', byaText('aiTraining'), byaText('canTheyUseYourWorkTo'),
      /\b(ai|artificial intelligence|machine learning|ki|kunstig intelligens)\b|train(?:ing)? (?:our |their )?(?:\w+ ){0,2}models?|modelltrening/i],
    ['sharing', byaText('dataSharing'), byaText('checkWhoReceivesYourInformationAnd'),
      /\b(?:disclos(?:e|ing)|sell(?:ing)?|shar(?:e|ing)|transfer(?:ring)?|send(?:ing)?)\b.{0,85}\b(?:personal|your (?:details|information|data|address|email|name|location)|data|information|identifiers|third[- ]parties|advertisers|partners)\b|\b(?:data|information|identifiers)\b.{0,60}\b(?:shared|sold|disclosed|transferred|third[- ]parties|advertisers)\b|data broker|tredjepart|deler (?:dine|opplysninger)|selger/i],
    ['retention', byaText('retentionDeletion'), byaText('checkWhenTheClockStartsAnd'),
      /retain|retention|delet|eras(?:e|ure)|ke(?:ep|pt) (?:your|personal|data)|slett|oppbevar|lagres/i],
    ['billing', byaText('renewalCancellation'), byaText('checkTheNextChargeCancellationDeadline'),
      /renew|charge[ds]?\b|subscription|refund|cancell?|free trial|recurring|forny|abonnement|angrerett|refusjon|prøveperiode|oppsig/i],
    ['rights', byaText('contentRights'), byaText('keepingOwnershipCanStillLetThe'),
      /(?:your|user|uploaded) (?:work|content|post|file|photo).{0,60}licen[cs]e|licen[cs]e.{0,70}(?:your|user) (?:work|content|post|file|photo)|royalty|perpetual|ownership|intellectual property|rights? to (?:use|modify)|lisens|opphavsrett|eierskap/i],
    ['ads', byaText('adsProfiling'), byaText('lookForProfilingAcrossSitesAnd'),
      /marketing|advertis|\bads\b|profiling|cross[- ]site|targeting|markedsføring|annonser|reklame|profilering/i],
    ['location', byaText('location'), byaText('checkWhetherTheyUseAnApproximate'),
      /location|\bgps\b|posisjon|lokasjon/i],
    ['disputes', byaText('disputes'), byaText('lookForLimitsOnWhereAnd'),
      /arbitrat|class action|governing law|jurisdiction|voldgift|verneting/i],
    ['access', byaText('accountAccess'), byaText('checkWhenTheServiceCanRestrict'),
      /suspend|terminat|deactivat|utesteng|sperre konto/i],
    ['choices', byaText('yourChoices'), byaText('checkHowToWithdrawAChoice'),
      /opt[- ]out|\bwithdraw(?:al|ing)?\b|object to|portability|request (?:a copy|access)|trekke tilbake|innsyn|reservere/i],
    ['metrics', byaText('analytics'), byaText('lookForWhatIsMeasuredWho'),
      /analyt|audience measurement|performance cookies|statistikk|analyse/i],
    ['basis', byaText('legitimateInterest'), byaText('lookForSeparateObjectionControlsIn'),
      /legitimate interest|berettiget interesse/i],
    ['collection', byaText('informationCollected'), byaText('checkWhichIdentifiersAndActivityAre'),
      /collect|ip address|device id|browser history|browsing|samler inn|ip-adresse/i],
    ['security', byaText('security'), byaText('checkWhichSafeguardsTheServiceDescribes'),
      /encrypt|security measures|data breach|krypter|sikkerhetstiltak/i],
    ['updates', byaText('changesToTerms'), byaText('checkWhenNewRulesTakeEffect'),
      /effective (?:date|from|on)|update (?:these|this|our)|change (?:these|this|our)|trer i kraft|endrer (?:disse|våre)/i]
  ].map(([id, name, help, pattern]) => ({ id, name, help, pattern }))

  // A partner's own use is relevant even if the text never says "share".
  // Quote the actor's words without inferring that a transfer took place.
  const partnerUse = /\b(?:partners|affiliates|advertisers)\s+(?:(?:may|can|will|also|independently|not|do)\s+){0,4}(?:use|process)\s+(?:your |those |personal |account )?(?:data|information|uploads|content)\b|partnere (?:kan |vil )?(?:bruke|behandle) (?:dine |person)?opplysninger|partnere (?:kan |vil )?bruke opplysningene dine/i
  const backupPeriod = /\b(?:keep|store|retain)\b.{0,60}\b(?:backups?|logs?|records?|messages?)\b.{0,35}\bfor\b|\b(?:backups?|logs?|records?) (?:are |is )?(?:kept|stored) for\b/i
  const noStorage = /\b(?:never|not|don['’]t|won['’]t) (?:store|keep|retain|log)\b.{0,60}\b(?:logs?|history|metadata|data|activity|messages?|records?|addresses?)\b/i
  const storageLimit = /(?:\b(?:within|for|after|up to|no more than|at most)\b.{0,26}\b\d+\)? (?:hours?|days?|months?|years?)\b|\bdeleted (?:once|when|as soon as)\b)/i
  const deadline = /\bcancel(?:lation)?\b.{0,65}\b(?:before|deadline|hours?|days?|weeks?)\b|\bsi opp\b.{0,55}\b(?:før|senest|innen)\b/iu
  const lastingRights = /(?:beholder|har fortsatt) (?:disse |alle )?rettighetene|rettighetene.{0,45}etter (?:slett|opphør)|(?:retain|keep)s? (?:all |the |these |your |full )?(?:(?:ownership|content|licen[cs]e) rights?\b|ownership\b|rights?, title and interest)/i
  const safeguard = /(?:technical|organizational|organisational|security) (?:and (?:organi[sz]ational|technical) )?(?:measures|safeguards)|(?:keep|keeping) (?:your |personal )?(?:data|information) (?:safe|secure)/i
  // Keep ordinary billing matches; only disambiguate clearly non-payment uses.
  const recurringBilling = /\b(?:plan|subscription|trial) rolls? over (?:every|each|automatically)|\bpayments? recur(?:s|ring)?\b/i
  const otherBilling = /renew|subscription|refund|cancell?|free trial|recurring|forny|abonnement|angrerett|refusjon|prøveperiode|oppsig/i
  const explicitChargePrice = /\bcharge[ds]?\s+(?:you\s+)?(?:\p{Sc}\s*\d|(?:USD|EUR|NOK|GBP|CAD|AUD|COP)\s*\d|\d+(?:[.,]\d+)?\s*(?:kr|USD|EUR|NOK|GBP|CAD|AUD|COP|dollars?|euros?)\b|(?:an?\s+)?(?:[\p{L}-]+\s+){0,3}fees?\b|(?:your|the|a)\s+(?:(?:credit|debit|payment)\s+)?card\b)/iu
  const legalCharge = /\bcharged with\b.{0,55}\b(?:crimes?|offen[cs]es?|felon(?:y|ies)|misdemeanou?rs?)\b|\b(?:criminal|felony|criminal offence) charges?\b|\bcharged\b.{0,35}\b(?:prosecutors?|indictment)\b/i
  const electricCharge = /\b(?:battery|batteries|charger|electric vehicle|power bank|electric(?:al)? charge)\b|\b(?:devices?|cells?)\b.{0,35}\b(?:charges? overnight|charged (?:automatically )?(?:every night|overnight)|hold(?:s)? an? electric charge)\b/i
  const extraPatterns = {
    ai:/\b(?:improv\w*|train\w*|develop\w*)\b.{0,60}\blanguage models?\b/i,
    sharing:[partnerUse, /\bthird part(?:y|ies)\b.{0,55}\b(?:data|information)\b.{0,65}\bshare it\b|\bshare your payment credentials?\b|dele personopplysningene dine med/i],
    retention:[backupPeriod,noStorage], rights:lastingRights, security:safeguard,
    billing:[deadline, recurringBilling]
  }
  for (const topic of topics) {
    const extra = extraPatterns[topic.id]
    if (extra) topic.pattern = new RegExp([topic.pattern].concat(extra).map(p=>p.source).join('|'),'iu')
  }

  // Keep the same sense of each term in highlights, full results and comparisons.
  function matchesTopic(topic, line) {
    if (!topic.pattern.test(line)) return false
    switch (topic.id) {
      case 'retention':
        if (lastingRights.test(line) && !/\b(?:records|logs|personal data|personopplysninger)\b/i.test(line)) return false
        if (safeguard.test(line) && !/retain|delet|eras|for \d+/i.test(line)) return false
        return !/\bdelete (?:the |these |all |empty |selected ){0,3}(?:rows?|columns?|cells?)\b/i.test(line) || /personal data|records|account/i.test(line)
      case 'disputes':
        return !/(?:representatives?|data protection laws?).{0,80}jurisdictions?/i.test(line) || /court|dispute|arbitrat/i.test(line)
      case 'billing':
        if (!/\bcharge[ds]?\b/i.test(line)) return !electricCharge.test(line) || /fee|cost|pay|subscription|refund/i.test(line)
        if (!electricCharge.test(line) && !legalCharge.test(line)) return true
        return explicitChargePrice.test(line) || otherBilling.test(line) || deadline.test(line) || recurringBilling.test(line)
      case 'location':
        return !/\b(?:store|office|shop|branch|retail) (?:\w+ ){0,4}locations?\b/i.test(line) || /gps|your location/i.test(line)
      case 'sharing':
        if (/\b(?:goods|items|products) sold\b/i.test(line) && !/personal data|personal information|identifiers/i.test(line)) return false
        return !/selger|tredjepart/i.test(line) || /deler|opplysning|data|informasjon|personvern|tilgang|cookies/i.test(line)
      default:
        return true
    }
  }

  function clauses(text) {
    return text.normalize('NFC').split(/\n+|(?<=[.!?])\s+(?=[A-ZÆØÅ“"0-9])/u)
      .map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean)
  }

  function find(text, priorities = []) {
    const lines = clauses(text)
    return topics.map(topic => ({
      ...topic, pinned: priorities.includes(topic.id),
      quotes: lines.filter(line => matchesTopic(topic,line))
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
        const matches = topics.filter(t => matchesTopic(t,line))
        const topic = matches.find(t => priorities.includes(t.id)) || matches[0]
        const id = topic?.id || 'other'
        if (!groups.has(id)) groups.set(id, { id, name: topic?.name || byaText('otherWording'),
          pinned: priorities.includes(id), before: [], after: [], tags: new Set() })
        const group = groups.get(id)
        group[side].push(line)
        for (const match of matches) group.tags.add(match.id)
      }
    }
    return { added, removed, groups: [...groups.values()].flatMap(pairPeriods).sort((a, b) =>
      Number(b.pinned) - Number(a.pinned) || Number(a.id === 'other') - Number(b.id === 'other')) }
  }

  const periods = /\b\d+\s+(?:hours?|days?|weeks?|months?|years?|timer|dager|uker|måneder|år)(?!\p{L})/giu
  // Split a topic only when every clause has one unique, unchanged frame.
  // Partial matches, duplicate frames and multi-period sentences stay grouped.
  function pairPeriods(group) {
    if (group.before.length < 2 || group.before.length !== group.after.length) return [group]
    function index(lines) {
      const byFrame = new Map()
      for (const line of lines) {
        if (line.match(periods)?.length !== 1) return null
        const frame = line.replace(periods,'#')
        if (byFrame.has(frame)) return null
        byFrame.set(frame,line)
      }
      return byFrame
    }
    const left = index(group.before), right = index(group.after)
    if (!left || !right) return [group]
    const pairs = []
    for (const [frame,before] of left) {
      const after = right.get(frame)
      if (!after) return [group]
      const tags = new Set(topics.filter(t=>matchesTopic(t,before)||matchesTopic(t,after)).map(t=>t.id))
      pairs.push({...group,before:[before],after:[after],tags})
    }
    return pairs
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
    const choices = ['Accept','Decline','Settings'].map(name => {
      const evidence = []
      for (const [i,line] of lines.entries()) {
        if (buttons.includes(line) || choice(line)!==name || line.length<=20) continue
        if (accept.test(line) && decline.test(line) && !/do not accept/i.test(line)) continue
        const next = lines[i+1]
        // Never use another control's explanation to describe this choice.
        const linked = next && !buttons.includes(next) && !choice(next) &&
          (qualification.test(next) || contrast.test(next) ||
           /^(?:(?:we|our partners|you) (?:may |will |can )?still|(?:vi|du) kan fortsatt|(?:essential|necessary) cookies (?:will )?remain)\b/i.test(next))
        evidence.push(linked ? line+' '+next : line)
      }
      const button = buttons.find(b => choice(b)===name)
      const plain = button && evidence.length===1 ? PlainLanguage.cookie(name,button,evidence[0]) : undefined
      return {name, button, evidence, plain}
    })
    // An "accept all" sentence can just point back to the policy. Look at
    // the consent sentence before it, without assigning it to other buttons.
    const yes = choices[0]
    if (/^(?:accept all|godta alle)$/i.test(yes.button) && !yes.plain) {
      const explanation = PlainLanguage.optionalCookies(lines.filter(s=>!buttons.includes(s)),yes.evidence)
      if (explanation) {
        yes.plain = explanation.summary
        yes.evidence.unshift(explanation.source)
      }
    }
    return choices
  }

  function cookieSummary({text,buttons}) {
    const choices = cookies(text,buttons)
    const accept = choices[0]
    // A cross-reference is evidence, but cannot explain the button by itself.
    if (accept.button && !accept.plain && accept.evidence.length===1 && PlainLanguage.referral.test(accept.evidence[0])) {
      accept.plain = byaText('cookieReferralGap')
    }
    const all = clauses(text)
    const lines = all.filter(s=>s.length>22 && !buttons.includes(s) &&
      !choices.some(c=>c.evidence.some(q=>q.includes(s))))
    const purpose = lines.find(s=>/with (?:your )?consent|med (?:ditt )?samtykke|optional cookies|valgfrie informasjonskapsler/i.test(s)) ||
      lines.find(s=>/analytics|analysere|analy[sz]e traffic|advertising|markedsføring|personaliz|statistikk/i.test(s)) || lines[0]
    if (!purpose || choices[0].plain && choices[0].evidence.length>1) return {choices}
    const next = all[all.indexOf(purpose)+1]
    const linked = next && !buttons.includes(next) && !choices.some(c=>c.evidence.includes(next)) &&
      (contrast.test(next) || qualification.test(next))
    return {choices,purpose:linked ? purpose+' '+next : purpose}
  }

  // Restrict paraphrases to short, unambiguous constructions. All other
  // findings retain the complete sentence, including exceptions and qualifiers.
  function takeaway(topic, quote) {
    const s = quote.trim()
    const conditional = /\b(unless|except|only if|provided that|subject to|however|but|where required|if|until)\b/i
    if (conditional.test(s)) return byaText('checkTheCondition') + ' ' + s
    const training = /^we (do not |may |will |never |will not )?(?:use (your (?:private |public )?(?:uploads|content|posts|data)) to train (?:our )?AI models|train (?:our )?AI models on (your (?:private |public )?(?:uploads|content|posts|data)))\.?$/i.exec(s)
    if (topic.id === 'ai' && training && !/train our AI models/i.test(s)) {
      const verb = /not|never/i.test(training[1]) ? 'trainingNo' :
        /may/i.test(training[1]) ? 'trainingMay' : /will/i.test(training[1]) ? 'trainingWill' : 'trainingYes'
      return byaText(verb,training[2] || training[3])
    }
    const keep = /^we (?:retain|keep) ((?:your )?(?:account data|backups|billing records|logs|messages|profile data|data|personal information)) for (\d+ (?:days?|months?|years?)) after ((?:account )?(?:closure|deletion|deactivation))\.?$/i.exec(s)
    if (topic.id === 'retention' && keep) return byaText('retentionPeriod',keep[3],keep[1],keep[2])
    if (topic.id === 'billing' && /^your (?:trial|subscription) (?:automatically renews|renews automatically)/i.test(s)) return byaText('checkWhenToCancel') + ' ' + s
    if (topic.id === 'sharing' && /^we (?:do not|never) sell (?:your )?personal (?:data|information)(?: to advertisers)?\.?$/i.test(s)) {
      return s + ' ' + byaText('checkSeparatelyForOtherSharing')
    }
    return s
  }

  // Identify decision-relevant statements before falling back to topic excerpts.
  // A heading provides scope only, never evidence by itself.
  function practical(lines) {
    const seen = new Set(), facts = []
    let scope = ''
    for (const [position,quote] of lines.entries()) {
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
        facts.push({id,name,scope,summary,help,quote,position})
      }
      const billing = /^(?:purchase,? )?renewal,? billing and refunds are handled by ([\p{L} &-]{2,48}) under (?:the )?(.{3,110})\.$/iu.exec(quote)
      const terms = /^(.{2,110}) (?:are|is) licensed under (?:the )?([^,]{3,95}agreement)(?:, adopted through the marketplace)?\.$/i.exec(quote)
      const cap = /(?:total )?liability (?:under these terms )?is limited to (.{3,160})\.$/i.exec(quote)
      if (billing) fact('billing',byaText('whoHandlesBilling'),byaText('billingParty',billing[1]),byaText('billingRules',billing[2]))
      else if (terms) fact('contract',byaText('whichTermsApply'),byaText('termsApply',terms[1],terms[2]),byaText('readTheReferencedAgreementTooThis'))
      else if (/\bno (?:separate )?(?:uptime|availability) (?:guarantee|commitment)\b/i.test(quote)) {
        fact('availability',byaText('isUptimeGuaranteed'),quote,byaText('checkWhichServiceAgreementCoversAn'))
      } else if (/\b(?:if|when) (?:a |the )?scan (?:errors|fails), (?:the )?check passes\b/i.test(quote)) {
        fact('security',byaText('canAFailedScanPass'),quote,byaText('checkTheLogBeforeRelyingOn'))
      } else if (/\b(?:free|no cost)\b/i.test(quote) && /\b(?:amount is nothing|liability is zero|warranty disclaimer)\b/i.test(quote)) {
        fact('liability',byaText('whatIfYouUseTheFree'),quote,byaText('checkTheWarrantyDisclaimerBeforeRelying'))
      } else if (/\b(?:commercially|commercial use)\b/i.test(quote) && /\b(?:you may|permitted|allowed)\b/i.test(quote)) {
        fact('contract',byaText('canYouUseItCommercially'),quote,byaText('checkTheLicenceConditionsForRedistribution'))
      } else if (cap) {
        fact('liability',byaText('whatLimitsCompensation'),quote,byaText('checkTheCapTheTimePeriod'))
      } else if (/\b(?:data processing addendum|data processing agreement)\b.{0,80}\b(?:applies|part of|incorporated)\b/i.test(quote)) {
        fact('contract',byaText('whenDoExtraDataTermsApply'),quote,byaText('readTheSeparateDataTermsIf'))
      } else if (/\b(?:data (?:stays|remains) (?:inside|within)|data is (?:stored|hosted) (?:in|within))\b/i.test(quote) && !/in (?:a |the |your )?(?:user group|account|file|database)\b/i.test(quote)) {
        fact('collection',byaText('whereDoesTheDataStay'),quote,byaText('checkTheStorageLocationForThe'))
      } else if (/permission scopes|what an app can access/i.test(quote) && /install screen/i.test(quote)) {
        fact('collection',byaText('whatCanTheAppAccess'),quote,byaText('checkThePermissionsShownDuringInstallation'))
      } else if (/\b(?:shall not|may not|must not|prohibited from)\b.{0,70}\b(?:resell|redistribute|reverse engineer|sublicen[cs]e)\b/i.test(quote)) {
        fact('contract',byaText('whichUsesAreRestricted'),quote,byaText('checkWhetherYourIntendedUseIs'))
      } else if (/\b(?:may|can|reserve the right to) (?:immediately )?(?:terminate|suspend)\b/i.test(quote)) {
        fact('access',byaText('whenCouldYouLoseAccess'),quote,byaText('lookForNoticePeriodsAndHow'))
      } else if (/automatically (?:renews?\b|bill you)|renews? automatically|automatic renewal|cancel at least|cancellation deadline|fornyes automatisk/i.test(quote) || deadline.test(quote)) {
        fact('billing',byaText('whenShouldYouCancel'),quote,byaText('checkTheDeadlineBeforeTheNext'))
      } else if (/\b(?:binding arbitration|waive.{0,45}class action)\b/i.test(quote)) {
        fact('disputes',byaText('howAreDisputesHandled'),quote,byaText('lookForAnOptoutDeadline'))
      } else if (/\b(?:royalty.free|perpetual|irrevocable)\b/i.test(quote) && /licen[cs]e|your content/i.test(quote)) {
        fact('rights',byaText('canTheServiceReuseYourWork'),quote,byaText('checkWhetherTheLicenceContinuesAfter'))
      }
    }
    return facts
  }

  // Link adjacent evidence without replacing pronouns or assigning permission
  // to a party inferred from the text. Labels describe the connection only.
  const qualification = /^(?:unless|except|only (?:if|when|where)|provided that|subject to|this (?:does not apply|excludes|applies only)|med mindre|unntatt|bare hvis|dette gjelder (?:ikke|bare))\b/i
  const contrast = /^(?:however|but|nevertheless|men|likevel|derimot)\b/i
  const otherParty = /^(?:(?:these |our |other )?(?:third.party |advertising |business )?(?:partners|affiliates|advertisers|providers|processors|vendors)|(?:våre |disse )?(?:partnere|leverandører|annonsører))\b/i
  const topicById = new Map(topics.map(t=>[t.id,t]))
  const mentions = (id,s) => topicById.has(id) && matchesTopic(topicById.get(id),s)
  const records = [/\bIP address/i, /\blogs?\b/i, /\bbackups?\b/i, /\brecords?\b/i, /\bmessages?\b/i,
    /\bdata\b/i, /\binformation\b/i, /opplysninger|opplysningene/i, /\blogger\b/i]
  const sameData = (a,b) => records.some(pattern=>pattern.test(a) && pattern.test(b))

  function connection(id, a, b) {
    if (!a || !b || /[?]$/.test(b) || /^(?:\d+\.\s+)?[^.!?]{1,65}\s+[·|–—]\s+[^.!?]{1,65}$/.test(b)) return
    const same = mentions(id,b)
    if (qualification.test(b)) {
      if (/^(?:subject to|except to|except for)\b/i.test(b) && !same && !/\b(?:this|these|such|those)\b/i.test(b)) return
      return 'linkedCondition'
    }
    if (contrast.test(b)) {
      // A contrast about another topic may open an unrelated section.
      if (same || !topics.some(t=>matchesTopic(t,b)) || otherParty.test(b.replace(/^\w+,?\s+/,''))) return 'linkedContrast'
      return
    }
    if (/^(?:this (?:restriction|rule|exception|limit|requirement) applies|dette gjelder også)\b/i.test(b)) return 'linkedCondition'
    if (id==='billing' && deadline.test(b)) return 'linkedDeadline'
    if (id==='retention') {
      if (backupPeriod.test(b)) return 'linkedDetail'
      if (/^(?:this may include keeping|this includes retaining|dette inkluderer lagring)\b/i.test(b)) return 'linkedDetail'
      if (same && /^(?:if|when|where|hvis|dersom|når)\b/i.test(b) && sameData(a,b)) return 'linkedCondition'
      if (same && /^(?:for example|for eksempel)\b/i.test(b)) return 'linkedDetail'
    }
    if (['ai','sharing','collection','ads','metrics'].includes(id) && otherParty.test(b) &&
        (partnerUse.test(b) || mentions('ai',b) || /\b(?:receive|access|process|collect|sell|use|motta|bruke|behandle)\b/i.test(b))) return 'linkedParty'
    if (id==='sharing' && /\b(?:sell|sold|selger)\b/i.test(a) &&
        /^(?:we (?:may |will |also |only |do not ){0,3}(?:share|disclose)|vi (?:kan |vil |også )?(?:dele|deler))\b/i.test(b) && same) return 'linkedSharing'
    if (id==='choices' || id==='disputes') {
      if (/^if you opt out\b/i.test(b) && /opt.out/i.test(a)) return 'linkedCondition'
      if (/opt.out|arbitrat/i.test(a) && /(?:opt.out|decline).{0,140}\b(?:within|before|days)\b/i.test(b)) return 'linkedDeadline'
    }
    if (id==='security' && /^these (?:security )?measures include\b/i.test(b)) return 'linkedDetail'
    if (same && /^(?:they|de)\b/i.test(a) && /^(?:they|de)\b/i.test(b)) return 'linkedDetail'
  }

  function leadIn(id, prev, line) {
    if (!prev || prev.length>650) return
    if (/^(?:if|when|unless|only if|for|hvis|dersom|når|med mindre)\b/i.test(prev) && /[:,]$/.test(prev)) return 'linkedCondition'
    if (/^(?:they|these (?:partners|providers)|de|disse (?:partnerne|leverandørene))\b/i.test(line) &&
        /\b(?:third.party|partners|vendors|providers|advertisers|processors|affiliates|partnere|tredjeparter|leverandører)\b/i.test(prev)) return 'linkedContext'
    if (/^(?:this includes|this means|dette inkluderer|dette betyr)\b/i.test(line) && /[.!]$/.test(prev)) return 'linkedContext'
    if (mentions(id,prev) && (qualification.test(line) || contrast.test(line) || otherParty.test(line))) return 'linkedContext'
  }

  function withContext({position,...item}, lines, offsets) {
    const first = leadIn(item.id,lines[position-1],item.quote)
    const start = first ? position-1 : position
    const parts = first ? [{label:first,text:lines[start]}] : []
    parts.push({text:item.quote})
    for (let i=position+1; i<lines.length && parts.length<3; i++) {
      const label = connection(item.id, lines[i-1], lines[i])
      if (!label) break
      parts.push({label,text:lines[i]})
    }
    item.sourceOffset = offsets[start]
    if (parts.length===1) return item
    const quote = parts.map(p=>p.text).join(' ')
    return {...item,quote,summary:quote,parts}
  }

  // Favor concrete consequences over topic order. These cues order excerpts,
  // never infer permission, safety or whether a statement is affirmative.
  const evidence = {
    sharing:/\b(?:sell(?:ing)?|sold|refuse to share|share anonymous|disclose your|share your|share personal)\b|deler (?:dine|person)|selger (?:aldri |ikke )?data/i,
    ai:/\btrain(?:ing)?\b|language models?|trene|modelltrening/i,
    retention:/as long as (?:necessary|needed)|(?:delete|retain).{0,80}(?:obligations|legal claims)|(?:\d+|to|tre|seks|tolv) (?:dager|timer|år|måneder)/i,
    rights:lastingRights,
    billing:/renew|recur|rolls? over|forny|before.{0,30}charge/i,
    choices:/withdraw (?:your )?consent|opt.out of|trekke tilbake samtykke/i,
    ads:/(?:personalized|targeted) (?:ads|advertis)|profilering/i,
    location:/\b(?:live|precise|exact|real.time) location\b/i,
    security:safeguard
  }

  function relevance(id, quote) {
    if (quote.length <= 18 || /[?:]$/.test(quote)) return 0
    const sentence = /[.!]["”)]?$/.test(quote)
    const action = /\b(?:we|you|our partners|vi|du|may|will|must|shall|can|never|ikke|kan|må)\b/i.test(quote)
    if (!sentence && (!action || /^(?:how|what|why|where|when|who|more ways|hvordan|hvilke|hvor|hvem)\b/i.test(quote))) return 0
    if (/\b(?:this|our) (?:overall )?(?:privacy )?(?:policy|notice|statement)\b.{0,70}\b(?:explains|describes|sets out|covers)\b/i.test(quote)) return 1
    if (id==='sharing' && /\b(?:sell(?:ing)?|sold|refuse to share|do not share|never share|selger ikke)\b/i.test(quote) &&
        /\b(?:we|our partners|will|never|not|don.t|vi)\b/i.test(quote)) return 4
    if (id==='retention' && (noStorage.test(quote) || storageLimit.test(quote))) return 4
    if (evidence[id]?.test(quote)) return 3
    return sentence && action ? 2 : 1
  }

  function highlights(text, priorities = [], limit = 3) {
    const lines = clauses(text)
    const facts = practical(lines)
    const offsets = []
    const positions = new Map()
    let offset = 0
    for (const [i,line] of lines.entries()) {
      if (!positions.has(line)) positions.set(line,i)
      offsets.push(offset)
      offset += line.length+1
    }
    const candidates = []
    for (const t of find(text, priorities)) {
      if (facts.some(f=>f.id===t.id)) continue
      for (const quote of t.quotes) {
        const rank = relevance(t.id,quote)
        if (rank) candidates.push({t,quote,rank})
      }
    }
    const result = [...facts]
    const seen = new Set(facts.map(f=>f.quote))
    const covered = new Set(facts.map(f=>f.id))
    const pinned = id => Number(priorities.includes(id))
    candidates.sort((a,b)=>pinned(b.t.id)-pinned(a.t.id) || b.rank-a.rank)
    for (const {t,quote} of candidates) {
      if (covered.has(t.id) || seen.has(quote)) continue
      seen.add(quote)
      covered.add(t.id)
      result.push({id:t.id, name:t.name, summary:takeaway(t,quote), quote, help:t.help,position:positions.get(quote)})
    }
    result.sort((a,b)=>pinned(b.id)-pinned(a.id))
    return result.slice(0,limit).map(item=>PlainLanguage.present(withContext(item,lines,offsets)))
  }

  // Keep visitor examples attached to their heading. A provider's separate
  // client records don't describe what a shop visitor supplies.
  function dialogHighlights(text, priorities = [], limit = 3) {
    const lines = clauses(text)
    const i = lines.findIndex(s=>/^(?:website )?visitor data(?: \(collected by our clients['’] websites\))?:$/i.test(s))
    if (i<0) return highlights(text, priorities, limit)
    // A detached "we delete it" can refer to an unrelated service or
    // request. Don't imply that "it" refers to the visitor data above.
    const items = highlights(text, priorities, limit+3).filter(item=>
      item.parts || !/\b(?:it|them|this information|these data)\b/i.test(item.quote)).slice(0,limit)
    const [heading,technical,usage] = lines.slice(i,i+3)
    const info = /^technical information: ([a-z ,]+)\.?$/i.exec(technical)
    const activity = /^usage data: how visitors interact \(([a-z ,]+)\)\.?$/i.exec(usage)
    if (!info || !activity) return items
    const labels = new Map([
      ['ip address','visitorIp'],['device info','visitorDevice'],['device information','visitorDevice'],
      ['pages viewed','visitorPages'],['clicks','visitorClicks'],['scrolls','visitorScrolls'],['form submissions','visitorForms']
    ])
    const values = [info[1],activity[1]].flatMap(s=>s.toLowerCase().split(/, */))
    const examples = values.filter(v=>labels.has(v)).map(v=>byaText(labels.get(v)))
    if (!examples.length || values.some(v=>/\b(?:not|except|never|excluding|unless|only|without)\b/i.test(v))) return items
    const visitor = {id:'collection',name:byaText('informationCollected'),plain:true,
      summary:byaText('visitorExamples',examples.join(', ')),quote:[heading,technical,usage].join('\n'),help:byaText('visitorScope')}
    const result = [visitor]
    const tracking = lines[i+3]
    if (/^data collected by tracking: (?:cookies, web beacons, etc\., )?including data from:$/i.test(tracking)) {
      const tools = []
      for (const name of lines.slice(i+4,i+16)) {
        if (!/^[A-Z][\w.-]*(?: [A-Z][\w.-]*){0,4}$/.test(name) || name.length>70) break
        tools.push(name)
        if (tools.length===3) break
      }
      if (tools.length) result.push({id:'metrics',name:byaText('analytics'),plain:true,
        summary:byaText('policyTools',tools.join(', ')),quote:[tracking,...tools].join('\n'),help:byaText('visitorScope')})
    }
    return [...result,...items.filter(item=>!result.some(r=>r.id===item.id))].slice(0,limit)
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

  function announcement(group, email, result = {}) {
    const normalize = s => s.toLowerCase().replace(/\s+/g,' ').trim()
    const lines = clauses(email)
    const exact = new Set(lines.map(normalize))
    if (group.after.length && group.after.every(s => exact.has(normalize(s)))) return byaText('newWordingAlsoAppearsInThe')
    const topics = topicsForGroup(group)
    const related = lines.filter(s => topics.some(t => matchesTopic(t,s)))
    if (!related.length) {
      result.missing = true
      return byaText('emailMissing',group.name)
    }
    const amounts = /\b\d+(?:[.,]\d+)?\s*(?:days?|hours?|weeks?|months?|years?|timer|dager|uker|måneder|år|USD|EUR|NOK)(?!\p{L})|[$€£]\d+(?:[.,]\d+)?/giu
    const values = group.after.join(' ').match(amounts) || []
    const found = new Set((related.join(' ').match(amounts)||[]).map(normalize))
    const missing = values.filter(v => !found.has(normalize(v)))
    if (missing.length) {
      result.missing = true
      return byaText('emailFigures',missing.slice(0,3).join(', '))
    }
    // Overlap alone cannot establish the same subject, scope or condition.
    if (values.length) result.missing = true
    return values.length ? byaText('topicAndFiguresAppearInThe') :
      byaText('relatedTopicOnlyCheckWhetherThe')
  }

  function topicsForGroup(group) {
    return topics.filter(t => group.tags.has(t.id))
  }

  function changeSummary(group) {
    if (!group.before.length) return group.after.some(s => /^we may (?:use|sell|share|train|collect)\b/i.test(s)) ? byaText('newWordingAboutAPossibleUse') : byaText('newWording')
    if (!group.after.length) return group.before.some(s => /^we (do not|never|will not) /i.test(s)) ? byaText('possibleProtectionRemovedCheckForReplacement') : byaText('removedWording')
    if (group.before.length === 1 && group.after.length === 1) {
      const [a,b] = [group.before[0], group.after[0]]
      const neg = /^we (?:do not |never |will not |will never )(?=use |train |sell |share |collect |retain )/i
      const positive = s => s.replace(/^we (?:may |will )?/i,'')
      if (neg.test(a) && a.replace(neg,'') === positive(b) && /^we /i.test(b)) return byaText('removedRestriction')
      if (neg.test(b) && b.replace(neg,'') === positive(a) && /^we /i.test(a)) return byaText('newRestriction')
      const money = /[$€£]\s?\d+(?:[.,]\d+)?|\b\d+(?:[.,]\d+)?\s?(?:USD|EUR|NOK)\b/gi
      if (a.match(money)?.length === 1 && b.match(money)?.length === 1 && a.replace(money,'#') === b.replace(money,'#')) {
        return byaText('amountChange',a.match(money)[0],b.match(money)[0])
      }
      const left = a.match(periods), right = b.match(periods)
      if (left?.length === 1 && right?.length === 1 &&
          a.replace(periods, '#') === b.replace(periods, '#')) {
        return byaText('periodChange',left[0],right[0])
      }
    }
    if ([...group.before,...group.after].some(s => /\b(unless|except|subject to|only if|provided that)\b/i.test(s))) return byaText('checkChangesToConditionsOrExceptions')
    return byaText('wordingChanged')
  }

  return { topics, clauses, find, diff, cookies, cookieSummary, changeSummary, takeaway, highlights, dialogHighlights, metadata, words, announcement, limit: 300000 }
})()
