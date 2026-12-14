const steps = ['intro','priorities','access']
let draft = null
function showStep(index) {
  message('')
  steps.forEach((id,i) => { $(id).hidden = i !== index })
  document.querySelectorAll('.progress span').forEach((bar,i) => bar.classList.toggle('done',i <= index))
  $('step').textContent = byaText('setupStep',index+1)
  if (index) $(steps[index]).querySelector('h1').focus({preventScroll:true})
  window.scrollTo(0,0)
}

async function personalize() {
  try {
    const {priorities = []} = await api.storage.local.get('priorities')
    priorityPicker($('watch'),draft ?? priorities, selection => {draft = selection})
    showStep(1)
  } catch {
    message(byaText('couldNotLoadYourPrioritiesYou'),true)
  }
}
async function access() {
  showStep(2)
  try { await accessPicker($('permissions')) }
  catch { message(byaText('couldNotCheckPermissionsYouCan'),true) }
}

async function finish() {
  if ($('permissions').dataset.busy) return
  $('finish').disabled = true
  try {
    if (draft !== null) await api.storage.local.set({priorities: draft})
    location.replace('reader.html#memory')
  } catch {
    message(byaText('couldNotSaveStarsTryAgain'),true)
  } finally {
    $('finish').disabled = false
  }
}

$('start').onclick = personalize
$('back').onclick = () => {showStep(0); $('start').focus()}
$('next').onclick = access
$('previous').onclick = () => showStep(1)
$('finish').onclick = finish
showStep(0)
