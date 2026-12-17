// Local reading aids. Only whole clauses with known roles and terms can be
// rewritten. A term explanation never asserts that the term applies to you.
globalThis.PlainLanguage = (() => {
  const units = new Map([
    ['hours','plainHours'], ['timer','plainHours'], ['days','plainDays'], ['dager','plainDays'],
    ['weeks','plainWeeks'], ['uker','plainWeeks'], ['months','plainMonths'], ['måneder','plainMonths'],
    ['years','plainYears'], ['år','plainYears']
  ])

  // The numeric slot accepts plural, positive integer durations. Keep less
  // familiar units, mixed numbers and conflicting written figures verbatim.
  function timed(key,count,unit) {
    const label = units.get(unit.toLowerCase())
    if (label && Number(count)>1) return byaText(key,byaText(label,count))
  }

  function rewrite(id, text) {
    if (text.length>450) return
    const s = text.replace(/\.$/,'')
    let m
    if (id==='billing') {
      m = /^(?:your subscription (?:automatically renews|renews automatically) unless (?:you cancel|cancelled|canceled) at least|abonnementet (?:ditt )?fornyes automatisk med mindre du sier (?:det )?opp minst) ([1-9]\d{0,4}) (\w+|måneder|år) (?:before (?:the )?(?:next )?renewal(?: date)?|før (?:neste )?fornyelse)$/iu.exec(s)
      if (m) return timed('plainRenewalCutoff',m[1],m[2])
      m = /^to (?:avoid|prevent) automatic renewal, you must cancel (?:your subscription )?at least ([1-9]\d{0,4}) (hours|days|weeks|months) (?:prior to|before) the (?:expiration|end) of (?:your|the) current subscription (?:period|term)$/i.exec(s)
      if (m) return timed('plainCancelNotice',m[1],m[2])
      if (/^unless you cancel your subscription before your billing date, you authorize us to charge the subscription fee for the next billing cycle to your payment method(?: \(see ["“]cancellation["”] below\))?$/i.test(s))
        return byaText('plainChargePermission')
      if (/^we['’]ll automatically bill you from the date you convert to a paid account and on each periodic renewal until cancellation$/i.test(s))
        return byaText('plainPaidPlan')
      if (/^you must cancel your subscription before it renews in order to avoid billing of the next periodic subscription fee$/i.test(s))
        return byaText('plainNextFee')
    }
    if (id==='retention') {
      m = /^system logs of your DNS requests are deleted from the service within ([1-9]\d{0,4}) (hours|days) and are only used for the purpose of DNS resolution$/i.exec(s)
      if (m) return timed('plainDnsLogs',m[1],m[2])
      m = /^(?:we (?:will )?(?:retain|keep) your (?:personal data|personal information) for (?:a maximum of|no more than|up to)|vi (?:oppbevarer|lagrer) personopplysningene dine i (?:maksimalt|opptil)) ([1-9]\d{0,4}) (\w+|måneder|år) (?:after you close your account|etter at du avslutter kontoen din)$/iu.exec(s)
      if (m) return timed('plainStorageMaximum',m[1],m[2])
      m = /^your personal (?:data|information) (?:will be|is|are) (?:retained|stored) for (?:a period of )?([1-9]\d{0,4}) (hours|days|weeks|months|years) (?:following|after) (?:the )?closure of your account$/i.exec(s)
      if (m) return timed('plainRetentionAfterClose',m[1],m[2])
      m = /^your personal (?:data|information) (?:will be|is|are) deleted within ([1-9]\d{0,4}) (hours|days|weeks|months|years) (?:following|after) (?:the )?closure of your account$/i.exec(s)
      if (m) return timed('plainRemovalAfterClose',m[1],m[2])
      m = /^we retain billing and payment information for (?:ten \((10)\)|([1-9]\d{0,3})) years after your last transaction to comply with accounting, tax, and financial regulations$/i.exec(s)
      if (m) return timed('plainLegalRetention',m[1] || m[2],'years')
      if (/^we will retain your personal data only for as long as necessary to fulfill the purposes for which we (?:have )?collected it$/i.test(s))
        return byaText('plainStoragePurpose')
    }
    if (id==='access') {
      m = /^we (?:may|reserve the right to) (suspend|terminate|suspend or terminate|terminate or suspend) your account (?:if|in the event that) you (?:breach|violate) these terms(?: of (?:service|use))?$/i.exec(s)
      if (m) return byaText(m[1].includes(' ') ? 'plainPauseOrEnd' : /^suspend$/i.test(m[1]) ? 'plainPause' : 'plainEnd')
      if (/^you may terminate (?:these terms|this agreement) at any time and for any reason by deleting your account and discontinuing use of all (?:the )?services$/i.test(s))
        return byaText('plainCloseTerms')
      m = /^if you disagree with a fee change,? you may terminate this agreement at any time pursuant to section (\d{1,4}(?:\.\d{1,4}){0,3})$/i.exec(s)
      if (m) return byaText('plainFeeChange',m[1])
      if (/^if you (?:don['’]t|do not) pay for your paid account on time, we reserve the right to suspend it or remove paid account features$/i.test(s))
        return byaText('plainLatePayment')
      if (/^we may terminate or restrict your use of our service if you violate these terms(?: of use)? or are engaged in illegal or fraudulent use of the service$/i.test(s))
        return byaText('plainAccessLimits')
    }
    if (id==='ai' && /^(?:we will not (?:utilize|use) your content (?:for the purpose of training|to train) our (?:artificial intelligence|AI) models without your explicit consent|vi vil ikke bruke innholdet ditt til å trene våre KI-modeller uten ditt uttrykkelige samtykke)$/iu.test(s))
      return byaText('plainTrainingLimit')
    if (id==='rights' && /^you retain ownership of your content (?:and|but) grant us a non-exclusive, royalty-free licen[cs]e to (?:publicly display|display publicly) your content$/i.test(s))
      return byaText('plainPublicLicense')
    if (id==='disputes' && /^under certain conditions specified by the data privacy framework principles, you may (?:also )?be able to invoke binding arbitration to resolve your complaint$/i.test(s))
      return byaText('plainFramework')
    if (id==='choices' && /^(?:when we process your information based on your consent, you have the right to withdraw your consent at any time without affecting the lawfulness of processing based on such consent before it is withdrawn|når vi behandler personopplysningene dine på grunnlag av samtykke, kan du når som helst trekke tilbake samtykket uten at det påvirker lovligheten av behandlingen før samtykket ble trukket tilbake)$/iu.test(s))
      return byaText('plainWithdraw')
    if (id==='ads' && /^for users identified as minors, we do not conduct behavioral profiling or serve targeted advertising$/i.test(s))
      return byaText('plainMinorsAds')
    if (id==='contract' && /^the data processing addendum(?: available at [a-z0-9./:_-]+)? is incorporated into these terms$/i.test(s))
      return byaText('plainAddendum')
    if (id==='sharing' && /^(?:we may disclose your personal (?:data|information) to third[- ]party service providers solely for the purpose of processing (?:your )?payments|vi kan dele personopplysningene dine med eksterne tjenesteleverandører utelukkende for å behandle betalinger)$/iu.test(s))
      return byaText('plainPaymentProviders')
  }

  // Keep longer, conditional and linked passages in full. Explain a term
  // alongside them without assigning a legal outcome or resolving exceptions.
  const terms = [
    [/(?<!non[- ])(?<!ikke[- ])\b(?:binding(?:,? individual)? arbitration|bindende voldgift)\b/i,'plainArbitration'],
    [/\b(?:class[- ]action|gruppesøksmål)\b/i,'plainClassAction'],
    [/\b(?:royalty[- ]free|royaltyfri)\b/i,'plainRoyaltyFree'],
    [/\b(?:non[- ]exclusive|ikke-eksklusiv)\b/i,'plainNonexclusive'],
    [/\b(?:automatically renews?|renews? automatically|automatic renewal|fornyes automatisk)\b/i,'plainAutoRenew'],
    [/\b(?:data processing (?:agreement|addendum)|databehandleravtale)\b/i,'plainProcessingAgreement'],
    [/\b(?:profiling|profilering)\b/i,'plainProfiling'],
    [/\b(?:targeted advertising|personalized ads|målrettet reklame)\b/i,'plainTargetedAds'],
    [/\b(?:withdraw (?:your )?consent|trekke tilbake samtykket)\b/i,'plainConsent'],
    [/\b(?:de-?identif(?:y|ied|ication)|avidentifisering)\b/i,'plainDeidentify'],
    [/\b(?:third[- ]party (?:service )?providers?|eksterne tjenesteleverandører)\b/i,'plainThirdParty'],
    [/\b(?:opt[- ]out|reservere deg)\b/i,'plainOptOut'],
    [/\b(?:suspend (?:your|the) (?:account|access)|sperre kontoen)\b/i,'plainSuspend']
  ]

  function present(item) {
    const summary = !item.parts && rewrite(item.id,item.quote)
    if (summary) {
      const userEnds = item.id==='access' && /\byou may terminate\b/i.test(item.quote)
      return {...item, name:userEnds ? byaText('plainCloseTitle') : item.name, summary,plain:true}
    }
    if (item.parts?.some(p=>p.label==='linkedDeadline') && item.id==='billing') return item
    const term = terms.find(([pattern])=>pattern.test(item.quote))
    if (term) return {...item,explanation:byaText(term[1])}
    return item
  }

  function cookie(choice, button, text) {
    if (!text || !/^(?:accept all|godta alle|reject all|avvis alle)$/i.test(button) || !text.toLowerCase().includes(button.toLowerCase())) return
    if (choice==='Accept' && /^(?:by (?:clicking|selecting) ["“]?accept all["”]?, you consent to the use of cookies for analytics and personalized advertising|ved å velge «godta alle» samtykker du til bruk av informasjonskapsler for analyse og personlig tilpasset reklame)\.?$/iu.test(text))
      return byaText('plainAcceptAnalytics')
    if (choice==='Decline' && /^(?:if you (?:click|select) ["“]?reject all["”]?, only strictly necessary cookies will (?:be used|remain active)|hvis du velger «avvis alle», brukes bare strengt nødvendige informasjonskapsler)\.?$/iu.test(text))
      return byaText('plainRejectOptional')
  }

  // Only rewrite a whole consent statement. Other purposes, qualifications
  // and negations stay in the source wording.
  const referral = /^(?:ved å (?:klikke|velge) «godta alle» godtar du at (?:nettsiden|nettstedet) bruker informasjonskapsler slik det er beskrevet i vår personvernerklæring|by (?:clicking|selecting) [“"]?accept all[”"]?,? you agree to (?:use cookies|the use of cookies) as described in our privacy policy)\.?$/iu
  function optionalCookies(lines, evidence) {
    if (evidence.length && (evidence.length!==1 || lines.at(-1)!==evidence[0] || !referral.test(evidence[0]))) return
    const index = lines.length - 1 - evidence.length
    const source = lines[index]
    const intro = /^(?:vi bruker nødvendige informasjonskapsler for at (?:nettsiden|nettstedet) skal fungere|we use (?:necessary|essential) cookies (?:to make (?:the |this |our )?(?:site|website) work|for (?:the |this |our )?(?:site|website) to function)|cookies?|informasjonskapsler|cookie settings)\.?$/i
    if (!source || !lines.slice(0,index).every(s=>intro.test(s))) return
    const nb = /^med ditt samtykke kan vi (?:også )?bruke (?:andre|valgfrie) informasjonskapsler for å (?:forbedre brukeropplevelsen og )?analysere trafikken(?: på (?:nettsiden|nettstedet))?\.?$/iu
    const en = /^with your consent,? we (?:may|can) (?:also )?use (?:other|optional|additional) cookies to (?:improve (?:the |your )?user experience and )?analy[sz]e (?:website |site )?traffic(?: on (?:our|this|the) (?:website|site))?\.?$/iu
    if (nb.test(source) || en.test(source)) {
      return {source,summary:byaText(/forbedre|improve/i.test(source) ? 'cookieExperienceTraffic' : 'cookieTraffic')}
    }
  }

  return {present,cookie,optionalCookies,referral}
})()
