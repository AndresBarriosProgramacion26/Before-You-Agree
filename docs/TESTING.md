# Testing and verification

From a checkout with Python 3.10+ and Node.js 24, run:

```sh
python scripts/build.py
node --test tests/*.test.js
```

On systems where Python is called python3, substitute that command. The build uses only the standard library. The tests cover clause differences, duplicate counts, source negation, missing button evidence, topic priority, simple Norwegian phrases, duration summaries and package permissions. GitHub Actions runs syntax, unit and manifest checks and builds twice to compare archive digests.

## Try the demo without a private account

Serve only the fictional fixtures on loopback.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory tests/fixtures
```

1. Install a development build using the [README](../README.md). Open http://127.0.0.1:8000/signup.html and click the extension. Check the cookie choices, marketing warning and single valid policy link. No button should have been clicked for you.
2. Open the privacy link and invoke the toolbar again. Choose **Review & compare** and inspect **Source text**. It should contain 30 days and exclude the sentinel string from hidden and editable fields. Choose **Save copy**.
3. Open **Review text**, enter **127.0.0.1:8000**, choose **Privacy** and paste [the update](../tests/fixtures/update.txt). Choose **Review locally**. Expect two additions, one removal, a change from 30 to 365 days and a new AI clause.
4. In **Check an update email**, paste “We updated our AI training policy.” Look for related AI keywords and no matching retention keywords. Save the update and compare the copies again. The email should be gone.
5. Watch a topic, refresh and check priority. Test disabling hints and revoking permissions. Export, inspect and delete the fictional copies. Remove the export separately.

## Optional browser integration tests

These developer tests require desktop Firefox and the Python Playwright package with its Chromium browser. Install test tooling in a virtual environment. On systems without Firefox on PATH, set FIREFOX_BIN to its executable.

```sh
python -m pip install playwright
python -m playwright install chromium --no-shell
python tests/browser.py chrome
python tests/browser.py firefox
```

The [harness](../tests/browser.py) copies a build into a temporary directory, adds a test startup script and loopback permission, and loads [checks](../tests/browser-check.js) in a disposable profile. It uses Playwright for Chrome for Testing and local Marionette for Firefox. It exercises popup and reader pages inside a test frame against invented content served on localhost. The Chrome run writes a comparison screenshot to build/compare.png. No test host access or startup code is included in the distributed ZIPs.

## Verification scope

The 0.1.0 preview was exercised on Windows using Firefox 162 and Chrome for Testing 151. The checks cover signup links, banner evidence, excluded inputs, local saving, version comparison, announcement matching and watched preferences. The test-specific permissions bypass normal toolbar activation.

Still unverified in this harness are actual user permission prompts, live-site coverage, browser restart persistence, download behavior, store installation, mobile use and accessibility with assistive technology. No privacy or accuracy certification is implied.
