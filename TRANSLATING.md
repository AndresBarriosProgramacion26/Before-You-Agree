# Translate Before You Agree

A GitHub account and browser are enough to suggest a change. Start with one screen or a single correction. English is the fallback for missing messages.

[Language progress](docs/LANGUAGES.md) · [English source](extension/_locales/en/messages.json) · [Norwegian Bokmål](extension/_locales/nb/messages.json) · [Discuss a language](https://github.com/rolfe099-sketch/Before-You-Agree/discussions)

## Edit an existing language

1. Open a catalog above. Select the pencil to edit. GitHub can create your fork.
2. Find the message key using the English file. Look at its description and the [screenshots](README.md) for context.
3. Translate only the value of `message`. Keep the key, punctuation needed by JSON, product names and numbered placeholders. Use ordinary text. No HTML, executable code, links, personal data or credentials.
4. Choose **Commit changes**, create a branch, then **Propose changes** and open a pull request. Include the language, what you changed and any wording you want checked. A partial translation is welcome.
5. Check the Actions summary for invalid JSON, missing values, placeholder problems and coverage. Maintainers handle packaging and screenshots. Please flag any machine assistance and have a fluent speaker verify permissions, negations and choices.

## Start a language

[Create a catalog](https://github.com/rolfe099-sketch/Before-You-Agree/new/main/extension/_locales) named, for example, `fr/messages.json`. Use a locale supported by [Chrome](https://developer.chrome.com/docs/extensions/reference/api/i18n) and [Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Internationalization). The build maps Bokmål from `nb` to Chrome’s `no`. Check for work in progress in Discussions first.

A small French contribution could begin with this complete file.

```json
{
  "saveCopy": { "message": "Enregistrer une copie" },
  "accessScope": { "message": "Toutes les pages sur $1" }
}
```

Here `$1` is the displayed site. Keep numbers intact even if you reorder them. Omit untranslated keys. A blank value fails checks. Translate the website permission accurately, including its breadth. Do not soften a warning or imply that the extension has verified a site’s conduct.

## Interface and analysis

Messages describe our interface and findings. Original quotations remain in the source language. Matching a different language requires separate [analysis rules](extension/engine.js) and fictional test cases, including negations and unrelated content. Never infer consent from a missing phrase. Avoid pasting real agreements into translation services.

## For maintainers

Run `python scripts/locales.py --write` to regenerate the public progress table. Review the PR summary and check the screen in that browser locale, including long labels and placeholders. Request fluent review where needed. Keep each translation in its own PR when possible. Credit the contributor by their chosen public handle with consent. Contributions use [MPL 2.0](LICENSE).

GitHub is the canonical translation source. An optional Weblate project can use WebExtension JSON with the file mask `extension/_locales/*/messages.json` and English as the base. Send proposed changes through reviewed pull requests. Do not grant direct writes to the default branch.
