# Privacy notice for Before You Agree 0.2.0

The extension has no accounts, analytics, remote models, advertising SDKs or developer-operated backend. It does not send your policies, email text, watch list or history to the project. It does not read the browser cookie jar or access an email account.

## Installation

The welcome guide opens inside the extension on first install. A local yes/no flag keeps it from reopening, including after upgrades. No website access is required to skip it or choose priorities. The guide stores priority changes only when you finish. Settings saves changes immediately. Hints remain optional, require a separate browser permission, and can be disabled in Settings. The interface font is packaged locally.

## When data is read

- Open the toolbar popup to inspect the active web page. The scanner looks at headings, visible text, legal links, banner controls and signs of a registration form. It checks whether a marketing-related checkbox is selected. It does not read typed input values. A review tab reads the source tab again, so check the result before saving.
- Opening a linked policy is a normal visit to that website. Its operator can see the visit. We never follow a policy link in the background.
- If you enable hints, the extension requests access to HTTP and HTTPS pages. A small script looks for likely agreements on new page loads. A site may detect the reminder. The hint does not include your saved data or choices. Disable it in Settings to unregister the script and request removal of the host permissions. Reload existing tabs to clear active scripts.
- Pasted policy text and announcement excerpts are processed in the review tab. The email field is never added to an extension storage record. Avoid pasting identifying information. Browser features such as form restoration and clipboard history are outside this extension’s control.

## What stays on your device

**Save copy** writes the extracted or pasted text, displayed title, hostname or manual service label, type, capture method, save time, random identifier and SHA-256 digest to extension-local storage. The scanner does not save the page URL path, query parameters, selected form values, or your email comparison. Visible policy text or titles can still contain personal information. Inspect Source text first.

Settings save topic identifiers and the browser remembers granted permissions. No extension sync is used. Storage is in your browser profile without additional encryption. Anyone with access to that profile or an exported file may be able to read the contents. Copies stay until removed, browser storage is cleared, or the extension is uninstalled. Quotas apply. Temporary Firefox installs are unsuitable for durable records.

## Your controls

Remove one copy or delete all copies in Policy Memory. Clear starred topics in Settings. Close other open review tabs to discard their in-memory copies. Export copies creates an unencrypted JSON file on your device. Keep it private and delete it separately. There is no import function yet.

The repository README uses badges hosted by GitHub and Shields.io, and links to Buy Me a Coffee. Those services are outside the extension. No badges or donation requests load while you review a policy.

[Inspect the scanner](extension/scan.js) · [Inspect storage](extension/reader.js) · [Report a concern](SECURITY.md)
