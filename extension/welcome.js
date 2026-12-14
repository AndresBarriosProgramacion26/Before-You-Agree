const steps = ['intro','priorities','access']
let draft = null
let hints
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
  hints = await hintState().catch(() => null)
  const enabled = hints?.access && hints.registered
  $('enable').hidden = enabled || !hints
  $('finish').textContent = enabled ? 'Finish with current hints' : hints ? 'Finish without hints' : 'Finish setup'
  showStep(2)
  if (!hints) message('Could not check website access. Finish now and manage hints in Settings.',true)
}

async function finish(requestAccess) {
  // Leave the user's saved choices alone when they skip or make no changes.
  const buttons = $('access').querySelectorAll('button')
  buttons.forEach(btn => {btn.disabled = true})
  $('skip').hidden = true
  try {
    if (requestAccess) {
      try {
        if (!await enableHints(hints)) {
          message('Access was declined. Finish without hints to keep using the toolbar.')
          return
        }
        $('enable').hidden = true
        $('finish').textContent = 'Finish with current hints'
      } catch {
        message('Could not enable hints. You can finish now and try again in Settings.',true)
        return
      }
    }
    if (draft !== null) await api.storage.local.set({priorities: draft})
    location.replace('reader.html#memory')
  } catch {
    message('Could not save stars. Try again or skip setup. Website permissions are managed separately.',true)
  } finally {
    buttons.forEach(btn => {btn.disabled = false})
    $('skip').hidden = false
  }
}

$('start').onclick = personalize
$('back').onclick = () => {showStep(0); $('start').focus()}
$('next').onclick = access
$('previous').onclick = () => showStep(1)
$('finish').onclick = () => finish(false)
$('enable').onclick = () => finish(true)
showStep(0)
