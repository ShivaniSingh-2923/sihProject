# SafeHaven NLP Validation

## Purpose

SafeHaven analyzes voluntary textual check-in notes for distress-related linguistic and emotional signals. The output is one decision-support input to the existing DDI pipeline. It is not a diagnosis, a truth assessment, or an emergency decision.

**SafeHaven does not determine whether a victim's statement or allegation is truthful. The NLP component extracts distress-related linguistic signals from voluntary textual check-ins.**

The longitudinal responsibilities remain separate:

- NLP: what emotional or distress-related linguistic signals appear in this text?
- DDI: what is the current distress state using available signals?
- Trend: is the distress state improving or worsening?
- Velocity: how quickly is it changing?
- Journey: what stage or context is recorded?
- Attention Priority: how much human attention should the case receive?

## Dataset

The reproducible evaluation uses the public [TweetEval emotion task](https://github.com/cardiffnlp/tweeteval/tree/main/datasets/emotion), based on the SemEval-2018 Affect in Tweets emotion-recognition task.

- Source files: [test_text.txt](https://raw.githubusercontent.com/cardiffnlp/tweeteval/main/datasets/emotion/test_text.txt), [test_labels.txt](https://raw.githubusercontent.com/cardiffnlp/tweeteval/main/datasets/emotion/test_labels.txt), and [mapping.txt](https://raw.githubusercontent.com/cardiffnlp/tweeteval/main/datasets/emotion/mapping.txt)
- Source repository: [cardiffnlp/tweeteval](https://github.com/cardiffnlp/tweeteval)
- Task labels: `anger`, `joy`, `optimism`, and `sadness`
- The labels describe emotion expressed in tweets. They do not mean clinical distress, mental-health status, safety risk, trauma exposure, or a diagnosis.
- The test split is downloaded at evaluation time; no dataset is committed to this repository.

This dataset is relevant because it contains human-labelled negative and positive emotional language. It can legitimately evaluate a limited polarity proxy of the current AFINN approach. It cannot validate SafeHaven's full distress-monitoring claim.

### Limitations

Tweets differ from private victim check-ins in length, context, language, platform conventions, demographics, and subject matter. The dataset is not clinical, not longitudinal, and does not represent victims of atrocities. The binary mapping used here is an evaluation convenience, not a clinical label:

- `anger` and `sadness` -> `NEGATIVE`
- `joy` and `optimism` -> `NON_NEGATIVE`

## Current NLP method

The runtime implementation is [textAnalysisEngine.js](../server/services/textAnalysisEngine.js). It uses `Sentiment@5.0.2`, an in-process AFINN lexical sentiment analyzer. It processes the note into a token-level sentiment score and comparative score, then maps those signals to the existing categories:

- negative score below the configured mild threshold -> `MILD_CONCERN_SIGNAL`
- strong negative score -> `ELEVATED_CONCERN_SIGNAL`
- positive or improving polarity -> `NEUTRAL_TEXT_SIGNAL` with positive evidence
- zero/ambiguous polarity -> `NO_TEXT_SIGNAL`
- empty or very short text -> `NO_TEXT_SIGNAL`

The analyzer also returns bounded confidence, positive/negative direction evidence, and a limited list of negative terms for explainability. Raw note text is not added to the analysis result.

## Reproducible evaluation

Run from the project root:

```text
npm run evaluate:nlp
```

The script downloads the fixed TweetEval emotion test files, trims line endings, passes each text through the production `analyzeCheckinText()` function, maps the result to binary `NEGATIVE` or `NON_NEGATIVE`, and reports actual accuracy, class-wise precision/recall/F1, macro F1, signal counts, and a confusion matrix.

The mapping is deliberately narrow:

```text
Dataset anger/sadness -> NEGATIVE
Dataset joy/optimism -> NON_NEGATIVE
MILD/ELEVATED concern -> predicted NEGATIVE
NO_TEXT/NEUTRAL/SUPPORT -> predicted NON_NEGATIVE
```

The reported values are polarity-proxy metrics only. They must not be described as clinical distress accuracy, sensitivity, specificity, or validation.

### Actual evaluation run

Command: `npm run evaluate:nlp`

Run date: 2026-09-08

- Evaluated examples: 1,421
- Actual label counts: `NEGATIVE` 940, `NON_NEGATIVE` 481
- Accuracy: **0.7565**
- Macro F1: **0.7452**
- `NEGATIVE` precision: **0.8808**
- `NEGATIVE` recall: **0.7309**
- `NEGATIVE` F1: **0.7988**
- `NON_NEGATIVE` precision: **0.6053**
- `NON_NEGATIVE` recall: **0.8067**
- `NON_NEGATIVE` F1: **0.6916**

Confusion matrix, rows are dataset labels and columns are analyzer predictions:

| | Predicted `NEGATIVE` | Predicted `NON_NEGATIVE` |
| --- | ---: | ---: |
| Actual `NEGATIVE` | 687 | 253 |
| Actual `NON_NEGATIVE` | 93 | 388 |

These values are reproducible output from the current AFINN implementation on the TweetEval emotion test split. They measure agreement with the declared binary emotion-polarity mapping only. They do not establish that the system detects clinical distress, risk, trauma, or safety conditions.

## Threshold and calibration methodology

The current thresholds were not fitted on TweetEval and are not presented as clinically calibrated. They are the existing runtime thresholds chosen to preserve the check-in/DDI contract. No historical records are reprocessed and no second scoring system is introduced.

A defensible future calibration would require a separate, consented, domain-relevant validation set with expert-defined operational labels, a frozen holdout set, preregistered thresholds, subgroup analysis, and evaluation of calibration and false-negative cost. TweetEval cannot provide those labels.

## Example outputs

For an input such as `I feel terrified and overwhelmed today`, the component can return a negative signal such as:

```json
{
  "analysis_version": "v2-nlp-afinn",
  "sentiment_signal": "MILD_CONCERN_SIGNAL",
  "emotion_context_signals": ["NEGATIVE_EMOTIONAL_LANGUAGE"],
  "concern_indicators": ["NEGATIVE_SENTIMENT_TERMS:terrified,overwhelmed"],
  "explanation": "The NLP model detected a mild negative emotional signal that may benefit from human review.",
  "source_text_present": true,
  "confidence": 0.4
}
```

For empty, very short, or ambiguous text, the component returns `NO_TEXT_SIGNAL` rather than forcing a distress category.

## Limitations, bias, and privacy

- AFINN is a lexicon-based polarity method; it does not understand context reliably, including negation, sarcasm, code-switching, or culturally specific expression.
- TweetEval is a Twitter dataset and creates domain shift from SafeHaven check-ins.
- The dataset and lexicon may encode English-language, platform, demographic, and annotator biases.
- No clinical validation, dataset-based distress validation, or subgroup fairness evaluation has been performed.
- A negative linguistic signal may reflect ordinary sadness, anger, quoted text, or another context unrelated to current distress.
- Check-in notes are sensitive. The current implementation processes them on the backend and stores the existing note and analysis under the existing application behavior. Access control, retention, encryption, consent, and deployment data-governance review remain necessary.
- The component does not determine whether an account holder is telling the truth, whether an allegation occurred, or whether an emergency exists.
- It does not diagnose depression, PTSD, anxiety, or any other condition.
- It does not automatically contact, treat, or intervene. Human review remains necessary.

## Validation status

The evaluation command is the source of the actual metrics. Metrics should be copied into a report only from a completed run in the target environment; no metric is fabricated or claimed here. The repository's focused analyzer tests, full backend tests, check-in API path, DDI path, and production build should be run alongside the evaluation command after changes.