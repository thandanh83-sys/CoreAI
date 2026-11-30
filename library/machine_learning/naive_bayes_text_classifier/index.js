/**
 * Multinomial Naive Bayes text classification.
 * Implements a compact, provider-independent count model with Laplace smoothing.
 */
export class NaiveBayesTextClassifier {
  constructor({ alpha = 1, tokenizer = defaultTokenizer, stopWords = [] } = {}) {
    if (!Number.isFinite(alpha) || alpha <= 0) throw new RangeError("alpha must be greater than zero");
    if (typeof tokenizer !== "function") throw new TypeError("tokenizer must be a function");
    if (!Array.isArray(stopWords) || !stopWords.every(word => typeof word === "string")) {
      throw new TypeError("stopWords must be an array of strings");
    }
    this.alpha = alpha;
    this.tokenizer = tokenizer;
    this.stopWords = new Set(stopWords.map(word => word.toLocaleLowerCase()));
    this.classes = [];
    this.classDocumentCounts = new Map();
    this.classTokenCounts = new Map();
    this.classTokenTotals = new Map();
    this.vocabulary = new Set();
    this.fitted = false;
  }

  tokenize(text) {
    if (typeof text !== "string") throw new TypeError("text must be a string");
    const tokens = this.tokenizer(text);
    if (!Array.isArray(tokens) || !tokens.every(token => typeof token === "string")) {
      throw new TypeError("tokenizer must return an array of strings");
    }
    return tokens.map(token => token.toLocaleLowerCase()).filter(token => token && !this.stopWords.has(token));
  }

  fit(texts, labels) {
    if (!Array.isArray(texts) || texts.length === 0 || !texts.every(text => typeof text === "string")) {
      throw new TypeError("texts must be a non-empty array of strings");
    }
    if (!Array.isArray(labels) || labels.length !== texts.length) {
      throw new TypeError("labels must match the number of texts");
    }

    const allowedLabels = labels.every(label =>
      (typeof label === "string" && label.length > 0) ||
      (typeof label === "number" && Number.isFinite(label))
    );
    if (!allowedLabels) throw new TypeError("labels must be non-empty strings or finite numbers");

    this.classes = [...new Set(labels)];
    this.classDocumentCounts = new Map(this.classes.map(label => [label, 0]));
    this.classTokenCounts = new Map(this.classes.map(label => [label, new Map()]));
    this.classTokenTotals = new Map(this.classes.map(label => [label, 0]));
    this.vocabulary = new Set();

    texts.forEach((text, index) => {
      const label = labels[index];
      this.classDocumentCounts.set(label, this.classDocumentCounts.get(label) + 1);
      const counts = this.classTokenCounts.get(label);
      for (const token of this.tokenize(text)) {
        this.vocabulary.add(token);
        counts.set(token, (counts.get(token) || 0) + 1);
        this.classTokenTotals.set(label, this.classTokenTotals.get(label) + 1);
      }
    });

    this.sampleCount = texts.length;
    this.fitted = true;
    return this;
  }

  _jointLogScores(text) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    const tokens = this.tokenize(text);
    const vocabularySize = Math.max(this.vocabulary.size, 1);
    const scores = new Map();

    for (const label of this.classes) {
      const prior = Math.log(this.classDocumentCounts.get(label) / this.sampleCount);
      const counts = this.classTokenCounts.get(label);
      const total = this.classTokenTotals.get(label);
      const denominator = total + this.alpha * vocabularySize;
      let score = prior;
      for (const token of tokens) {
        if (!this.vocabulary.has(token)) continue;
        score += Math.log(((counts.get(token) || 0) + this.alpha) / denominator);
      }
      scores.set(label, score);
    }
    return scores;
  }

  predictProba(text) {
    const scores = this._jointLogScores(text);
    const maximum = Math.max(...scores.values());
    const exponentials = this.classes.map(label => Math.exp(scores.get(label) - maximum));
    const total = exponentials.reduce((sum, value) => sum + value, 0);
    return this.classes.map((label, index) => ({
      label,
      probability: exponentials[index] / total
    })).sort((a, b) => b.probability - a.probability);
  }

  predict(text) {
    return this.predictProba(text)[0]?.label ?? null;
  }

  classify(text) {
    const probabilities = this.predictProba(text);
    return {
      label: probabilities[0]?.label ?? null,
      confidence: probabilities[0]?.probability ?? 0,
      probabilities
    };
  }

  stats() {
    return {
      fitted: this.fitted,
      samples: this.sampleCount || 0,
      classes: [...this.classes],
      vocabularySize: this.vocabulary.size,
      algorithm: "multinomial-naive-bayes"
    };
  }
}

export function defaultTokenizer(text) {
  return text.normalize("NFC").toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

export default NaiveBayesTextClassifier;
