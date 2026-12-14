# Security and responsible reporting

This is an early developer preview. Fixes target the latest revision on main. There has been no independent security audit.

## Report privately

Use the repository’s [Security tab](https://github.com/rolfe099-sketch/Before-You-Agree/security) and choose **Report a vulnerability** if available. If the option is missing, open a public issue asking the maintainer to enable private reporting. Keep the issue free of vulnerability details, private text and links with tokens.

Use a synthetic example. Include browser and extension versions, required permissions, expected behavior and impact. Never attach a browser profile or Policy Memory export.

## Trust boundaries

- Page content, link labels and pasted documents are untrusted. Render text through DOM text properties. Only user-activated HTTP(S) policy links are offered. Always verify the destination.
- Only the current page’s public wording belongs on the injected card. A closed shadow root helps with page styling but cannot establish trust. Keep saved data and decision controls inside extension pages. Page scripts must never receive saved text, cross-site history or personal preferences.
- [Agreement requests](extension/agreements.js) are initiated by the user and limited to eligible same-origin paths. Do not implement a general-purpose URL relay. Parse responses in isolation, render only text, and never attach response elements to the host page.
- Keep all-site access optional. Selected-site requests must never expand to a wildcard domain or protocol. Keep automatic scans in the main frame and display the full requested scope before prompting. Any new permission or request to an external service needs a public explanation and updated privacy documentation.
- A digest can compare extracted text. It cannot authenticate a publisher, establish the validity of terms or prove acceptance.
- The scanner cannot verify full document coverage, tracking behavior, legal compliance or the effect of clicking a button.

## Maintainers

Keep signing credentials, recovery codes and store tokens in a secret manager. Never commit them, even to a private Git repository. Use GitHub private advisories for coordinated fixes. Builds in pull requests require no secrets. Store publication is a separate manual decision.
