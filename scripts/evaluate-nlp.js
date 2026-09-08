import { analyzeCheckinText } from '../server/services/textAnalysisEngine.js';

const DATASET_BASE_URL = 'https://raw.githubusercontent.com/cardiffnlp/tweeteval/main/datasets/emotion';
const NEGATIVE_LABELS = new Set(['anger', 'sadness']);
const LABEL_URL = `${DATASET_BASE_URL}/mapping.txt`;
const TEXT_URL = `${DATASET_BASE_URL}/test_text.txt`;
const GOLD_URL = `${DATASET_BASE_URL}/test_labels.txt`;

const fetchText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Unable to download ${url}: HTTP ${response.status}`);
  return response.text();
};

const lines = (content) => content.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
const binaryTarget = (label) => NEGATIVE_LABELS.has(label) ? 'NEGATIVE' : 'NON_NEGATIVE';
const binaryPrediction = (signal) => ['MILD_CONCERN_SIGNAL', 'ELEVATED_CONCERN_SIGNAL'].includes(signal) ? 'NEGATIVE' : 'NON_NEGATIVE';

const increment = (table, actual, predicted) => {
  table[actual][predicted] += 1;
};

const metric = (table, label) => {
  const truePositive = table[label][label];
  const falsePositive = table[label === 'NEGATIVE' ? 'NON_NEGATIVE' : 'NEGATIVE'][label];
  const falseNegative = table[label][label === 'NEGATIVE' ? 'NON_NEGATIVE' : 'NEGATIVE'];
  const precision = truePositive + falsePositive === 0 ? 0 : truePositive / (truePositive + falsePositive);
  const recall = truePositive + falseNegative === 0 ? 0 : truePositive / (truePositive + falseNegative);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { precision, recall, f1 };
};

const main = async () => {
  const [mappingContent, textContent, goldContent] = await Promise.all([
    fetchText(LABEL_URL),
    fetchText(TEXT_URL),
    fetchText(GOLD_URL)
  ]);
  const labels = Object.fromEntries(lines(mappingContent).map((line) => {
    const [id, label] = line.split(/\s+/);
    return [id, label];
  }));
  const texts = lines(textContent);
  const goldIds = lines(goldContent);
  if (texts.length !== goldIds.length) throw new Error(`Dataset length mismatch: ${texts.length} texts, ${goldIds.length} labels.`);

  const confusionMatrix = {
    NEGATIVE: { NEGATIVE: 0, NON_NEGATIVE: 0 },
    NON_NEGATIVE: { NEGATIVE: 0, NON_NEGATIVE: 0 }
  };
  const signalCounts = {};
  let evaluated = 0;

  texts.forEach((text, index) => {
    const label = labels[goldIds[index]];
    if (!label) throw new Error(`Unknown dataset label id: ${goldIds[index]}`);
    const actual = binaryTarget(label);
    const result = analyzeCheckinText(text);
    const predicted = binaryPrediction(result.sentiment_signal);
    increment(confusionMatrix, actual, predicted);
    signalCounts[result.sentiment_signal] = (signalCounts[result.sentiment_signal] || 0) + 1;
    evaluated += 1;
  });

  const negative = metric(confusionMatrix, 'NEGATIVE');
  const nonNegative = metric(confusionMatrix, 'NON_NEGATIVE');
  const correct = confusionMatrix.NEGATIVE.NEGATIVE + confusionMatrix.NON_NEGATIVE.NON_NEGATIVE;
  const accuracy = evaluated === 0 ? 0 : correct / evaluated;
  const macroF1 = (negative.f1 + nonNegative.f1) / 2;

  console.log(JSON.stringify({
    dataset: 'TweetEval emotion test split',
    source: DATASET_BASE_URL,
    mapping: {
      negative_dataset_labels: [...NEGATIVE_LABELS],
      non_negative_dataset_labels: ['joy', 'optimism'],
      predicted_negative_signals: ['MILD_CONCERN_SIGNAL', 'ELEVATED_CONCERN_SIGNAL'],
      predicted_non_negative_signals: ['NO_TEXT_SIGNAL', 'NEUTRAL_TEXT_SIGNAL', 'SUPPORT_RELATED_SIGNAL']
    },
    evaluated_examples: evaluated,
    class_counts: {
      NEGATIVE: confusionMatrix.NEGATIVE.NEGATIVE + confusionMatrix.NEGATIVE.NON_NEGATIVE,
      NON_NEGATIVE: confusionMatrix.NON_NEGATIVE.NEGATIVE + confusionMatrix.NON_NEGATIVE.NON_NEGATIVE
    },
    signal_counts: signalCounts,
    metrics: { accuracy, macro_f1: macroF1, NEGATIVE: negative, NON_NEGATIVE: nonNegative },
    confusion_matrix: confusionMatrix,
    interpretation: 'These are polarity-proxy metrics on emotion-labelled tweets, not clinical distress metrics.'
  }, null, 2));
};

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});