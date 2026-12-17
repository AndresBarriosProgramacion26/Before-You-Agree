# Testing and verification

From a checkout with Python 3.10+ and Node.js 24, run:

```sh
python scripts/build.py
node --test tests/*.test.js
node tests/accuracy/run.js --check
python scripts/locales.py
python -m unittest discover -s tests -p "test_*.py"
```

On systems where Python is called python3, substitute that command. The build uses only the standard library. The tests cover install-event filtering, topic coverage, simulated permission grant, denial and cleanup, clause differences, duplicate counts, source negation, missing button evidence, topic priority, simple Norwegian phrases, duration summaries and package permissions. GitHub Actions runs syntax, unit and manifest checks and builds twice to compare archive digests.

## Summary acceptance criterion

For every new or changed summary, review the first view with source panels closed. With on-page summaries enabled, the person deciding must get the answer without opening the extension or following a policy link. Test the toolbar separately for people using On demand.

| Question | What counts as a pass |
| --- | --- |
| What am I agreeing to, or what changed? | State a concrete effect, who it affects and any condition or deadline that changes the answer. For a comparison, identify the affected subject and the old and new terms. |
| What can I do instead? | Identify a visible alternative by its real label, a supported action or a specific next check. If no alternative is visible, say so. Never promise a setting works without evidence. |
| What remains unknown? | Identify the relevant gap, such as an unread agreement, an unverified tracking practice or an uncertain source match. Keep the original wording accessible. |

**Fail** a summary that only echoes the source, names a topic, repeats a button label, hides the answer in expandable evidence or invents an effect. A quotation can support an explanation. When the evidence is insufficient, explain the gap and what to check. Record the missing answer as a coverage gap even if the fallback is safe.

For example, “Accept all means you accept our cookie policy” fails. “Accept all allows optional traffic measurement. Check Settings for necessary-only controls. The banner does not verify actual tracking” passes when the banner supports it.

Add a fictional example and a counterexample. In [the browser checks](../tests/browser-check.js), assert the visible effect, alternative and limitation before expanding the evidence. Then check that the evidence supports the answer and that no choice or linked request occurred automatically. Test both browsers. Record a failure if a person still cannot use the result, even when automated assertions pass.

## Try the demo without a private account

Serve only the fictional fixtures on loopback.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory tests/fixtures
```

1. Install a development build using the [README](../README.md). Confirm that welcome opens once and the priority list starts empty. Select **Skip setup** and check that summaries remain off. Open http://127.0.0.1:8000/signup.html and click the extension. Check the cookie choices, marketing warning and single valid policy link. No button should have been clicked for you.
2. Open the privacy link and invoke the toolbar again. Choose **Review & compare** and inspect **Source text**. It should contain 30 days and exclude the sentinel string from hidden and editable fields. Choose **Save copy**.
3. Open **Review text**, enter **127.0.0.1:8000**, choose **Privacy** and paste [the update](../tests/fixtures/update.txt). Choose **Review locally**, then **Changes** and pick your earlier copy manually. Expect two additions, one removal, a change from 30 to 365 days and a new AI clause.
4. In **Check an update email**, paste “We updated our AI training policy.” Look for related AI keywords and no matching retention keywords. Save the update and compare the copies again. The email should be gone.
5. Star a topic, refresh and check priority. Test disabling summaries and revoking permissions. Export, inspect and delete the fictional copies. Remove the export separately.

6. In **Privacy → Selected websites**, enter `http://127.0.0.1:8000`. Check that the scope is HTTP on this host, including other ports. Request access. Visit http://127.0.0.1:8000/inline.html and wait for the registration dialog. Check the age and marketing statements. Select **Review 2 linked agreements**, inspect both sources, then try **Save reviewed copies**. Use **Show cookie banner** to test the same card with different controls. Confirm no signup or cookie selection occurs automatically.

7. Open http://127.0.0.1:8000/consent.html with the same grant. Before clicking anything, check that **Godta alle** explains optional traffic measurement and site improvements. **Innstillinger** should suggest checking for necessary-only controls. Open **Personvernerklæring**. The dialog should lead the card, then update as visitor examples load. Check the original wording and the toolbar popup. Close the dialog and confirm the cookie explanation returns.
8. Revoke the grant and reload. Automatic cards should stop. Open the toolbar to review the current page. Preview Everywhere without approving it. Check that the current access badge still says On demand.
9. Paste fictional licence text with separate headings such as “Cloud app · Billing” and “Free scanner · Liability”. Check the section filter and source jumps. Third-party component headings alone should never yield data sharing.

## Optional browser integration tests

These developer tests require desktop Firefox and the Python Playwright package with its Chromium browser. Install test tooling in a virtual environment. On systems without Firefox on PATH, set FIREFOX_BIN to its executable.

```sh
python -m pip install playwright
python -m playwright install chromium --no-shell
python tests/welcome.py
python tests/browser.py chrome
python tests/browser.py firefox
```

[The offline Chrome test](../tests/welcome.py) loads the unmodified unpacked build in a disposable profile, checks that a single welcome tab appears, selects suggested stars, finishes without optional site access and verifies the saved selection and absence of a second welcome tab after restarting Chrome. It checks the local font and horizontal fit, and captures screenshots of the guide and Settings.

