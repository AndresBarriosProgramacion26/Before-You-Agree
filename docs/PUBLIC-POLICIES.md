# What surfaced on 46 public policy pages?

17 December 2026 · [0.6.0 development build](https://github.com/rolfe099-sketch/Before-You-Agree/commit/0fe18c4caf25f9adf04754f8a437adf33bacd0ab) · Chrome for Testing 151.0.7922.34

**Six of 32 selected clauses appeared under the expected topic in the first three highlights.** We found the expected match somewhere in the extension for 27. Much of the useful wording was buried. This is a small developer review of specific passages. Other highlights may be useful too. These counts cannot tell you how often the extension is right about a new policy.

## Where the wording went

| Outcome | Pages | What the reviewer saw |
| --- | ---: | --- |
| Top 3 | 6 | The selected wording and expected topic appeared together in the short list. |
| Positions 4–12 | 3 | The reader surfaced them farther down. |
| Topic only | 18 | The detailed topic results contained the target wording. The first 12 highlights lacked that wording under the expected topic. |
| Label miss | 3 | The scanner kept the wording, but the expected topic missed it. |
| Omitted | 1 | The scanner returned a document without the target. |
| No document | 1 | The page showed the wording but the scanner returned no document. |

We tried **46 services**. Ten attempts ended in a timeout, an HTTP refusal, a different host or a security challenge. Four more pages showed mostly headings, links or collapsed sections. We kept those 14 in the table and excluded them from the 32 clause checks. The scanner returned a document for 35 of the 36 accessible pages, including the four limited ones. The presence of a document says little about its completeness.

## Examples worth fixing

- **Incomplete extraction.** [AliExpress](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress201909171350_82407.html) displayed 74,313 characters in the page body. The scanner kept 782, mostly contact information. The retention clause disappeared and a reference to representatives in different jurisdictions became a disputes highlight. [GitLab](https://about.gitlab.com/privacy/) showed its statement but the scanner returned no document.
- **Wrong topic.** [FINN](https://www.finn.no/vilkar/brukervilkar-finn) describes rights that continue after an ad is deleted. The second highlight put this under data retention. [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy) had a security assurance under retention. A word like “keep” needs context.
- **Headings crowd out answers.** [Discord](https://discord.com/privacy) surfaced a disclosure heading while its statement about selling information remained in the detailed matches. [Figma](https://www.figma.com/legal/tos/) surfaced how to avoid renewal but left the selected automatic renewal sentence out of the highlights. The latter is a useful partial answer even though it misses the exact target.
- **What worked.** The short list showed the billing cutoff on [Netflix](https://help.netflix.com/legal/termsofuse), the DNS log deletion period on [Mozilla](https://www.mozilla.org/en-US/privacy/firefox/) and the billing provider on [Eriksen Labs](https://eriksenlabs.com/eula). The last page was already used during development. Three other successes concerned arbitration, so the six hits cover a narrow mix.

Start with incomplete extraction and misleading labels. Then compare ranking changes on additional policies and keep the existing counterexamples. A short answer should make uncertainty visible when the page yields only headings or fragments.

## How we checked

We chose [46 URLs](../tests/public/pages.tsv) covering privacy notices, terms and cookie policies. The live test used Playwright 1.62.0, an English US browser locale, a 1280 × 900 viewport and temporary profiles. The pilot visited Google, Microsoft and FINN, then the remaining 43 ran in a separate batch. Up to three tabs loaded together. We waited for DOM content plus 1.8 seconds. Fifteen timeouts received one retry with a 60-second navigation budget instead of 25 seconds. Nine retries recovered policy pages. We recorded the eBay challenge separately.

A test copy had permission for the selected HTTPS hosts. The [probe](../tests/public/probe.js) called the built extension’s scan and analysis functions with no starred topics. We compared the rendered body with extracted text. No sign-ins, form submissions, consent clicks, expanding sections or following policy links. Sites could still set cookies, run scripts and vary content by region. This checks policy pages in Chromium. Live signup prompts, consent choices, Firefox site behavior and the store packages remain outside this test.

For each substantive page we selected [one short source phrase and an expected topic](../tests/public/targets.tsv) from the rendered text. These judgments were made during the review. They are neither independent labels nor a complete list of important clauses. Matching ignores case, normalizes Unicode and collapses whitespace. A phrase must appear in an evidence quote under the expected topic. A different sentence on the same subject can miss this check. Repeated wording can match more than once. A missing source phrase on a future visit requires fresh review.

The first three entries were independently replayed against all 35 extracted documents with the short-list function and agreed with the reader’s first three entries. The quote check covers up to 12 highlights per document. Four quotes on Canva, DuckDuckGo, IKEA and Reddit matched the rendered body only after removing spaces. Joined words and table cells deserve inspection. Traceability alone cannot establish that a summary preserves context, exceptions or meaning.

## Per-service results

[Run the test and score it locally](TESTING.md#public-policy-pages). “Scan” is the reported document type. Signal combines terms and privacy on one page. Rank shows the first twelve highlights containing the phrase, including matches under another label. A blank rank means no such quote was found or no clause was scored. Page content may change after this run.

| Service | Retry | Scan | Target | Result | Rank and label |
| --- | --- | --- | --- | --- | --- |
| [Google](https://policies.google.com/privacy?hl=en) | yes | — |  | timeout |  |
| [Microsoft](https://www.microsoft.com/en-us/privacy/privacystatement) |  | privacy | ads | 4–12 | 4 (ads) |
| [FINN](https://www.finn.no/vilkar/brukervilkar-finn) |  | terms | rights | label miss | 2 (retention) |
| [Meta](https://www.facebook.com/privacy/policy/) | yes | — |  | timeout |  |
| [OpenAI](https://openai.com/policies/terms-of-use/) |  | — |  | HTTP-403 |  |
| [Spotify](https://www.spotify.com/us/legal/privacy-policy/) |  | privacy | retention | topic only |  |
| [Netflix](https://help.netflix.com/legal/termsofuse) | yes | terms | billing | top 3 | 2 (billing) |
| [Discord](https://discord.com/privacy) |  | privacy | sharing | topic only |  |
| [AliExpress](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress201909171350_82407.html) |  | privacy | retention | omitted |  |
| [Temu](https://www.temu.com/privacy-and-cookie-policy.html) | yes | privacy | choices | topic only |  |
| [Amazon](https://www.amazon.com/gp/help/customer/display.html?nodeId=GX7NJQ4ZB8MHFRNJ) |  | privacy | ads | topic only | 7 (choices) |
| [Vipps](https://vipps.no/juridisk/personvern) | yes | — |  | timeout |  |
| [Telenor](https://www.telenor.no/om/personvern/) |  | privacy |  | limited |  |
| [Schibsted](https://schibsted.com/schibsteds-personvern-og-cookieerklaering/) | yes | privacy |  | limited |  |
| [Adobe](https://www.adobe.com/privacy/policy.html) |  | — |  | HTTP-403 |  |
| [Atlassian](https://www.atlassian.com/legal/privacy-policy) |  | privacy | security | label miss |  |
| [Canva](https://www.canva.com/policies/privacy-policy/) |  | privacy | ads | topic only |  |
| [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) |  | privacy | retention | topic only |  |
| [Mozilla](https://www.mozilla.org/en-US/privacy/firefox/) |  | privacy | retention | top 3 | 3 (retention) |
| [Apple](https://www.apple.com/legal/privacy/en-ww/) |  | privacy |  | limited |  |
| [Dropbox](https://www.dropbox.com/terms) | yes | terms | billing | topic only |  |
| [GitLab](https://about.gitlab.com/privacy/) |  | — | retention | no-document |  |
| [Reddit](https://redditinc.com/policies/user-agreement) |  | terms | ai | 4–12 | 4 (ai) |
| [WordPress](https://wordpress.com/tos/) |  | — |  | redirect |  |
| [Signal](https://signal.org/legal/) |  | privacy | disputes | topic only |  |
| [Telegram](https://telegram.org/privacy) |  | privacy | location | topic only |  |
| [Proton](https://proton.me/legal/privacy) |  | privacy | ads | 4–12 | 5 (ads) |
| [DuckDuckGo](https://duckduckgo.com/privacy) | yes | privacy | sharing | topic only |  |
| [Notion](https://www.notion.com/privacy) |  | — |  | HTTP-401 |  |
| [Zoom](https://www.zoom.com/en/trust/privacy/privacy-statement/) | yes | — |  | timeout |  |
| [Cloudflare](https://www.cloudflare.com/privacypolicy/) |  | privacy | retention | topic only |  |
| [Slack](https://slack.com/trust/privacy/privacy-policy) |  | privacy | retention | topic only |  |
| [Stripe](https://stripe.com/privacy) | yes | privacy | sharing | topic only |  |
| [Shopify](https://www.shopify.com/legal/privacy) |  | privacy | sharing | label miss |  |
| [LinkedIn](https://www.linkedin.com/legal/cookie-policy) |  | cookies | ads | topic only |  |
| [StackOverflow](https://stackoverflow.com/legal/terms-of-service/public) | yes | terms | disputes | top 3 | 1 (disputes) |
| [DigitalOcean](https://www.digitalocean.com/legal/terms-of-service-agreement) |  | terms | disputes | top 3 | 1 (disputes) |
| [Vercel](https://vercel.com/legal/terms) |  | terms | disputes | top 3 | 1 (disputes) |
| [Figma](https://www.figma.com/legal/tos/) |  | terms | billing | topic only |  |
| [IKEA](https://www.ikea.com/us/en/customer-service/privacy-policy/) | yes | privacy | retention | topic only |  |
| [BBC](https://www.bbc.com/usingthebbc/cookies/) | yes | — |  | timeout |  |
| [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy) |  | privacy | sharing | topic only | 4 (ads) |
| [eBay](https://www.ebay.com/help/policies/member-behavior-policies/user-cookie-notice?id=4267) | yes | — |  | challenge |  |
| [EriksenLabs](https://eriksenlabs.com/eula) |  | terms | billing | top 3 | 2 (billing) |
| [NAV](https://www.nav.no/personvern) | yes | privacy |  | limited |  |
| [Posten](https://www.posten.no/personvern) |  | privacy | ads | topic only |  |

4–12 (3) · HTTP-401 (1) · HTTP-403 (2) · challenge (1) · label miss (3) · limited (4) · no-document (1) · omitted (1) · redirect (1) · timeout (5) · top 3 (6) · topic only (18)

Quotes traceable to extracted text after normalization — 317/317

Quotes traceable to rendered text — 313/317, plus 4 only after removing spaces.
