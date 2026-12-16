# Product direction

**Before I agree, what matters here? What have I saved? What changed? What can I do about it?**

Keep the answer short enough to use at a signup screen. Let people open the exact wording behind every finding. A visit, an explicit decision and a verified historical version are different forms of evidence.

See the [dated decisions and version targets](DECISIONS.md), [release notes](../CHANGELOG.md) and [open accuracy cases](ACCURACY.md). The first priority is preserving context in the summary users see before agreeing.

## Included in the developer preview

- Browser-native English and Norwegian Bokmål catalogs, a browser-based translation guide, progress and contribution checks.

- On demand, Selected websites and Everywhere access modes. The Privacy dashboard lists browser grants, scanner state, saved data counts and outgoing request behavior.
- Practical questions and source jumps for supported agreement language. Filter highlights by recognized product section.

- Toolbar review of likely signup links, selected marketing checkboxes, cookie banners and policy pages. Optional on-page summaries for delayed dialogs, visible notices and policies. One-click review of eligible same-origin agreements.
- Source jumps, rule-based explanations, excerpts and reading prompts for 15 topics. Starred topics appear first. English UI with some Norwegian matching.
- Policy Memory with explicit saves, local history, fingerprints, export and deletion. Compare texts with word highlights, check announcement wording and figures, extract version dates and optionally record your own decision.
- Skippable welcome, grouped priorities, optional summary controls, light and dark Cards layouts and locally bundled IBM Plex Sans.

## Next priorities

1. **Better evidence at the decision point.** Test a varied public corpus of policies and consent layouts, including Norwegian services. Report misses, misleading matches and skipped text. Improve extraction of renewal fees, durations, content licences, AI training and opt-outs. Extend cited explanations and safely handle more linked documents across domains.
2. **Richer Policy Memory.** Preserve archive provenance, add encrypted import and export, and improve pairing when several clauses in one topic change.
3. **Useful actions.** Offer a dashboard of pending changes, verified settings links, cancellation routes and opt-outs. Let people express allow, warn and avoid preferences. A topic mention alone cannot establish a conflict. Surface confusing consent flows and bundled choices.
4. **Update notices.** Improve matching of paraphrased email claims to changed passages without mailbox access. Offer optional monitoring of chosen public URLs with clear request frequency and controls. Identify archive provenance and never assign an unverified historical version to the user.
5. **Deeper review.** Explore cited questions and answers, service comparisons, more interface languages and on-device language models. Any remote analysis requires a separate public design review and explicit opt-in.
6. **Consent verification.** Clearly separate banner statements, settings and observed events. Evaluate optional tracking checks independently. A request to an advertising domain is insufficient to conclude a violation. Any automated consent action requires explicit instructions and a way to inspect the result.

## Release criteria

Before a general release, verify the unmodified packages on both desktop browsers with real toolbar activation, access denial, permission removal, storage limits and restarts. Test with keyboard navigation, screen readers and live pages. Publish a coverage report with failures, review store disclosures, then sign and distribute through official channels. There is no promised date.

## Public by default

Keep the client, matching rules, synthetic examples, build scripts, issue tracker and research criteria public. A private code repository serves no purpose for the current product. A future hosted service might need private deployment configuration or operational runbooks. Store credentials outside source control and keep personal data out of development fixtures.
