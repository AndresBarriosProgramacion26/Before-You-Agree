# Privacy notice for Before You Agree 0.5.0 and the 0.6.0 development build

For privacy questions contact [privacy@eriksenlabs.com](mailto:privacy@eriksenlabs.com). Emailing Eriksen Labs shares your address and message with us. Avoid including identifying information or agreements.

The extension has no accounts, analytics, remote models, advertising SDKs or developer-operated backend. It does not send your policies, email text, watch list or history to the project. It does not read the browser cookie jar or access an email account.

## Installation

The welcome guide opens inside the extension on first install. A local yes/no flag keeps it from reopening, including after upgrades. No website access is required to skip it or choose priorities. The guide stores priority changes only when you finish. Settings saves changes immediately. Optional website access takes effect as soon as you grant it, even if you leave setup. Open Privacy to inspect or remove it. The interface font is packaged locally.

## Website access

**On demand** is the default on new installations. The toolbar uses temporary active-tab access and scripting. **Selected websites** requests each confirmed host and protocol, covering all its paths and ports. **Everywhere** requests all HTTP and HTTPS websites. The browser can permit reading sensitive content including form values. The extension uses this access to detect notices on the main page. It does not scan embedded frames automatically.

The Privacy dashboard reads registered scripts and current browser grants. It displays counts of local saved copies, decision details and priorities alongside a description of network behavior. No activity log is created. To manage a site from the toolbar, the reader uses the tab ID to prefill the host and protocol when accessible. We do not store that URL. Browser-managed permissions and registered scanner patterns identify selected websites until revoked.

## When data is read

- Open the toolbar popup to inspect the active web page. The scanner looks at headings, visible text, legal links, banner controls and signs of a registration form. It checks whether a marketing-related checkbox is selected. It does not read typed input values. A review tab reads the source tab again, so check the result before saving.
- Opening a linked policy is a normal visit to that website. Its operator can see the visit. **Review linked agreements** requests up to six eligible documents on the same origin. Requests omit credentials and referrers and refuse redirects. The site can still see your IP address and the requested paths. These public responses may differ from signed-in text. The extension keeps them in the page’s isolated script memory for the current review. Dismiss the card and close any review tabs to discard them.
- If you enable on-page summaries, a script on permitted main pages checks for notices on load and when page content changes. It summarizes visible signup, policy and cookie wording locally. No links load automatically. A site may detect or interfere with the card. It contains no saved history or preferences. An existing opt-in for automatic hints enables these cards after upgrading. Disable it in Privacy to unregister the script and request removal of the host permissions. Reload existing tabs to clear active scripts.
- Pasted policy text and announcement excerpts are processed in the review tab. The email field is never added to an extension storage record. Avoid pasting identifying information. Browser features such as form restoration and clipboard history are outside this extension’s control.

## What stays on your device

**Save copy** or **Save reviewed copies** writes the extracted or pasted text, displayed title, hostname or manual service label, type, capture method, capture and save times, matched excerpts, detected dates or version, random identifier and SHA-256 digest to extension-local storage. For page and link reviews a second SHA-256 fingerprint includes the host, type and path to help pair versions. A guessed path can be checked against this digest. Optional decision notes, dates and choices are stored and exported with the saved copy. The scanner does not save the raw URL path, query parameters, selected form values, or your email comparison. Visible policy text or titles can still contain personal information. Inspect Source text first.

Settings save topic identifiers and the browser remembers granted permissions. No extension sync is used. Storage is in your browser profile without additional encryption. Anyone with access to that profile or an exported file may be able to read the contents. Copies stay until removed, browser storage is cleared, or the extension is uninstalled. Quotas apply. Temporary Firefox installs are unsuitable for durable records.

## Your controls

Remove one copy or delete all copies in Policy Memory. Clear starred topics in Settings. Close other open review tabs to discard their in-memory copies. Export copies creates an unencrypted JSON file on your device. Keep it private and delete it separately. There is no import function yet.

The repository README uses badges hosted by GitHub and Shields.io, and links to Buy Me a Coffee. Those services are outside the extension. No badges or donation requests load while you review a policy.

[Inspect the scanner](extension/scan.js) · [Inspect storage](extension/reader.js) · [Report a concern](SECURITY.md)
