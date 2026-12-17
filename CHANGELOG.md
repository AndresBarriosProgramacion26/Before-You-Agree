# Release notes

## 0.6.0 · In development

- Explain optional cookie purposes before the user opens a policy. When a supported policy dialog appears, show its own highlights above the banner, with separate evidence for each. [Try the fictional example](docs/TESTING.md#try-the-demo-without-a-private-account).
- Rank concrete policy terms above generic mentions. Preserve the actor, exceptions and deadlines. Show [plain-language explanations](docs/PLAIN-LANGUAGE.md) for supported clauses with access to their original wording.
- Add [public policy comparisons](docs/POLICY-COMPARISON.md) and a [summary acceptance criterion](docs/TESTING.md#summary-acceptance-criterion) for contributors and reviewers.
- Keep adjacent qualifications and cancellation deadlines with the source wording in the first summary. Detect more partner-use and backup clauses, including selected Bokmål expressions.
- Pair multiple duration edits when every surrounding clause matches uniquely. Flag a matching number in different email wording as uncertain.
- Add a [public synthetic report](docs/ACCURACY.md) with known failures and a Firefox browser check. The 253 cases first ran against [the 0.5.0 code](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) with 156 passes. The development rules were tuned using these examples. The comparison measures regression behavior on those inputs only.
- No new permissions, network access or account requirements. No store submission for this development build.

## 0.5.0 · Available on both stores

English and Norwegian Bokmål interface catalogs, contributor checks and safer validation for website scopes and linked reviews. See the [submitted source revision](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) and [reviewer instructions](docs/STORE.md).

| Store | Evidence on December 17, 2026 |
| --- | --- |
| [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) | Mozilla’s public catalog lists 0.5.0 as public |
| [Chrome Web Store](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj) | Public listing shows 0.5.0 and Add to Chrome |

See the [release decision](docs/DECISIONS.md) for the evidence required before adding store badges.
