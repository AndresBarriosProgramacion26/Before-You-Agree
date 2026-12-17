# How the extension works

The two desktop targets use the same HTML, CSS and JavaScript. Python supplies the browser-specific metadata and writes unsigned archives. There are no runtime package dependencies or remote services. [install.js](../extension/install.js) runs as a Chrome service worker or Firefox background script. It opens the local welcome page once, updates existing optional registrations and opens the bundle reader for a requesting frame. It never fetches a URL.

## First-run choices

The [welcome guide](../extension/welcome.js) and [Privacy dashboard](../extension/reader.js) share [priority and permission controls](../extension/preferences.js). The guide holds priority changes until finish. Permission changes apply separately and immediately. Skip and close discard draft stars. Reopening setup reads stored priorities and leaves existing permissions alone unless the user explicitly requests access. Settings writes changes as they are made. Stars only affect presentation and topic grouping. Clearing all stars leaves all 15 rules active.

The UI uses an unmodified [Latin variable IBM Plex Sans file](https://fonts.gstatic.com/s/ibmplexsans/v23/zYXzKVElMYYaJe8bpLHnCwDKr932-G7dytD-Dmu1syxeKYY.woff2) with [license](../extension/fonts/OFL.txt) bundled in both packages. No page requests a remote font. The optional injected card falls back to the platform font to avoid exposing extension assets in host pages.

## From toolbar to saved copy

1. [popup.js](../extension/popup.js) gets the active tab. [shared.js](../extension/shared.js) runs the self-contained [scanPage](../extension/scan.js) in the main frame through the browser scripting API.
2. The scanner checks headings, registration cues and likely banner containers. In a policy it walks rendered text nodes, skipping form and editing regions, hidden nodes, common navigation and the detected banner. It stops at 30,000 text nodes or about 300,000 characters. A partial DOM, collapsed text or a mislabeled page can still produce an incomplete result.
3. [engine.js](../extension/engine.js) normalizes Unicode and whitespace, separates likely clauses and tags them using topic patterns. It keeps the words on either side of negative phrases. It cannot reliably determine what a policy permits. A short extract and reading prompts help you find the evidence.
4. **Review & compare** opens [reader.html](../extension/reader.html). A tab ID lets the reader rescan the source. No policy content goes in the URL. The source page may change between scans. The reader replaces the scan fragment after loading. Refreshing an unsaved draft can lose it.
5. [reader.js](../extension/reader.js) writes a new record only on **Save copy** or **Save reviewed copies**. Each record uses its own random key. There is no site-accessible bridge to the library. The UI renders document strings as text and never evaluates them.

## On-page summaries and linked documents

The isolated [card](../extension/hints.js) runs only on permitted top-level pages, batches DOM mutations, and uses a closed shadow root to separate styles. Dismissal applies to the current notice. The toolbar can invoke an on-demand review without registering a persistent scanner. History and priorities never enter the card.

[Agreement review](../extension/agreements.js) accepts up to six same-origin HTTP(S) links with recognizable legal paths. It skips query strings, fragments, credentials, suspicious paths and redirects. Fetches omit credentials and referrers and time out after eight seconds. Each response must be UTF-8 HTML or plain text, at most 1.5 MB, yielding 80–300,000 characters. HTML is parsed inside an inert template in a separate document. Only extracted text is rendered. Dynamic and CSS-hidden content may differ from the web page. Unread links need individual review.

Choosing the source review opens an extension page with a tab ID, frame ID and random reference. The reader requests the matching in-memory documents directly from the originating script and clears the fragment. Changing or closing the source page can invalidate a pending handoff. The browser stores no snapshots until a save action.

## Permissions

| Permission | Reason |
| --- | --- |
| activeTab | Request temporary access after a toolbar action. |
| scripting | Run the scanner and register optional summaries. |
| storage | Save user-selected copies and starred topic IDs in the browser profile. |
| HTTP and HTTPS host access, optional | Run [hints.js](../extension/hints.js) on future page loads. The script watches for notices, including dialogs added after load. |

[Site access](../extension/access.js) compares the browser’s grants with the registered scanner. The default has no host grant. The shared picker requests one explicit scheme and hostname for Selected websites or the two HTTP(S) wildcard patterns for Everywhere. It previews the full scope before the request. The script uses `allFrames: false`. A failed registration rolls back newly acquired grants. Revocation narrows or removes the registration and releases the corresponding host permissions. The background listener reconciles external removals and signals open scanners to stop when access is gone. Reload open tabs after changing access.

The toolbar route does not require persistent all-site access. Browser-internal pages, store pages and other restricted contexts can deny access. The toolbar scans the main frame. Inaccessible frames and sites’ own shadow DOM can hide notices. Read the browser references for [Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/activeTab_permission) and [Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab).

## Languages

Browser i18n supplies strings from the packaged locale catalogs, with English as the fallback. Only the packaged interface pages replace static translation markers. Dynamic messages use text nodes. Source quotations and form input are never interpreted as message keys. The build maps the Bokmål catalog to Chrome’s Norwegian language code. The [translation guide](../TRANSLATING.md) describes checks and language coverage.

## Data model

| Storage key | Value |
| --- | --- |
| priorities | Array of starred topic IDs |
| welcomeShown | Local boolean suppressing automatic setup after the first install or an upgrade |
| snapshot:&lt;UUID&gt; | id, site, kind, title, origin, time, savedAt, text, hash, sourceId, metadata, excerpts and optional decision fields |

The site is a hostname with optional port or a user-supplied label. The origin field describes manual paste, linked agreement or page scan. Time is the local capture time in milliseconds since the Unix epoch. SHA-256 covers UTF-8 extracted text. The latest matching copy is reused for identical text. Decision fields are self-reported and editable. Saved sources are reanalyzed by the installed rules when reopened. A future rule change can change the displayed highlights.

## Comparing versions

The 0.6 development engine includes up to two adjacent clauses in a quoted highlight when it recognizes a qualifying phrase, a related partner use, backup period or cancellation deadline. Source navigation uses normalized whitespace and the first text match. Repeated wording across sections and exceptions farther away can still be missed.

For multiple duration edits within a topic, the engine pairs lines only when every line has one duration and a unique identical text frame on both sides after replacing that duration. Otherwise the whole group remains together. A matching number in an announcement without the same sentence gets an explicit uncertainty warning.

Automatic selection looks for the most recent earlier save with the same site, type and SHA-256 fingerprint of site, type and pathname. Query and fragment variants can still collide. Pasted and legacy copies require manual comparison. Check the comparison selector and source texts. The selector supports different origins, later captures and changed service names.

A multiset difference counts each normalized clause. Moving a clause usually does not change the counts. New punctuation and paragraph boundaries may look like edits. Edited clauses can appear as both removed and added. Each changed clause goes under its first starred topic or first matching rule, with an other-wording fallback. Adjacent columns do not imply one-to-one semantic pairing. A numeric period summary requires just one period per side and otherwise identical wording.

Bounded token comparison highlights edits for one-to-one clause pairs. Local rules flag some changes in permissions, conditions and amounts. The announcement check compares normalized sentences, topics and selected figures in related email lines. Overlap could reflect an unrelated sentence, and synonyms can go undetected. It cannot establish whether a company properly disclosed a change.

## Practical highlights

The [plain-language module](../extension/plain.js) runs locally after ranking and context selection. The browser pages and injected cards load it before the engine. It can replace the display summary for a complete recognized clause or attach a term explanation. The original quote, source offset and topic stay unchanged. Joined passages retain their full wording. Storage and comparisons use the original text. [Examples and limitations](PLAIN-LANGUAGE.md) explain the distinction.

The reader groups questions by recognized section headings. It can flag additional agreements, billing, uptime, data processing, licence restrictions and liability. Some findings paraphrase narrow patterns. Others retain the sentence with a question and a suggested check. Source jumps locate normalized text in the draft. The section filter applies to highlights only. Topic matches, comparisons and saved copies cover the whole supplied document. No linked agreement is presumed to have been reviewed.

## Changing the rules

Add a topic with a stable ID, human label, reading prompt and regex. Avoid global or sticky match state. Cover negation, unrelated text, mixed topics and language variations. Keep existing IDs stable for stored priorities. No match means unknown.
