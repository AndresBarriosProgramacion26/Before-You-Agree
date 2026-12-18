# Synthetic accuracy checks

English and Bokmål inputs, English interface. These are correlated, developer-authored examples. A pass checks the expectation in [cases.js](../tests/accuracy/cases.js). It does not measure accuracy on unseen policies or certify a legal interpretation.

| Family | Passed | Cases |
| --- | ---: | ---: |
| meaning | 24 | 24 |
| qualification | 24 | 24 |
| context | 18 | 18 |
| deadline | 30 | 30 |
| duration | 18 | 18 |
| different subject | 18 | 18 |
| notice | 18 | 18 |
| notice exact | 18 | 18 |
| two changes | 18 | 18 |
| price | 12 | 12 |
| plain wording | 10 | 10 |
| billing wording | 20 | 20 |
| Bokmål | 15 | 15 |
| unrelated | 24 | 24 |
| cookies | 10 | 10 |
| **Total** | **277** | **277** |

## Known failures

No outstanding failures in this synthetic set. See the [public policy study](PUBLIC-POLICIES.md) for real-world limitations.

## Method

Run **node tests/accuracy/run.js** from the repository root. Add --write to update this report. The required test job checks the report and the individual [known failures](../tests/accuracy/known-failures.json). Diagnose changes case by case. Remove resolved failures and add a regression test. Explain any new exception in review.

Highlights must include the expected detail in the same finding and quote text from the input. Unrelated examples should produce no matches. Cookie cases check one button label at a time. Comparison cases check the set of change labels. Notice cases distinguish exact wording from a number attached to another record type. See the unit tests for source pairing and ambiguous wording.

Counts include repeated sentence patterns with different subjects, actors, prices and durations. Cases used to design rules are regression tests. Independent review, unseen documents, extraction, browser interaction and real-world precision and recall require separate evaluation.
