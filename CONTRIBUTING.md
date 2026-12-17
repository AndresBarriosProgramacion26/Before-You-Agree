# Contributing

[Translate in your browser](TRANSLATING.md) · [Issue forms](https://github.com/rolfe099-sketch/Before-You-Agree/issues/new/choose) · [Code of conduct](CODE_OF_CONDUCT.md) · [Contributor credit](CONTRIBUTORS.md)

Good first contributions include a short fictional banner that breaks detection, a Norwegian phrase we miss or a clearer explanation for a confusing clause.

Try a [known failure](docs/ACCURACY.md), [test a user task](docs/RESEARCH.md) or browse [starter issues](https://github.com/rolfe099-sketch/Before-You-Agree/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22). For rule changes, include a case that should match and a similar one that should stay silent. Report the changed results using the [benchmark instructions](docs/TESTING.md).

1. Fork the repository and create a branch.
2. Read [Architecture](docs/ARCHITECTURE.md) and [Privacy](PRIVACY.md).
3. Add a failing test or reproducible fictional page. Include a counterexample such as a negation, a new exception or an unrelated checkout form.
4. Make the smallest change that handles the case. Preserve original words and qualifiers. Do not turn a missing match into reassurance.
5. For summary changes, apply the [summary acceptance criterion](docs/TESTING.md#summary-acceptance-criterion). A person must understand the effect, their options and any uncertainty before expanding the source. Copying the original wording alone fails.
6. Run the [checks](docs/TESTING.md) and describe browser coverage in your pull request.

Use English in code and shared documentation. Translation-only PRs can edit a single catalog and use the browser guide instead of the code steps above. Include an English explanation for language-specific examples. Keep runtime code dependency-free where practical. Explain the need for new dependencies, site permissions and network access before adding them.

## Respect contributors and user data

Focus feedback on the proposed change. Be specific, civil and patient. No harassment, doxxing or personal attacks. Report problems without real names, account details, browsing history, private messages or copied customer agreements. See [security reporting](SECURITY.md) for sensitive findings.

Contributions are under [MPL 2.0](LICENSE). Only contribute material you have the right to share.
