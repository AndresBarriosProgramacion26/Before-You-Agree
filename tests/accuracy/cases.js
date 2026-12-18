// Fictional examples. Define expected outcomes here, independently of matching rules.
// Each family deliberately varies one or two properties. These cases are correlated.
const cases = []
function add(family, id, input, expect, language='en') {
  cases.push({family, id:family+'/'+id, input, expect, language})
}

const nouns = ['data','content','private uploads','public posts','posts','uploads']
const verbs = [['may','may use'],['do not','rules out'],['never','rules out'],['will','will use']]
for (const noun of nouns) {
  for (const [verb, meaning] of verbs) {
    const text = 'We '+verb+' use your '+noun+' to train AI models.'
    add('meaning',noun+'/'+verb,text,{topic:'ai',contains:[meaning,noun]})
  }
  for (const condition of ['unless you opt in','except where you consent','only if you agree','if you choose to participate']) {
    const text = 'We may use your '+noun+' to train AI models '+condition+'.'
    add('qualification',noun+'/'+condition,text,{topic:'ai',contains:[text]})
  }
  for (const actor of ['our partners','advertisers','our affiliates']) {
    const first = 'We do not use your '+noun+' to train AI models.'
    const next = 'However, '+actor+' may use your '+noun+' for AI training.'
    add('context',noun+'/'+actor,first+' '+next,{topic:'ai',contains:[first,next]})
  }
}

for (const unit of ['hours','days','weeks']) {
  for (const number of [2,7,14,30,48]) {
    for (const verb of ['You must cancel at least','Cancel at least']) {
      const first='Your subscription renews automatically.'
      const next=verb+' '+number+' '+unit+' before renewal.'
      add('deadline',verb+'/'+number+unit,first+' '+next,{topic:'billing',contains:[first,next]})
    }
  }
}

const records=['account data','backups','billing records','logs','messages','profile data']
const hold=(subject,n)=>'We retain '+subject+' for '+n+' days after deletion.'
for (const [i,subject] of records.entries()) {
  const other = records[(i+1)%records.length]
  for (const [a,b] of [[30,365],[90,180],[14,7]]) {
    const old=hold(subject,a), current=hold(subject,b)
    const key=subject+'/'+a
    add('duration',key,[old,current],['Time period changed from '+a+' days to '+b+' days'])
    add('different subject',key,[old,hold(other,b)],['Wording changed'])
    add('notice',key,[old,current,hold(other,b)],{missing:true})
    add('notice exact',key,[old,current,current],{exact:true})
    add('two changes',key,[old+' '+hold(other,2),hold(other,9)+' '+current],
      ['Time period changed from '+a+' days to '+b+' days','Time period changed from 2 days to 9 days'])
  }
}

for (const [currency,format] of [['USD',n=>'$'+n],['EUR',n=>n+' EUR'],['NOK',n=>n+' NOK']]) {
  for (const [a,b] of [[10,20],[29,19],[12,15],[100,120]]) {
    add('price',currency+a,['We charge '+format(a)+'.','We charge '+format(b)+'.'],
      ['Amount changed from '+format(a)+' to '+format(b)])
  }
}

for (const [topic,examples] of Object.entries({
  sharing:['Our partners may use your data for their own purposes.','Advertising partners may use your information for analytics.','We never sell your data, but may share it with partners.'],
  retention:['We may keep backups for 2 years.','We store activity logs for six months.','Backups are kept for 90 days.'],
  ai:['Our partners may independently use your data for AI training.','Your photos help improve our language models.'],
  billing:['Your plan rolls over every month.','Payments recur every four weeks.']
})) for (const text of examples) add('plain wording',text,text,{topic,contains:[text]})

for (const text of [
  'We charge $10 per month.', 'You will be charged 15 EUR.',
  'We may charge your credit card.', 'An additional charge applies.',
  'The replacement is available at no extra charge.', 'A late charge of $5 applies.',
  'We will charge you $9.99 per month.', 'Your card will be charged automatically every month.',
  'We charge a 3% processing fee.', 'Additional charges may apply for international calls.',
  'You will not be charged unless you upgrade.',
  'We charge a processing fee of $10.',
  'You will be charged a monthly fee of $15.',
  'We charge you an annual service fee of USD 25.',
  'We charge a fee of 15 euros.',
  'Users are charged a one-time setup fee of €8.',
  'We charge a monthly fee.',
  'We may charge you for additional storage.',
  'We charge 49 kr per month.',
  'We charge $20 per replacement battery.'
]) add('billing wording',text,text,{topic:'billing',contains:[text]})

for (const [topic,examples] of Object.entries({
  ai:['Vi bruker ikke innholdet ditt til å trene KI-modeller.','Vi bruker innholdet ditt til modelltrening.','Vi bruker kunstig intelligens til å behandle tekst.'],
  retention:['Vi oppbevarer data i 30 dager.','Sikkerhetskopier lagres i ett år.','Vi sletter alle opplysninger etter tre måneder.'],
  billing:['Abonnementet fornyes automatisk.','Du må si opp minst 48 timer før fornyelse.','Du må si opp senest to dager før neste betaling.'],
  sharing:['Vi deler dine opplysninger med andre.','Våre partnere kan bruke opplysningene dine til egne formål.','Vi selger aldri data til tredjeparter.'],
  choices:['Du kan trekke tilbake samtykket.','Du kan be om innsyn i opplysningene.','Du kan reservere deg når som helst.']
})) for (const text of examples) add('Bokmål',text,text,{topic,contains:[text]},'nb')

for (const text of [
  'Our partners build furniture.','Third-party components.','We are an independent Marketplace Partner.',
  'Our partners may use our kitchen.','The train arrives at noon.','The company sells office equipment.',
  'You may keep the printed manual.','Our office is open on Sundays.','The tool uses the MIT licence.',
  'The battery needs a charge.','The device charges overnight.','The cells hold an electric charge.','Our shop has a new location.','Delete the empty rows in the table.',
  'Your device will be charged automatically every night.',
  'You will not be charged unless prosecutors file a complaint.',
  'Our new font supports Nordic characters.','We model the price of wheat.','You may use the word partner.',
  'Terms and conditions.','This plan includes a desk.','We thank all participants.',
  'Backup singers take the stage.','Our team will meet for lunch.'
]) add('unrelated',text,text,{none:true})

for (const [label,expected] of [
  ['Accept necessary cookies only','Decline'],['Only essential','Decline'],['Accept all','Accept'],
  ['Reject all','Decline'],['Do not accept','Decline'],['Manage preferences','Settings'],
  ['Avvis alle','Decline'],['Kun nødvendige','Decline'],['Godta alle','Accept'],['Innstillinger','Settings']
]) add('cookies',label,label,expected,/Avvis|Kun|Godta|Innstillinger/.test(label)?'nb':'en')

module.exports=cases
