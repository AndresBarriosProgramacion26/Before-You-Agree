# Release notes

## 0.6.0 · In development

- Keep adjacent qualifications and cancellation deadlines with the source wording in the first summary. Detect more partner-use and backup clauses, including selected Bokmål expressions.
- Pair multiple duration edits when every surrounding clause matches uniquely. Flag a matching number in different email wording as uncertain.
- Add a [public synthetic report](docs/ACCURACY.md) with known failures and a Firefox browser check. The 253 cases first ran against [the 0.5.0 code](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) with 156 passes. The development rules were tuned using these examples. The comparison measures regression behavior on those inputs only.
- No new permissions, network access or account requirements. No store submission for this development build.

## 0.5.0 · Submitted December 14, 2026

English and Norwegian Bokmål interface catalogs, contributor checks and safer validation for website scopes and linked reviews. See the [submitted source revision](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) and [reviewer instructions](docs/STORE.md).

| Store | Last evidence on December 16, 2026 |
| --- | --- |
| Firefox Add-ons | Developer Hub displayed Awaiting Review |
| Chrome Web Store | Maintainer reported review pending |

See the [release decision](docs/DECISIONS.md) for the evidence required before adding store badges.
