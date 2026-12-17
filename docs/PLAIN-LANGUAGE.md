# Reading an explanation

**In short** marks a new plain-language rewrite. Use **View source wording** to see the original clause in the reader. In the popup or on a website, expand the highlight to read the evidence. Cookie explanations describe what the banner says. The extension never selects an option.

![Fictional example showing a cancellation deadline, account suspension, an arbitration definition and a sharing exception](plain-preview.png)

## What the labels mean

- **A short explanation** can turn a renewal clause into an action and a deadline. For example, a 48-hour cutoff stays “at least 48 hours before renewal.” Permission to charge stays permission. No payment date is predicted.
- **A blue note** in the reader explains a term. For example, the explanation of arbitration can appear above a clause that exempts small claims. Read the actual exception before deciding whether the clause applies.
- **Linked wording** keeps adjacent conditions, other parties and exceptions visible. An agreement can restrict the company’s use of uploads while allowing partners to use them under certain conditions.

The extension uses [local rules](../extension/plain.js) and English and Norwegian Bokmål message catalogs. It recognizes a limited set of wordings in each language. It does not translate whole policies. A heading, an exception elsewhere in the policy or the meaning of a defined term can still change how you should read a clause. Check the original agreement for important decisions.

## Coverage on saved pages

We replayed the [paired study](POLICY-COMPARISON.md) on 17 December 2026. These 53 saved documents informed development. We did not visit additional websites for this check.

| Sample | First three highlights available | New short explanations | Term definitions |
| --- | ---: | ---: | ---: |
| Return visits | 93 | 10 | 27 |
| First follow-up | 30 | 2 | 10 |
| Second follow-up | 24 | 1 | 6 |
| Total | 147 | 13 | 43 |

The other 91 highlights kept their previous presentation. These numbers count uses of the new rules. They cannot measure how well people understood them. The selected clauses reached the top three just as often as before. All 499 quotes across reader results matched their positions in the extracted text after whitespace and Unicode normalization. Source matching cannot verify the meaning of a summary.

## Review a new rule

Start with a fictional clause and a near miss. Change one detail such as who may act, whether consent is required, the time unit or the direction of a deadline. Test the complete sentence, a neighboring exception, the displayed explanation and the original quote. If you cannot preserve every important qualification, keep the original passage.

Run `node --test tests/plain.test.js` for the focused checks. The [offline replay](TESTING.md#comparing-two-versions) reports coverage for each sample. The browser fixtures check the summary, original wording, cookie controls and linked agreements. Captures stay local.

## Reference material

The explanations use everyday definitions. For background on disputes, see Cornell’s [arbitration](https://www.law.cornell.edu/wex/arbitration) and [class action](https://www.law.cornell.edu/wex/class_action) entries. For privacy vocabulary, see the ICO on [profiling](https://ico.org.uk/media2/bibhz1gs/existing-guidance-automated-decision-making-and-profiling.pdf#page=6) and [processors](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/controllers-and-processors/controllers-and-processors/what-does-it-mean-if-you-are-a-processor/) and NIST on [de-identification](https://www.nist.gov/publications/de-identification-personal-information). The FTC discusses [automatic renewal](https://consumer.ftc.gov/articles/getting-and-out-free-trials-auto-renewals-and-negative-option-subscriptions), and Creative Commons describes [non-exclusive licenses](https://creativecommons.org/faq/). These references provide context. The extension makes no requests to them.
