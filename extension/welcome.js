const steps = ['intro','priorities','access']
let draft = null
function showStep(index) {
  message('')
  steps.forEach((id,i) => { $(id).hidden = i !== index })
  document.querySelectorAll('.progress span').forEach((bar,i) => bar.classList.toggle('done',i <= index))
  $('step').textContent = 'Step ' + (index + 1) + ' of 3'
  if (index) $(steps[index]).querySelector('h1').focus({preventScroll:true})
  window.scrollTo(0,0)
}

async function personalize() {
  try {
    const {priorities = []} = await api.storage.local.get('priorities')
    priorityPicker($('watch'),draft ?? priorities, selection => {draft = selection})
    showStep(1)
  } catch {
    message('Could not load your priorities. You can skip setup and try Settings later.',true)
  }
}
async function access() {
  showStep(2)
  try { await accessPicker($('permissions')) }
  catch { message('Could not check permissions. You can finish and check Privacy later.',true) }
}

async function finish() {
  if ($('permissions').dataset.busy) return
  $('finish').disabled = true
  try {
    if (draft !== null) await api.storage.local.set({priorities: draft})
    location.replace('reader.html#memory')
  } catch {
    message('Could not save stars. Try again or skip setup. Website permissions are managed separately.',true)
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
