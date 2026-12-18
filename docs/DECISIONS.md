# Decision log

Decisions guide development. A version target records intent. [Release notes](../CHANGELOG.md) record what was built and what the stores have confirmed. Add a dated entry when changing a decision and link the earlier entry.

## 2026-12-16 · Release evidence

The 0.5.0 packages from [d39161e](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) were submitted on December 14. Listing pages appeared before approval was confirmed. The Firefox dashboard still displayed Awaiting Review on December 16. The maintainer reported Chrome was still under review.

Track each store separately. Record the exact version, date and evidence for a status change. Before adding an install badge, verify publication in the developer dashboard or a store notice and confirm availability in a clean, supported browser. Preserve the submission revision. A local build or visible listing alone is insufficient. Coordinate the launch announcement after both releases are verified.

## 2026-12-16 · Accuracy and trust first

Keep the consumer extension free, open source under MPL 2.0 and usable without an account. Keep analysis and saved copies local, permissions optional, and the decision to accept or decline with the user. Do not add advertising, telemetry, remote analysis or automatic consent to finance development.

- **0.6 direction.** Measure the behavior people actually see. Start with 200–300 public synthetic cases and report errors. Cover separate actors, negation, conditions, deadlines, fees, retention, English and Bokmål. Keep the source accessible. Prefer quoting uncertain passages over a reassuring paraphrase. Run browser checks for Firefox and Chrome. Invite contributors through small reproducible issues and a public tester call.
- **0.7 direction.** Improve Policy Memory. Match changes by subject, preserve original wording and provenance, and flag weak matches to update notices. Distinguish a saved copy from proof of acceptance. Explore encrypted import and export before introducing sync.
- **0.8 direction.** Design optional monitoring of individually selected public URLs. Explain frequency, site-visible requests and revocation before enabling it. Separate editorial changes from changes that warrant attention. Leave monitoring off until a permission and privacy review.
- **1.0 direction.** Seek independent security review and publish scope, findings and follow-up. Document real-world failures, keyboard and screen reader tests, clean installation results and contributor responsibilities. Store approval and synthetic results do not replace this work.

These targets carry no promised release dates. Additional matching rules must preserve counterexamples. Publish failures alongside improvements. A public development benchmark cannot measure accuracy on unseen policies.

## 2026-12-16 · Sustainable funding

Voluntary support remains optional. Keep individual summaries, evidence, saved history and comparisons free. Evaluate an independent paid service for teams reviewing vendor changes. Start with interviews and a manually prepared comparison of public documents. Look for a named buyer, a recurring review task and a willingness to pay for a pilot before building hosted infrastructure. Keep extension data out of that experiment.

No pricing, private repository, hosted service, outreach campaign or transfer of user information has been approved by this roadmap. Revisit the decision after [testing demand](RESEARCH.md).

## 2026-12-17 · Public policy checks

Keep [live policy checks](PUBLIC-POLICIES.md) opt-in. Record inaccessible pages, partial extraction, topic matches and highlight positions separately. Publish the URLs, short target phrases and results. Keep raw captures out of Git. Run deterministic tests in CI and keep the live study separate from the synthetic benchmark. Select new examples for future evaluations to limit tuning to familiar policies.

## 2026-12-17 · Selecting excerpts

Prefer the policy’s main content over embedded articles. Rank explicit decisions, limits and exceptions ahead of introductory descriptions. Keep user priorities first and retain detailed matches. The [paired comparison](POLICY-COMPARISON.md) exposed a regression when a payment record deadline displaced a no-logging commitment. Preserve the initial failure and the corrected replay separately. Once a sample informs a fix, treat it as development data. Keep marketplace submissions unchanged.

## 2026-12-17 · Context in highlights

Keep directly related actor names, conditions, deadlines and exceptions in source order. When joining passages, display the literal wording with separate localized labels. Keep the labels out of saved evidence and source jumps. Preserve the scope of cookie choices and leave consent to the user. Record [context checks](POLICY-COMPARISON.md#keeping-related-statements-together) separately from ranking results.

## 2026-12-17 · Plain-language explanations

Use local, translated templates for [recognized clauses](PLAIN-LANGUAGE.md). Preserve the actor, degree of permission, time limit and triggering event. When the text supports a term definition alone, show it beside the original statement. Keep linked evidence together, make source wording accessible and measure coverage separately from accuracy. No remote model or new permissions.

## 2026-12-17 · Cookie decisions and policy dialogs

The Condelica report reproduced in isolated Firefox profiles on the public home page with the 0.5.0 and 0.6.0 development scripts. Both repeated a reference to the privacy notice and skipped the optional purposes. The provider’s policy dialog appeared above the banner while the card stayed on the cookie choices.

Lead with the decision supported by visible wording. Keep the site’s button names. Show a supported dialog’s own text first when it opens and restore the banner summary on close. Separate the provider’s visitor examples from client records and from verified activity. A tool named in a policy does not establish that it runs on a particular site. Never operate the site or fetch a policy automatically. Keep the [fictional regression](../tests/fixtures/consent.html) in both browser suites.

## 2026-12-17 · Public listings

Update to [release evidence](#2026-12-16--release-evidence). The maintainer confirmed both stores were live. [Mozilla’s catalog](https://addons.mozilla.org/api/v5/addons/addon/before-you-agree-eriksen-labs/) returned public status for 0.5.0. The [Chrome listing](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj) displayed version 0.5.0 and Add to Chrome. Link both listings directly. This records the check date. The exact approval times and a fresh signed installation on each browser remain unverified. Keep 0.6.0 in development.

## 2026-12-17 · Summary acceptance criterion

Apply the [three questions](TESTING.md#summary-acceptance-criterion) to signups, cookies, policy highlights and changes. A summary must explain the practical effect, available alternatives or next step, and limits of the evidence. Repeating the source alone fails. Preserve the original for verification. When the answer is missing, make that clear and track the gap. The [cookie dialog failure](#2026-12-17--cookie-decisions-and-policy-dialogs) is a regression case. Browser checks cover specific examples and human review remains necessary.

## 2026-12-18 · Publish v0.6.0

Following the [0.5.0 listing check](#2026-12-17--public-listings), both [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) and the [Chrome Web Store](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj) showed 0.6.0 on December 18. Mozilla’s public catalog marked the file public and the Chrome listing offered installation. Link the installation badges to those stores for automatic updates. This records public availability. Signed upgrades on existing installations remain unverified.

Tag the [tested commit](https://github.com/rolfe099-sketch/Before-You-Agree/commit/e5aaeb2e2467a3739129784744679af51a10e551) and publish the [release](https://github.com/rolfe099-sketch/Before-You-Agree/releases/tag/v0.6.0) with the two unsigned builds, the matching source archive and SHA-256 checksums. Keep subsequent documentation edits outside the tag so the published source matches the tested packages.
