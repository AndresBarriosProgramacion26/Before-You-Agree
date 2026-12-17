# Which clauses reached the first three highlights?

The [follow-up context check](#keeping-related-statements-together) tests whether the wording around those highlights changes their meaning.

17 December 2026 · Before You Agree 0.6.0 development · [Original study](PUBLIC-POLICIES.md) · [Run the checks](TESTING.md#comparing-two-versions)

The updated rules surfaced the selected passage under the expected label on **19 of 32 original documents**, up from six. On the final group of new pages they found **three of nine**, up from one. The fresh sample is small. A strong result on familiar wording is a weak basis for predicting what someone will see on their next signup.

| Check | URLs | Scored | Original top 3 | First revision | Corrected top 3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Replay of original text | 46 | 32 | 6 | 18 | 19 |
| Return visit to the original sites | 46 | 28 | 5 | 17 | 18 |
| First new sample | 18 | 11 | 3 | 2 | 5 |
| Final new sample | 12 | 9 | 1 | — | 3 |

The first two rows overlap. Never add them together. The original replay keeps extraction failures frozen. The return visit includes a new extraction on each page. The first new sample became development data when we investigated its regression. Only the last sample was new to the corrected rules.

## What changed

- **Extraction.** The scanner previously mistook contact details on [AliExpress](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress201909171350_82407.html) and a navigation card on [GitLab](https://about.gitlab.com/privacy/) for the policy. In paired scans, extracted character counts went from 782 to 72,804 and from zero to 42,232, respectively. Both now include the selected passage. Neither placed it in the first three.
- **Topic labels.** [FINN](https://www.finn.no/vilkar/brukervilkar-finn) now shows a clause about rights continuing after deletion under content rights. The scanner also distinguishes a security assurance from a storage promise. The same filters apply to comparisons and detailed matches.
- **Ranking.** The extension favors direct answers over introductions, respects starred topics and keeps the source available. [Discord](https://discord.com/privacy) now shows its statement about selling personal information instead of a disclosure heading.
- **Regression and correction.** On [Mullvad](https://mullvad.net/en/help/privacy-policy) a transaction deadline displaced a no-logging commitment. On [Mozilla](https://www.mozilla.org/en-US/privacy/firefox/) a general storage statement displaced a specific DNS deadline. We adjusted the order to favor explicit storage limits and no-logging language. Both targets returned. A separate live check on [Nextcloud](https://nextcloud.com/privacy/) recovered 82,567 characters and the topic match after recognizing a combined privacy and legal heading. The table preserves the initial scan.
- **Remaining misses.** [Docker](https://www.docker.com/legal/privacy/) produced no document. [Dashlane](https://www.dashlane.com/privacy) and [Automattic](https://automattic.com/privacy/) contained retention wording the rules missed. [Vimeo](https://vimeo.com/terms) had a billing match buried in detailed results. The [253 synthetic cases](ACCURACY.md) all passed despite these misses.

## How to read the tables

Each scored page has one developer-selected passage. A hit requires that wording in a quote under the chosen topic. “Topic only” means the detailed matches contain it but the first 12 highlights lack it under that topic. “Label miss” means the extracted text contains the phrase without the expected match. “Omitted” means the scanner produced other text instead. The position column includes matches under any label. See the [original methodology](PUBLIC-POLICIES.md#how-we-checked).

We fixed the URL lists before testing, read the visible text to select short source targets, and recorded new targets before comparing rankings. This was developer review without independent labeling. A different useful passage can miss the check. No score assesses an entire document or constitutes a legal interpretation.

The runner used the [original code](https://github.com/rolfe099-sketch/Before-You-Agree/commit/b663093c1243cd4a8eacfc72c5c501117b70f7dd) and a temporary copy of the updated Chromium extension. Both scanned the same tab, with no starred topics. It rejected URL or rendered text changes between observations. Timeouts, empty pages and changing pages received one retry. We left access refusals and challenges alone. We kept raw data local. No live Firefox, permission prompt, signup or cookie banner claims follow from this study.

For the return visit, the engine at `09f3f08` and then `d7343ed` were replayed on the updated scanner output. The first new sample used `09f3f08` live and the correction by replay. The final sample tested `d7343ed` live against the original. Replaying cannot restore missing text. For the final sample 85 of 85 highlight quotes matched extracted text. One needed spacing differences removed to match the rendered body. Traceability does not establish relevance.

## Keeping related statements together

A seller can rule out selling information and still share it with payment processors. A service can prohibit its own use of uploads for AI training while allowing partners to use them with consent. The reader, popup and on-page policy cards now keep recognized adjacent statements together. Selecting the source marks the entire passage. The example below uses fictional terms.

![Reader showing a no-sale statement with permitted sharing, different backup periods and a partner’s conditional use of uploads](context-preview.png)

On 17 December 2026 we selected 17 [context checks](../tests/public/context.js) from stored public page captures. We chose them after inspecting earlier results. Each inclusion check requires a chosen phrase and its neighbor in both the highlighted wording and the evidence under the expected topic. Exclusion checks require the first phrase without the second. The checks use up to 12 reader highlights.

| Check | [Previous engine](https://github.com/rolfe099-sketch/Before-You-Agree/commit/36cb49fb03fa9a703fb0674f317e094cd934b8be) | Updated engine |
| --- | ---: | ---: |
| Keep related passages together | 0/14 | 14/14 |
| Leave an unrelated neighbor out | 3/3 | 3/3 |

Examples include [Cloudflare](https://www.cloudflare.com/privacypolicy/) on selling and sharing, [Duolingo](https://www.duolingo.com/privacy) on a payment-related exception to an IP retention period, and [Stack Overflow](https://stackoverflow.com/legal/terms-of-service/public) on which providers must follow the training restrictions.

Across 53 previously extracted documents, 22 of 499 reader highlights included adjacent context. All 499 matched the normalized scanner text at their recorded positions. The first-three counts above stayed the same. These are regression checks on selected examples. No new sites were visited for this comparison. We have no independent estimate of how often a related sentence is omitted or an unrelated one included.

The rules consider up to three consecutive passages for policies and one follow-up sentence for a cookie choice. They can miss a distant exception, misunderstand whose action is described or include a nearby statement about another subject. Labels help readers inspect the original wording. They do not verify actual tracking, consent or legal effect.

## Final sample

[Source targets](../tests/public/validation-targets.tsv) · Three pages were inaccessible. All nine other pages count, including the extraction failure.

| Public page | Target | Original | Updated | Updated position |
| --- | --- | --- | --- | --- |
| [SignalWire](https://signalwire.com/legal/privacy) | — | HTTP-404 | HTTP-404 | — |
| [Medium](https://policy.medium.com/medium-terms-of-service-9db0094a1e0f) | — | HTTP-403 | HTTP-403 | — |
| [Netlify](https://www.netlify.com/legal/terms-of-use/) | rights | top 3 | top 3 | 1 (rights) |
| [EFF](https://www.eff.org/policy) | sharing | topic only | top 3 | 1 (sharing) |
| [Mailchimp](https://mailchimp.com/legal/cookies/) | — | timeout | timeout | — |
| [Fathom](https://usefathom.com/privacy) | retention | topic only | top 3 | 3 (retention) |
| [Dashlane](https://www.dashlane.com/privacy) | retention | label miss | label miss | — |
| [NordVPN](https://my.nordaccount.com/legal/privacy-policy/) | sharing | topic only | topic only | — |
| [Vimeo](https://vimeo.com/terms) | billing | topic only | topic only | — |
| [Docker](https://www.docker.com/legal/privacy/) | retention | no-document | no-document | — |
| [Automattic](https://automattic.com/privacy/) | retention | label miss | label miss | — |
| [Gumroad](https://gumroad.com/terms) | disputes | topic only | topic only | — |

## First new sample

[Source targets](../tests/public/fresh-targets.tsv) · Seven pages were inaccessible. The Airbnb phrase appeared twice in the visible text. Either occurrence counts.

| Public page | Target | Original | First pass | Updated | Updated position |
| --- | --- | --- | --- | --- | --- |
| [Bitwarden](https://bitwarden.com/privacy/) | — | timeout | timeout | timeout | — |
| [Brave](https://brave.com/privacy/browser/) | — | timeout | timeout | timeout | — |
| [Fastmail](https://www.fastmail.com/about/privacy/) | sharing | topic only | topic only | topic only | — |
| [Linear](https://linear.app/terms) | rights | top 3 | top 3 | top 3 | 2 (rights) |
| [Sentry](https://sentry.io/privacy/) | retention | topic only | topic only | topic only | — |
| [Tailscale](https://tailscale.com/terms) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [Nextcloud](https://nextcloud.com/privacy/) | retention | no-document | no-document | no-document | — |
| [Duolingo](https://www.duolingo.com/privacy) | retention | topic only | topic only | top 3 | 2 (retention) |
| [Etsy](https://www.etsy.com/legal/terms-of-use/) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Airbnb](https://www.airbnb.com/terms) | disputes | topic only | topic only | topic only | — |
| [Unsplash](https://unsplash.com/terms) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Buffer](https://buffer.com/legal/privacy) | — | HTTP-404 | HTTP-404 | HTTP-404 | — |
| [Asana](https://asana.com/terms/privacy-statement) | choices | 4–12 | 4–12 | 4–12 | 4 (choices) |
| [HubSpot](https://legal.hubspot.com/cookie-policy) | retention | topic only | topic only | top 3 | 1 (retention) |
| [Mullvad](https://mullvad.net/en/help/privacy-policy) | retention | top 3 | topic only | top 3 | 1 (retention) |
| [Grammarly](https://www.grammarly.com/privacy-policy) | — | redirect | redirect | redirect | — |
| [Todoist](https://www.todoist.com/terms) | disputes | topic only | topic only | topic only | — |
| [Klarna](https://www.klarna.com/us/privacy/) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |

## Return visit

[Original targets](../tests/public/targets.tsv) · Four previously inaccessible sites lacked a preselected target and are marked “needs review”. Four limited pages and ten other unavailable or unstable pages also remain outside the 28 clause checks.

| Public page | Target | Original | First pass | Updated | Updated position |
| --- | --- | --- | --- | --- | --- |
| [Google](https://policies.google.com/privacy?hl=en) | — | timeout | timeout | timeout | — |
| [Microsoft](https://www.microsoft.com/en-us/privacy/privacystatement) | ads | 4–12 | top 3 | top 3 | 2 (ads) |
| [FINN](https://www.finn.no/vilkar/brukervilkar-finn) | rights | label miss | top 3 | top 3 | 2 (rights) |
| [Meta](https://www.facebook.com/privacy/policy/) | — | needs review | needs review | needs review | — |
| [OpenAI](https://openai.com/policies/terms-of-use/) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Spotify](https://www.spotify.com/us/legal/privacy-policy/) | retention | topic only | topic only | topic only | — |
| [Netflix](https://help.netflix.com/legal/termsofuse) | billing | top 3 | top 3 | top 3 | 2 (billing) |
| [Discord](https://discord.com/privacy) | sharing | topic only | top 3 | top 3 | 2 (sharing) |
| [AliExpress](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress201909171350_82407.html) | retention | omitted | 4–12 | 4–12 | 5 (retention) |
| [Temu](https://www.temu.com/privacy-and-cookie-policy.html) | choices | timeout | timeout | timeout | — |
| [Amazon](https://www.amazon.com/gp/help/customer/display.html?nodeId=GX7NJQ4ZB8MHFRNJ) | ads | topic only | top 3 | top 3 | 2 (ads) |
| [Vipps](https://vipps.no/juridisk/personvern) | — | needs review | needs review | needs review | — |
| [Telenor](https://www.telenor.no/om/personvern/) | — | limited | limited | limited | — |
| [Schibsted](https://schibsted.com/schibsteds-personvern-og-cookieerklaering/) | — | limited | limited | limited | — |
| [Adobe](https://www.adobe.com/privacy/policy.html) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Atlassian](https://www.atlassian.com/legal/privacy-policy) | security | page-changed | page-changed | page-changed | — |
| [Canva](https://www.canva.com/policies/privacy-policy/) | ads | timeout | timeout | timeout | — |
| [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) | retention | topic only | 4–12 | 4–12 | 4 (retention) |
| [Mozilla](https://www.mozilla.org/en-US/privacy/firefox/) | retention | top 3 | topic only | top 3 | 2 (retention) |
| [Apple](https://www.apple.com/legal/privacy/en-ww/) | — | limited | limited | limited | — |
| [Dropbox](https://www.dropbox.com/terms) | billing | topic only | top 3 | top 3 | 1 (billing) |
| [GitLab](https://about.gitlab.com/privacy/) | retention | no-document | topic only | topic only | — |
| [Reddit](https://redditinc.com/policies/user-agreement) | ai | 4–12 | 4–12 | 4–12 | 4 (ai) |
| [WordPress](https://wordpress.com/tos/) | — | redirect | redirect | redirect | — |
| [Signal](https://signal.org/legal/) | disputes | topic only | topic only | topic only | — |
| [Telegram](https://telegram.org/privacy) | location | topic only | 4–12 | 4–12 | 4 (location) |
| [Proton](https://proton.me/legal/privacy) | ads | 4–12 | top 3 | top 3 | 3 (ads) |
| [DuckDuckGo](https://duckduckgo.com/privacy) | sharing | topic only | top 3 | top 3 | 1 (sharing) |
| [Notion](https://www.notion.com/privacy) | — | HTTP-401 | HTTP-401 | HTTP-401 | — |
| [Zoom](https://www.zoom.com/en/trust/privacy/privacy-statement/) | — | needs review | needs review | needs review | — |
| [Cloudflare](https://www.cloudflare.com/privacypolicy/) | retention | topic only | topic only | topic only | — |
| [Slack](https://slack.com/trust/privacy/privacy-policy) | retention | topic only | top 3 | top 3 | 2 (retention) |
| [Stripe](https://stripe.com/privacy) | sharing | topic only | topic only | topic only | — |
| [Shopify](https://www.shopify.com/legal/privacy) | sharing | label miss | top 3 | top 3 | 1 (sharing) |
| [LinkedIn](https://www.linkedin.com/legal/cookie-policy) | ads | topic only | topic only | topic only | — |
| [StackOverflow](https://stackoverflow.com/legal/terms-of-service/public) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [DigitalOcean](https://www.digitalocean.com/legal/terms-of-service-agreement) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [Vercel](https://vercel.com/legal/terms) | disputes | timeout | timeout | timeout | — |
| [Figma](https://www.figma.com/legal/tos/) | billing | topic only | top 3 | top 3 | 2 (billing) |
| [IKEA](https://www.ikea.com/us/en/customer-service/privacy-policy/) | retention | topic only | top 3 | top 3 | 2 (retention) |
| [BBC](https://www.bbc.com/usingthebbc/cookies/) | — | needs review | needs review | needs review | — |
| [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy) | sharing | topic only | top 3 | top 3 | 1 (sharing) |
| [eBay](https://www.ebay.com/help/policies/member-behavior-policies/user-cookie-notice?id=4267) | — | challenge | challenge | challenge | — |
| [EriksenLabs](https://eriksenlabs.com/eula) | billing | top 3 | top 3 | top 3 | 2 (billing) |
| [NAV](https://www.nav.no/personvern) | — | limited | limited | limited | — |
| [Posten](https://www.posten.no/personvern) | ads | topic only | top 3 | top 3 | 2 (ads) |

## Original text replay

These are the same saved extracts as the [initial report](PUBLIC-POLICIES.md). Every original top-three match survived the correction.

| Public page | Target | Original | First pass | Updated | Updated position |
| --- | --- | --- | --- | --- | --- |
| [Google](https://policies.google.com/privacy?hl=en) | — | timeout | timeout | timeout | — |
| [Microsoft](https://www.microsoft.com/en-us/privacy/privacystatement) | ads | 4–12 | top 3 | top 3 | 2 (ads) |
| [FINN](https://www.finn.no/vilkar/brukervilkar-finn) | rights | label miss | top 3 | top 3 | 2 (rights) |
| [Meta](https://www.facebook.com/privacy/policy/) | — | timeout | timeout | timeout | — |
| [OpenAI](https://openai.com/policies/terms-of-use/) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Spotify](https://www.spotify.com/us/legal/privacy-policy/) | retention | topic only | topic only | topic only | — |
| [Netflix](https://help.netflix.com/legal/termsofuse) | billing | top 3 | top 3 | top 3 | 2 (billing) |
| [Discord](https://discord.com/privacy) | sharing | topic only | top 3 | top 3 | 2 (sharing) |
| [AliExpress](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress201909171350_82407.html) | retention | omitted | omitted | omitted | — |
| [Temu](https://www.temu.com/privacy-and-cookie-policy.html) | choices | topic only | topic only | topic only | — |
| [Amazon](https://www.amazon.com/gp/help/customer/display.html?nodeId=GX7NJQ4ZB8MHFRNJ) | ads | topic only | top 3 | top 3 | 2 (ads) |
| [Vipps](https://vipps.no/juridisk/personvern) | — | timeout | timeout | timeout | — |
| [Telenor](https://www.telenor.no/om/personvern/) | — | limited | limited | limited | — |
| [Schibsted](https://schibsted.com/schibsteds-personvern-og-cookieerklaering/) | — | limited | limited | limited | — |
| [Adobe](https://www.adobe.com/privacy/policy.html) | — | HTTP-403 | HTTP-403 | HTTP-403 | — |
| [Atlassian](https://www.atlassian.com/legal/privacy-policy) | security | label miss | 4–12 | 4–12 | 7 (security) |
| [Canva](https://www.canva.com/policies/privacy-policy/) | ads | topic only | topic only | topic only | — |
| [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) | retention | topic only | 4–12 | 4–12 | 4 (retention) |
| [Mozilla](https://www.mozilla.org/en-US/privacy/firefox/) | retention | top 3 | topic only | top 3 | 2 (retention) |
| [Apple](https://www.apple.com/legal/privacy/en-ww/) | — | limited | limited | limited | — |
| [Dropbox](https://www.dropbox.com/terms) | billing | topic only | top 3 | top 3 | 1 (billing) |
| [GitLab](https://about.gitlab.com/privacy/) | retention | no-document | no-document | no-document | — |
| [Reddit](https://redditinc.com/policies/user-agreement) | ai | 4–12 | 4–12 | 4–12 | 4 (ai) |
| [WordPress](https://wordpress.com/tos/) | — | redirect | redirect | redirect | — |
| [Signal](https://signal.org/legal/) | disputes | topic only | topic only | topic only | — |
| [Telegram](https://telegram.org/privacy) | location | topic only | 4–12 | 4–12 | 4 (location) |
| [Proton](https://proton.me/legal/privacy) | ads | 4–12 | top 3 | top 3 | 3 (ads) |
| [DuckDuckGo](https://duckduckgo.com/privacy) | sharing | topic only | top 3 | top 3 | 1 (sharing) |
| [Notion](https://www.notion.com/privacy) | — | HTTP-401 | HTTP-401 | HTTP-401 | — |
| [Zoom](https://www.zoom.com/en/trust/privacy/privacy-statement/) | — | timeout | timeout | timeout | — |
| [Cloudflare](https://www.cloudflare.com/privacypolicy/) | retention | topic only | topic only | topic only | — |
| [Slack](https://slack.com/trust/privacy/privacy-policy) | retention | topic only | top 3 | top 3 | 2 (retention) |
| [Stripe](https://stripe.com/privacy) | sharing | topic only | topic only | topic only | — |
| [Shopify](https://www.shopify.com/legal/privacy) | sharing | label miss | top 3 | top 3 | 1 (sharing) |
| [LinkedIn](https://www.linkedin.com/legal/cookie-policy) | ads | topic only | topic only | topic only | — |
| [StackOverflow](https://stackoverflow.com/legal/terms-of-service/public) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [DigitalOcean](https://www.digitalocean.com/legal/terms-of-service-agreement) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [Vercel](https://vercel.com/legal/terms) | disputes | top 3 | top 3 | top 3 | 1 (disputes) |
| [Figma](https://www.figma.com/legal/tos/) | billing | topic only | top 3 | top 3 | 2 (billing) |
| [IKEA](https://www.ikea.com/us/en/customer-service/privacy-policy/) | retention | topic only | top 3 | top 3 | 2 (retention) |
| [BBC](https://www.bbc.com/usingthebbc/cookies/) | — | timeout | timeout | timeout | — |
| [Wikimedia](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy) | sharing | topic only | top 3 | top 3 | 1 (sharing) |
| [eBay](https://www.ebay.com/help/policies/member-behavior-policies/user-cookie-notice?id=4267) | — | challenge | challenge | challenge | — |
| [EriksenLabs](https://eriksenlabs.com/eula) | billing | top 3 | top 3 | top 3 | 2 (billing) |
| [NAV](https://www.nav.no/personvern) | — | limited | limited | limited | — |
| [Posten](https://www.posten.no/personvern) | ads | topic only | top 3 | top 3 | 2 (ads) |
