# Before You Agree 0.5.0

## Public listing

**Before You Agree**

Review the fine print, understand cookie choices and compare saved policies. Analysis stays on this device.

Read the parts of a privacy policy or agreement that affect your decision. Before You Agree highlights relevant clauses and shows the original wording so you can check the context.

- Review a page from the toolbar or paste text into the local reader.
- See what a signup notice or cookie banner actually says. The extension never clicks consent controls.
- Choose automatic summaries for individual websites or across the web. On demand is the default for new installations.
- Review eligible links together. Only a user request loads public agreements from the current site. The site sees your IP address and requested paths.
- Save a copy in Policy Memory and compare it with a later version. Paste an announcement to check whether it mentions the same topics or figures.
- Inspect website access, export saved copies or remove them at any time.

No account, advertising, analytics or remote AI. Local rules can miss important wording. The extension cannot verify actual tracking or give legal advice. English and Norwegian Bokmål interfaces are included. Analysis works best in English and supports some Norwegian phrases. Source text stays in its original language.

## Directory details

- Suggested category: Privacy & Security on Firefox and Privacy & Security or the nearest available category on Chrome.
- Maintainer contact: support@eriksenlabs.com
- Support: https://github.com/rolfe099-sketch/Before-You-Agree/blob/main/SUPPORT.md
- Privacy: https://github.com/rolfe099-sketch/Before-You-Agree/blob/main/PRIVACY.md
- Source: https://github.com/rolfe099-sketch/Before-You-Agree
- License: MPL 2.0. Bundled IBM Plex Sans uses the SIL Open Font License.
- Distribution: Free desktop extension. No purchase, account or paid feature.

## Purpose and permission justifications

The single purpose is to help users understand the terms of website agreements and consent notices before deciding, including changes to wording they chose to save.

- **activeTab** provides temporary access to inspect the current page after a toolbar action.
- **scripting** runs a packaged scanner and displays results on the current page.
- **storage** remembers onboarding, topic priorities, explicitly saved copies and optional decision notes in the local browser profile.
- **Optional HTTP and HTTPS access** enables the same scanner on future main-page loads for hosts a user explicitly approves. Users may approve one scheme and hostname at a time or opt into all sites. They can revoke grants in Privacy. Embedded frames are excluded.

No remotely hosted code is executed. The only document fetch is user-initiated, same-origin, credentialless, without referrer or redirects. It is limited to six eligible public policy links. The extension renders extracted text. No page content, user input, history, identifiers or analytics are uploaded to a developer server. The website receives the requested path and normal connection metadata. Ordinary external links open when chosen by the user. Email links use the user’s mail application. The extension has no mailbox or cookie-jar permission.

## Reviewer instructions

No sign-in or payment is required. Open the toolbar, choose Paste text, enter notes.example as the service and paste the following fictional policy.

> We retain account data for 30 days after deletion. We do not use your private uploads to train AI models.

Choose Review locally, inspect the highlighted source and save a copy. Repeat with 365 days, choose Changes and select the first copy. To test automatic summaries, use the repository fixtures and [local test instructions](TESTING.md). Select only the loopback host in Privacy. Revoke it after testing.

The packages contain readable JavaScript, HTML and CSS. Python 3.10+ and the standard library are sufficient to run `python scripts/build.py` at the root of the matching source archive. The script applies browser-specific manifest settings and locale names, copies source files and licenses, and writes deterministic ZIPs. No transpiler, bundler, obfuscation, account or secret is required. Test tools are separate from the build.

## Maintainer assets

Run `python scripts/store_assets.py` with the optional Chrome test tooling to generate 1280 × 800 screenshots and a 440 × 280 promotional tile in `build/store`. The English screenshots use the unpacked build and fictional data. The nb screenshots are UI checks using a locale override, kept separate from the English listing assets. Never upload a test harness as the extension.
