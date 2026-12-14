# How the extension works

The two desktop targets use the same HTML, CSS and JavaScript. Python supplies the browser-specific metadata and writes unsigned archives. There are no runtime package dependencies or remote services. [install.js](../extension/install.js) runs as a Chrome service worker or Firefox background script. Its only listener opens the local welcome page on a fresh installation. It records a local flag to suppress repeat welcomes and stays silent during updates. It never inspects a site.

## First-run choices

The [welcome guide](../extension/welcome.js) and [Settings](../extension/reader.js) share [priority and permission controls](../extension/preferences.js). The guide keeps choices in memory until finish. Skip and close discard draft stars. Reopening setup reads stored priorities and leaves existing permissions alone unless the user explicitly requests access. Settings writes changes as they are made. Stars only affect presentation and topic grouping. Clearing all stars leaves all 15 rules active.

The UI uses an unmodified [Latin variable IBM Plex Sans file](https://fonts.gstatic.com/s/ibmplexsans/v23/zYXzKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1syxeKYY.woff2) with [license](../extension/fonts/OFL.txt) bundled in both packages. No page requests a remote font. The optional injected hint inherits the platform font to avoid exposing extension assets in host pages.

## From toolbar to saved copy

1. [popup.js](../extension/popup.js) gets the active tab. [shared.js](../extension/shared.js) runs the self-contained [scanPage](../extension/scan.js) in the main frame through the browser scripting API.
2. The scanner checks headings, registration cues and likely banner containers. In a policy it walks rendered text nodes, skipping form and editing regions, hidden nodes, common navigation and the detected banner. It stops at 30,000 text nodes or about 300,000 characters. A partial DOM, collapsed text or a mislabeled page can still produce an incomplete result.
3. [engine.js](../extension/engine.js) normalizes Unicode and whitespace, separates likely clauses and tags them using topic patterns. It keeps the words on either side of negative phrases. It cannot reliably determine what a policy permits. A short extract and reading prompts help you find the evidence.
4. **Review & compare** opens [reader.html](../extension/reader.html). A tab ID lets the reader rescan the source. No policy content goes in the URL. The source page may change between scans. The reader replaces the scan fragment after loading. Refreshing an unsaved draft can lose it.
5. [reader.js](../extension/reader.js) writes a new record only on **Save copy**. Each record uses its own random key. There is no site-accessible bridge to the library. The UI renders document strings as text and never evaluates them.

## Permissions

| Permission | Reason |
| --- | --- |
| activeTab | Request temporary access after a toolbar action. |
| scripting | Run the scanner and register optional reminders. |
| storage | Save user-selected copies and starred topic IDs in the browser profile. |
| HTTP and HTTPS host access, optional | Run [hints.js](../extension/hints.js) on future page loads. The script checks a few times, shows a dismissible reminder and stops. |

The toolbar route does not require persistent all-site access. Browser-internal pages, store pages and other restricted contexts can deny access. Cross-origin frames and shadow DOM are outside the current scanner. Read the browser references for [Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/activeTab_permission) and [Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab).

## Data model

| Storage key | Value |
| --- | --- |
| priorities | Array of starred topic IDs |
| welcomeShown | Local boolean suppressing automatic setup after the first install or an upgrade |
| snapshot:&lt;UUID&gt; | id, site, kind, title, origin, time, text and hash |

The site is a hostname with optional port or a user-supplied label. The origin field describes manual paste or page scan. Time is the local save time in milliseconds since the Unix epoch. SHA-256 covers UTF-8 extracted text. Identical text from the same capture method as the latest matching copy is skipped. Saved sources are reanalyzed by the installed rules when reopened. A future rule change can change the displayed highlights.

## Comparing versions

Automatic selection looks for the most recent earlier save with the same site and document type. Two independent agreements on one domain can share a type. Check the comparison selector and source texts. The selector supports different origins, later captures and changed service names.

A multiset difference counts each normalized clause. Moving a clause usually does not change the counts. New punctuation and paragraph boundaries may look like edits. Edited clauses can appear as both removed and added. Each changed clause goes under its first starred topic or first matching rule, with an other-wording fallback. Adjacent columns do not imply one-to-one semantic pairing. A numeric period summary requires just one period per side and otherwise identical wording.

The optional announcement check compares matching topic identifiers with those in pasted email text. Overlap could reflect an unrelated sentence, and synonyms can go undetected. It cannot establish whether a company properly disclosed a change.

## Changing the rules

Add a topic with a stable ID, human label, reading prompt and regex. Avoid global or sticky match state. Cover negation, unrelated text, mixed topics and language variations. Keep existing IDs stable for stored priorities. No match means unknown.