The [integration harness](../tests/browser.py) copies a build into a temporary directory, adds loopback permission, a test-only script to the welcome page and an isolated handle to the closed shadow root, and relies on the production install listener to open that page and start [checks](../tests/browser-check.js) in a disposable profile. It uses Playwright for Chrome for Testing and local Marionette for Firefox. It exercises popup and reader pages inside a test frame against invented content served on localhost. Both targets use the dashboard to register scripts for the pre-authorized loopback host, load a delayed dialog and switch to a cookie banner. Firefox invokes the on-demand entry point in the isolated world. Chrome clicks the actual card, checks the form at 375px, opens the reader, saves the bundle and captures screenshots. The server rejects unexpected subresource requests and credentials on linked reviews. No test host access or startup code is included in the distributed ZIPs.

## Contribution checks

The Checks workflow validates message catalogs, syntax, unit tests, packaged permissions and repeatable builds. Pull requests also get a file and permission summary plus separate Chrome screenshots for base and proposed code. These are prompts for human review. Treat artifacts from a fork as untrusted. Do not install fork builds in a real profile. Workflows run with read-only repository permissions and no deployment secrets.

## Verification scope

The [synthetic report](ACCURACY.md) checks what appears in the first highlights, exact quotation, topic detection, numerical comparisons, announcement caveats and cookie labels. Add a case with its expected result in [cases.js](../tests/accuracy/cases.js). Run `node tests/accuracy/run.js --write` to refresh the table. A change to the known failures needs an explanation even if the total is unchanged. The Firefox job uses a disposable Windows profile with the same isolated loopback harness as the local test. Chrome PR jobs also exercise setup using the unpacked build.

The 0.5.0 preview was exercised on Windows using Firefox 162 and Chrome for Testing 151. The checks cover skipping and completing setup, preserving saved priorities and copies, signup links, banner evidence, excluded inputs, local saving, version comparison, announcement matching and starred preferences. The test-specific permissions bypass normal toolbar activation.

The separate manual review smoke check used the public [Eriksen Labs terms](https://eriksenlabs.com/eula) in a temporary Chrome profile. Pasting the main text produced separate Marketplace and scanner sections. The check exercised filtering, a source jump and the absence of a data-sharing match for component licences. This single example helped develop the rules and cannot measure general accuracy.

Still unverified in this harness are native site-access permission dialogs and the live optional permission grant flow, live-site coverage, Firefox restart persistence, download behavior, store installation, mobile use and accessibility with assistive technology. No privacy or accuracy certification is implied.

## Public policy pages

The [first study](PUBLIC-POLICIES.md) tested the Chromium scanner on public pages. Live visits are optional and excluded from CI. Read [the URL list](../tests/public/pages.tsv) first. Each website and its embedded services can see ordinary browser requests, including your IP address. Use only public documents you are allowed to test.

Install Playwright and Chromium as above. For a small run, append service names from the list to the live commands, for example `--live FINN Mozilla`. Without names the runner visits every listed page. The retry command uses the first run’s files and visits only timeouts.

```sh
python scripts/build.py
python -X utf8 tests/public/run.py --live
python -X utf8 tests/public/run.py --live --retry
python -X utf8 tests/public/score.py
```

The runner grants the selected hosts to a temporary extension copy in a disposable profile. The packaged manifests stay unchanged. It keeps rendered text, scanner output and highlights in the ignored `build/public-policy/` directory. The scorer reads local files without making requests. A partial run replaces only the selected services, so start with a clean capture directory for a new study. Keep the captures private and remove them when finished.

After editing the engine, run `python -X utf8 tests/public/score.py --replay` to rescore the same extracted documents using Node. This leaves the original files untouched and checks that the three short highlights agree with the reader. Scanner changes require a fresh browser run.

Review the page and [target phrase](../tests/public/targets.tsv) before interpreting a change. Confirm that the intended document actually loaded, especially after a redirect or challenge. Check the speaker, conditions and exceptions against the source. A match alone cannot verify a paraphrase. Do not treat a new target or a changed page as an engine regression without checking the original text.

### Comparing two versions

The [follow-up study](POLICY-COMPARISON.md) uses Git to read the original scanner and engine at `b663093`. Use a checkout containing that commit. Build first, then choose `pages` (46 original URLs), `fresh` (18 first follow-ups) or `validation` (12 final follow-ups). Each live command below uses only the selected sample.

```sh
python -X utf8 tests/public/run.py --live --paired --sample validation
python -X utf8 tests/public/run.py --live --paired --sample validation --retry
python -X utf8 tests/public/score.py --paired --sample validation --before
python -X utf8 tests/public/score.py --paired --sample validation
python -X utf8 tests/public/score.py --paired --sample validation --replay
```

Each version scans the same tab in sequence. The test rejects a pair if its URL or rendered body text differs at the end. Paired retries include empty and changing pages. The original run stays in place. Paired captures live under `build/public-policy/paired/`. The scorer uses the most recent applicable retry. Replaying recomputes only the updated side from captured scanner text. Historical pages can change, so compare both sides from a single visit.

### Context and source checks

Run `node --test tests/linked-context.test.js` with fictional examples. With local paired captures from the three samples, run `node tests/public/context.js` to check selected [context links](POLICY-COMPARISON.md#keeping-related-statements-together) offline. It reports a missing source or changed phrase as skipped. Review the skip count as well as failures. Use the replay commands above to check source offsets and that labels stay out of quotations.
