import { createHash } from "node:crypto";
import { NaiveBayesTextClassifier } from "../machine_learning/naive_bayes_text_classifier/index.js";
import { KNearestNeighborsClassifier } from "../machine_learning/knn_classifier/index.js";
import { DecisionTreeClassifier } from "../machine_learning/decision_tree_classifier/index.js";
import { KMeansClustering } from "../machine_learning/kmeans_clustering/index.js";
import { CollaborativeFilteringRecommender } from "../machine_learning/collaborative_filtering_recommender/index.js";
import { QLearningAgent } from "../machine_learning/q_learning_agent/index.js";
import { createNativeKnnDecisionTreeEnsemble } from "../machine_learning/probability_averaging_ensemble/index.js";
import { validateGameContent } from "../specialized_ai/game_content_validator/index.js";
import { VietnamesePoetrySurfaceAnalyzer } from "../specialized_ai/vietnamese_poetry_surface_analyzer/index.js";

const MIN_HELD_OUT_CASES = 20;
const MAX_Q_EPISODES = 100000;
const MAX_Q_STEPS_PER_EPISODE = 1000;
const MAX_SILHOUETTE_CASES = 2000;

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

function canonicalize(value, seen = new WeakSet()) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Dataset and artifact values must be finite JSON numbers");
    return value;
  }
  if (typeof value !== "object") throw new TypeError("Dataset and artifact values must be JSON-compatible");
  if (seen.has(value)) throw new TypeError("Circular values are not supported");
  seen.add(value);
  let result;
  if (Array.isArray(value)) result = value.map(item => canonicalize(item, seen));
  else if (value instanceof Map) {
    result = [...value.entries()].map(([key, item]) => [canonicalize(key, seen), canonicalize(item, seen)])
      .sort((left, right) => JSON.stringify(left[0]).localeCompare(JSON.stringify(right[0])));
  } else if (value instanceof Set) {
    result = [...value].map(item => canonicalize(item, seen)).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  } else {
    result = {};
    for (const key of Object.keys(value).sort()) {
      if (typeof value[key] === "undefined") throw new TypeError("Undefined values are not supported");
      result[key] = canonicalize(value[key], seen);
    }
  }
  seen.delete(value);
  return result;
}

function stableStringify(value) {
  return JSON.stringify(canonicalize(value));
}

function sha256(value) {
  return createHash("sha256").update(typeof value === "string" ? value : stableStringify(value)).digest("hex");
}

function assertApprovedDataset(dataset) {
  if (!isRecord(dataset)) throw new TypeError("dataset must be an object");
  if (typeof dataset.id !== "string" || !dataset.id.trim()) throw new TypeError("dataset.id is required");
  if (!isRecord(dataset.provenance) ||
      typeof dataset.provenance.source !== "string" || !dataset.provenance.source.trim() ||
      typeof dataset.provenance.license !== "string" || !dataset.provenance.license.trim()) {
    throw new TypeError("dataset.provenance.source and dataset.provenance.license are required");
  }
  const approval = dataset.approval;
  if (!isRecord(approval) || approval.status !== "approved" ||
      typeof approval.reviewer !== "string" || !approval.reviewer.trim() ||
      typeof approval.approvedAt !== "string" || !Number.isFinite(Date.parse(approval.approvedAt)) ||
      approval.privacyReviewed !== true) {
    throw new Error("Training blocked: dataset approval, reviewer, valid approvedAt and privacyReviewed=true are required");
  }
  const fingerprint = sha256(dataset);
  return {
    fingerprint,
    approval: {
      status: "CALLER_ASSERTED_APPROVED_REQUIRES_EXTERNAL_VERIFICATION",
      reviewer: approval.reviewer.trim(),
      approvedAt: approval.approvedAt,
      privacyReviewed: true,
      source: dataset.provenance.source.trim(),
      license: dataset.provenance.license.trim()
    }
  };
}

function requireArray(value, label, min = 1) {
  if (!Array.isArray(value) || value.length < min) throw new TypeError(label + " must be an array with at least " + min + " entries");
  return value;
}

function assertNoOverlap(trainRows, holdoutRows, label) {
  const train = new Set(trainRows.map(row => sha256(row)));
  const overlap = holdoutRows.filter(row => train.has(sha256(row))).length;
  if (overlap) throw new Error("Data leakage detected: " + overlap + " exact " + label + " records appear in both train and holdout");
}

function majorityLabel(labels) {
  const counts = new Map();
  for (const label of labels) counts.set(label, (counts.get(label) || 0) + 1);
  return [...counts.entries()].sort((left, right) => right[1] - left[1])[0][0];
}

function accuracy(actual, predicted) {
  if (!actual.length || actual.length !== predicted.length) throw new TypeError("Actual and predicted labels must be non-empty and aligned");
  return actual.filter((label, index) => label === predicted[index]).length / actual.length;
}

function macroF1(actual, predicted) {
  if (!actual.length || actual.length !== predicted.length) throw new TypeError("Actual and predicted labels must be non-empty and aligned");
  const labels = [...new Set(actual.concat(predicted))];
  const scores = labels.map(label => {
    let tp = 0, fp = 0, fn = 0;
    actual.forEach((value, index) => {
      if (value === label && predicted[index] === label) tp += 1;
      else if (value !== label && predicted[index] === label) fp += 1;
      else if (value === label && predicted[index] !== label) fn += 1;
    });
    const denominator = 2 * tp + fp + fn;
    return denominator ? (2 * tp) / denominator : 0;
  });
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

function balancedAccuracy(actual, predicted) {
  if (!actual.length || actual.length !== predicted.length) throw new TypeError("Actual and predicted labels must be non-empty and aligned");
  const labels = [...new Set(actual)];
  return labels.reduce((sum, label) => {
    const indexes = actual.map((value, index) => value === label ? index : -1).filter(index => index >= 0);
    const correct = indexes.filter(index => predicted[index] === label).length;
    return sum + correct / indexes.length;
  }, 0) / labels.length;
}

function metricResult(name, candidate, baseline, heldOutCases, minimumScore = null) {
  if (!Number.isFinite(candidate) || !Number.isFinite(baseline)) throw new Error("Evaluation metric and baseline must be finite numbers");
  const improved = candidate > baseline + 1e-12;
  const meetsThreshold = minimumScore === null || candidate >= minimumScore;
  return {
    name,
    candidate,
    baseline,
    improved,
    minimumScore,
    meetsThreshold,
    heldOutCases,
    passed: improved && meetsThreshold
  };
}

function seededRandom(seed) {
  let state = Number.isInteger(seed) ? seed >>> 0 : 42;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function silhouetteScore(features, labels) {
  if (features.length > MAX_SILHOUETTE_CASES) {
    throw new RangeError("Silhouette evaluation is capped at " + MAX_SILHOUETTE_CASES + " holdout rows");
  }
  const clusters = [...new Set(labels)];
  if (clusters.length < 2 || clusters.length >= features.length) {
    throw new Error("Silhouette score requires between 2 and n-1 holdout clusters");
  }
  const byCluster = new Map(clusters.map(cluster => [cluster, []]));
  labels.forEach((cluster, index) => byCluster.get(cluster).push(index));
  const distance = (left, right) => Math.sqrt(left.reduce((sum, value, index) => sum + (value - right[index]) ** 2, 0));
  const scores = features.map((row, index) => {
    const ownCluster = labels[index];
    const ownRows = byCluster.get(ownCluster).filter(other => other !== index);
    const a = ownRows.length ? ownRows.reduce((sum, other) => sum + distance(row, features[other]), 0) / ownRows.length : 0;
    let b = Infinity;
    for (const cluster of clusters) {
      if (cluster === ownCluster) continue;
      const indexes = byCluster.get(cluster);
      const mean = indexes.reduce((sum, other) => sum + distance(row, features[other]), 0) / indexes.length;
      b = Math.min(b, mean);
    }
    const denominator = Math.max(a, b);
    return Number.isFinite(denominator) && denominator > 0 ? (b - a) / denominator : 0;
  });
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

function ndcgAtK(groups, recommendations, relevanceByUser, k) {
  const scores = [];
  for (const userId of groups) {
    const relevant = relevanceByUser.get(userId) || new Set();
    if (!relevant.size) continue;
    const ranked = recommendations(userId).slice(0, k);
    let dcg = 0;
    ranked.forEach((itemId, index) => {
      if (relevant.has(itemId)) dcg += 1 / Math.log2(index + 2);
    });
    const idealCount = Math.min(k, relevant.size);
    let idcg = 0;
    for (let index = 0; index < idealCount; index += 1) idcg += 1 / Math.log2(index + 2);
    scores.push(idcg ? dcg / idcg : 0);
  }
  if (!scores.length) throw new Error("No held-out user has a relevant item available to rank");
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

function modelSnapshot(targetId, model) {
  switch (targetId) {
    case "naive-bayes-text-classifier":
      return {
        alpha: model.alpha,
        classes: model.classes,
        documentCounts: model.classDocumentCounts,
        tokenCounts: model.classTokenCounts,
        tokenTotals: model.classTokenTotals,
        vocabulary: model.vocabulary
      };
    case "knn-classifier":
      return { nNeighbors: model.nNeighbors, metric: model.metric, weights: model.weights, features: model.features, labels: model.labels };
    case "decision-tree-classifier":
      return { tree: model.exportTree() };
    case "kmeans-clustering":
      return { centroids: model.centroids, inertia: model.inertia, iterations: model.iterations, converged: model.converged, seed: model.seed };
    case "collaborative-filtering-recommender":
      return {
        users: [...model.users.entries()].map(([key, user]) => [key, {id:user.id,ratings:user.ratings}]),
        items: model.items, userMeans: model.userMeans, globalMean: model.globalMean
      };
    case "q-learning-agent":
      return model.exportState();
    case "probability-averaging-ensemble":
      return {
        stats: model.stats(),
        estimators: model.estimators.map(entry => ({id:entry.id, weight:entry.weight, model:modelSnapshot(entry.id === "knn" ? "knn-classifier" : "decision-tree-classifier", entry.estimator)}))
      };
    default:
      return null;
  }
}

function buildClassifier(targetId, config) {
  switch (targetId) {
    case "naive-bayes-text-classifier": return new NaiveBayesTextClassifier(config.naiveBayes || {});
    case "knn-classifier": return new KNearestNeighborsClassifier(config.knn || {});
    case "decision-tree-classifier": return new DecisionTreeClassifier(config.decisionTree || {});
    case "probability-averaging-ensemble": return createNativeKnnDecisionTreeEnsemble(config.ensemble || {});
    default: return null;
  }
}

function validateClassificationSplit(train, holdout, textMode) {
  if (textMode) {
    requireArray(train?.texts, "train.texts");
    requireArray(train?.labels, "train.labels");
    requireArray(holdout?.texts, "holdout.texts", MIN_HELD_OUT_CASES);
    requireArray(holdout?.labels, "holdout.labels", MIN_HELD_OUT_CASES);
    if (train.texts.length !== train.labels.length || holdout.texts.length !== holdout.labels.length) {
      throw new TypeError("texts and labels must have matching lengths in both splits");
    }
    assertNoOverlap(train.texts, holdout.texts, "text");
  } else {
    requireArray(train?.features, "train.features");
    requireArray(train?.labels, "train.labels");
    requireArray(holdout?.features, "holdout.features", MIN_HELD_OUT_CASES);
    requireArray(holdout?.labels, "holdout.labels", MIN_HELD_OUT_CASES);
    if (train.features.length !== train.labels.length || holdout.features.length !== holdout.labels.length) {
      throw new TypeError("features and labels must have matching lengths in both splits");
    }
    assertNoOverlap(train.features, holdout.features, "feature");
  }
}

async function runClassification(targetId, dataset, config) {
  const textMode = targetId === "naive-bayes-text-classifier";
  const train = dataset.train;
  const holdout = dataset.holdout;
  validateClassificationSplit(train, holdout, textMode);
  const model = buildClassifier(targetId, config);
  if (!model) throw new Error("No classifier is registered for " + targetId);
  if (textMode) model.fit(train.texts, train.labels);
  else model.fit(train.features, train.labels);
  const predicted = textMode ? holdout.texts.map(text => model.predict(text)) : holdout.features.map(row => model.predict(row));
  const actual = holdout.labels;
  const metricName = targetId === "knn-classifier" ? "balanced_accuracy" : "macro_f1";
  const candidate = metricName === "balanced_accuracy" ? balancedAccuracy(actual, predicted) : macroF1(actual, predicted);
  const majority = majorityLabel(train.labels);
  const baselinePredicted = actual.map(() => majority);
  const baseline = metricName === "balanced_accuracy" ? balancedAccuracy(actual, baselinePredicted) : macroF1(actual, baselinePredicted);
  const minimum = targetId === "knn-classifier" ? 0.8 : 0.8;
  const metric = metricResult(metricName, candidate, baseline, actual.length, minimum);
  return { model, metric, trainCases:train.labels.length, heldOutCases:actual.length, artifact:modelSnapshot(targetId, model) };
}

async function runKMeans(dataset, config) {
  requireArray(dataset.train?.features, "train.features");
  requireArray(dataset.holdout?.features, "holdout.features", MIN_HELD_OUT_CASES);
  assertNoOverlap(dataset.train.features, dataset.holdout.features, "feature");
  const nClusters = config.kmeans?.nClusters ?? 2;
  const model = new KMeansClustering(config.kmeans || {});
  model.fit(dataset.train.features);
  const assignments = model.predict(dataset.holdout.features);
  const candidate = silhouetteScore(dataset.holdout.features, assignments);
  const random = seededRandom(config.seed ?? 42);
  const randomLabels = dataset.holdout.features.map(() => Math.floor(random() * nClusters));
  let baseline;
  try { baseline = silhouetteScore(dataset.holdout.features, randomLabels); }
  catch { baseline = 0; }
  const metric = metricResult("silhouette_score", candidate, baseline, dataset.holdout.features.length, 0.25);
  return { model, metric, trainCases:dataset.train.features.length, heldOutCases:dataset.holdout.features.length, artifact:modelSnapshot("kmeans-clustering", model) };
}

async function runCollaborativeFiltering(dataset, config) {
  const trainRatings = requireArray(dataset.train?.ratings, "train.ratings");
  const heldOutRatings = requireArray(dataset.holdout?.ratings, "holdout.ratings", MIN_HELD_OUT_CASES);
  assertNoOverlap(
    trainRatings.map(item => [item.userId, item.itemId]),
    heldOutRatings.map(item => [item.userId, item.itemId]),
    "user/item rating pair"
  );
  const model = new CollaborativeFilteringRecommender(config.collaborativeFiltering || {});
  model.fit(trainRatings);
  const threshold = Number.isFinite(config.positiveRatingThreshold) ? config.positiveRatingThreshold : 4;
  const k = Number.isInteger(config.recommendationK) && config.recommendationK > 0 ? config.recommendationK : 10;
  const relevant = new Map();
  for (const rating of heldOutRatings) {
    if (!Number.isFinite(rating.rating) || rating.rating < threshold) continue;
    if (!relevant.has(rating.userId)) relevant.set(rating.userId, new Set());
    relevant.get(rating.userId).add(rating.itemId);
  }
  const users = [...new Set(heldOutRatings.map(item => item.userId))];
  const modelRank = userId => model.recommend(userId, {limit:model.items.size}).map(item => item.itemId);
  const popularity = new Map();
  for (const rating of trainRatings) {
    const current = popularity.get(rating.itemId) || {sum:0,count:0};
    current.sum += rating.rating; current.count += 1; popularity.set(rating.itemId,current);
  }
  const popularityRank = userId => {
    const known = new Set(trainRatings.filter(item => item.userId === userId).map(item => item.itemId));
    return [...popularity.entries()].filter(([itemId])=>!known.has(itemId))
      .sort((left,right)=>(right[1].sum/right[1].count)-(left[1].sum/left[1].count))
      .map(([itemId])=>itemId);
  };
  const candidate = ndcgAtK(users, modelRank, relevant, k);
  const baseline = ndcgAtK(users, popularityRank, relevant, k);
  const relevantUsers = [...relevant.values()].filter(items=>items.size>0).length;
  const metric = metricResult("ndcg_at_k", candidate, baseline, heldOutRatings.length, 0.5);
  if (relevantUsers < 2) throw new Error("Collaborative-filtering holdout needs positive items for at least two users");
  return { model, metric, trainCases:trainRatings.length, heldOutCases:heldOutRatings.length, relevantUsers, artifact:modelSnapshot("collaborative-filtering-recommender", model) };
}

function normalizeState(value) {
  return isRecord(value) && own(value, "state") ? value.state : value;
}

async function runEpisode(environmentFactory, phase, seed, agent, {explore, maxSteps, update}) {
  const environment = await environmentFactory({phase, seed});
  if (!isRecord(environment) || environment.simulation !== true ||
      typeof environment.reset !== "function" || typeof environment.step !== "function") {
    throw new TypeError("Q-learning requires an explicit simulation environment with reset() and step(); physical actuators are not supported");
  }
  let state = normalizeState(await environment.reset({seed, phase}));
  let totalReward = 0;
  let finished = false;
  let steps = 0;
  for (; steps < maxSteps && !finished; steps += 1) {
    const action = agent.chooseAction(state, {explore});
    const transition = await environment.step(action);
    if (!isRecord(transition) || !Number.isFinite(transition.reward) || !own(transition, "nextState")) {
      throw new TypeError("Simulation step must return {nextState, reward, terminated?, truncated?}");
    }
    const nextState = transition.nextState;
    const terminated = transition.terminated === true || transition.truncated === true;
    if (update) agent.update({state, action, reward:transition.reward, nextState, terminated});
    totalReward += transition.reward;
    state = nextState;
    finished = terminated;
  }
  if (!finished && steps >= maxSteps) throw new Error("Simulation episode exceeded maxSteps without terminating or truncating");
  return {return:totalReward, steps};
}

async function runQLearning(dataset, config, environmentFactory) {
  if (typeof environmentFactory !== "function") throw new TypeError("environmentFactory is required for Q-learning");
  const trainSeeds = requireArray(dataset.train?.seeds, "train.seeds");
  const holdoutSeeds = requireArray(dataset.holdout?.seeds, "holdout.seeds", MIN_HELD_OUT_CASES);
  const actions = requireArray(dataset.actions, "dataset.actions").map(String);
  const episodes = config.episodes ?? trainSeeds.length;
  const maxSteps = config.maxStepsPerEpisode ?? 100;
  if (!Number.isInteger(episodes) || episodes < 1 || episodes > MAX_Q_EPISODES) throw new RangeError("episodes must be 1.." + MAX_Q_EPISODES);
  if (!Number.isInteger(maxSteps) || maxSteps < 1 || maxSteps > MAX_Q_STEPS_PER_EPISODE) throw new RangeError("maxStepsPerEpisode must be 1.." + MAX_Q_STEPS_PER_EPISODE);
  const agent = new QLearningAgent({actions, ...(config.qLearning || {})});
  const trainReturns = [];
  for (let episode = 0; episode < episodes; episode += 1) {
    const seed = trainSeeds[episode % trainSeeds.length];
    const result = await runEpisode(environmentFactory, "train", seed, agent, {explore:true,maxSteps,update:true});
    trainReturns.push(result.return);
    agent.endEpisode();
  }
  const evaluationReturns = [];
  const randomReturns = [];
  const random = seededRandom(config.seed ?? 42);
  const randomAgent = { chooseAction:() => actions[Math.floor(random() * actions.length)] };
  for (let index = 0; index < holdoutSeeds.length; index += 1) {
    const seed = holdoutSeeds[index];
    evaluationReturns.push((await runEpisode(environmentFactory, "evaluation", seed, agent, {explore:false,maxSteps,update:false})).return);
    randomReturns.push((await runEpisode(environmentFactory, "baseline", seed, randomAgent, {explore:false,maxSteps,update:false})).return);
  }
  const mean = values => values.reduce((sum,value)=>sum+value,0)/values.length;
  const candidate = mean(evaluationReturns);
  const baseline = mean(randomReturns);
  const metric = metricResult("mean_episode_return", candidate, baseline, evaluationReturns.length, null);
  return {
    model:agent, metric, trainCases:episodes, heldOutCases:evaluationReturns.length,
    trainingMeanReturn:mean(trainReturns),
    evaluationReturns, baselineReturns:randomReturns,
    artifact:modelSnapshot("q-learning-agent", agent)
  };
}

function runGameValidator(dataset) {
  const cases = requireArray(dataset.holdout?.cases, "holdout.cases", MIN_HELD_OUT_CASES);
  let passed = 0;
  for (const [index, item] of cases.entries()) {
    if (!isRecord(item) || !Array.isArray(item.expectedErrors) ||
        typeof item.kind !== "string" || typeof item.entityId !== "string") {
      throw new TypeError("Each game-content case needs kind, entityId, value and expectedErrors");
    }
    const actual = validateGameContent(item.kind, item.entityId, item.value, item.options || {});
    if (stableStringify(actual) === stableStringify(item.expectedErrors)) passed += 1;
    else if (item.strict !== false) {
      throw new Error("Game-content regression mismatch at case " + index);
    }
  }
  const candidate = passed / cases.length;
  const baseline = dataset.baselineMetrics?.fixture_pass_rate;
  if (!Number.isFinite(baseline)) throw new TypeError("baselineMetrics.fixture_pass_rate is required for deterministic regression targets");
  return {
    model:null,
    metric:metricResult("fixture_pass_rate", candidate, baseline, cases.length, 0.98),
    trainCases:0, heldOutCases:cases.length, artifact:null
  };
}

function runPoetryAnalyzer(dataset) {
  const cases = requireArray(dataset.holdout?.cases, "holdout.cases", MIN_HELD_OUT_CASES);
  let passed = 0;
  for (const [index, item] of cases.entries()) {
    if (!isRecord(item) || typeof item.text !== "string" || !isRecord(item.expected)) {
      throw new TypeError("Each poetry case needs text and expected output fields");
    }
    const actual = VietnamesePoetrySurfaceAnalyzer.analyze(item.text, item.options || {});
    const expected = item.expected;
    const checks = [];
    if (own(expected, "valid")) checks.push(actual.valid === expected.valid);
    if (own(expected, "coreLine")) checks.push(actual.coreLine === expected.coreLine);
    if (own(expected, "prosody")) checks.push(stableStringify(actual.prosody) === stableStringify(expected.prosody));
    if (own(expected, "lineEndings")) checks.push(stableStringify(actual.lineEndings) === stableStringify(expected.lineEndings));
    if (!checks.length) throw new TypeError("Poetry expected output must specify at least one asserted field");
    if (checks.every(Boolean)) passed += 1;
    else if (item.strict !== false) throw new Error("Poetry regression mismatch at case " + index);
  }
  const candidate = passed / cases.length;
  const baseline = dataset.baselineMetrics?.fixture_pass_rate;
  if (!Number.isFinite(baseline)) throw new TypeError("baselineMetrics.fixture_pass_rate is required for deterministic regression targets");
  return {
    model:null,
    metric:metricResult("fixture_pass_rate", candidate, baseline, cases.length, 0.98),
    trainCases:0, heldOutCases:cases.length, artifact:null
  };
}

const SUPPORTED_TARGETS = Object.freeze([
  "naive-bayes-text-classifier",
  "knn-classifier",
  "decision-tree-classifier",
  "kmeans-clustering",
  "collaborative-filtering-recommender",
  "q-learning-agent",
  "probability-averaging-ensemble",
  "game-content-validator",
  "vietnamese-poetry-surface-analyzer"
]);

export class NonGenerativeTrainingExecutionSystem {
  constructor({clock = () => new Date()} = {}) {
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    this.clock = clock;
  }

  listSupportedTargets() {
    return [...SUPPORTED_TARGETS];
  }

  async run({targetId, dataset, config = {}, environmentFactory = null, includeArtifactSnapshot = false} = {}) {
    const normalizedId = typeof targetId === "string" ? targetId.replace(/^ai_system:/, "") : "";
    if (!SUPPORTED_TARGETS.includes(normalizedId)) {
      return {ok:false,status:"TRAINING_TARGET_NOT_SUPPORTED_BY_ALGORITHMIC_RUNNER",targetId:targetId || null,
        note:"Agent/Bot/Expert competency evaluation uses its own runtime and human-reviewed checkpoint; this runner executes the nine registered deterministic/ML algorithms."};
    }
    if (!isRecord(config)) throw new TypeError("config must be an object");
    if (typeof includeArtifactSnapshot !== "boolean") throw new TypeError("includeArtifactSnapshot must be boolean");
    const data = assertApprovedDataset(dataset);
    let result;
    switch (normalizedId) {
      case "naive-bayes-text-classifier":
      case "knn-classifier":
      case "decision-tree-classifier":
      case "probability-averaging-ensemble":
        result = await runClassification(normalizedId, dataset, config);
        break;
      case "kmeans-clustering":
        result = await runKMeans(dataset, config);
        break;
      case "collaborative-filtering-recommender":
        result = await runCollaborativeFiltering(dataset, config);
        break;
      case "q-learning-agent":
        result = await runQLearning(dataset, config, environmentFactory);
        break;
      case "game-content-validator":
        result = runGameValidator(dataset);
        break;
      case "vietnamese-poetry-surface-analyzer":
        result = runPoetryAnalyzer(dataset);
        break;
    }
    const artifactFingerprint = result.artifact === null ? null : sha256(result.artifact);
    const now = this.clock();
    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new TypeError("clock must return a valid Date");
    const passed = result.metric.passed;
    return {
      ok:true,
      targetId:"ai_system:" + normalizedId,
      runId:sha256({targetId:normalizedId,datasetFingerprint:data.fingerprint,at:now.toISOString(),config}).slice(0,24),
      status:passed ? "EVALUATION_PASSED_PENDING_HUMAN_REVIEW" : "TRAINING_EXECUTED_EVALUATION_NOT_PASSED",
      executionType:normalizedId==="game-content-validator"||normalizedId==="vietnamese-poetry-surface-analyzer"
        ? "DETERMINISTIC_REGRESSION_EVALUATION"
        : normalizedId==="q-learning-agent" ? "TABULAR_Q_LEARNING_SIMULATION" : "LOCAL_MODEL_FIT_AND_HELD_OUT_EVALUATION",
      trainingPerformed:normalizedId!=="game-content-validator"&&normalizedId!=="vietnamese-poetry-surface-analyzer",
      approval:data.approval,
      approvalIndependentlyVerified:false,
      datasetId:dataset.id,
      datasetFingerprint:data.fingerprint,
      config:canonicalize(config),
      trainCases:result.trainCases,
      heldOutCases:result.heldOutCases,
      ...(Number.isSafeInteger(result.relevantUsers) ? {relevantUsers:result.relevantUsers} : {}),
      metric:result.metric,
      artifactFingerprint,
      artifactKind:normalizedId==="q-learning-agent"?"q_table_state":
        normalizedId==="game-content-validator"||normalizedId==="vietnamese-poetry-surface-analyzer"?"deterministic_code_no_model_artifact":"model_parameters",
      artifactPersisted:false,
      ...(includeArtifactSnapshot && result.artifact !== null ? {artifactSnapshot:result.artifact,artifactSnapshotIncluded:true} : {artifactSnapshotIncluded:false}),
      humanReviewRequired:true,
      automaticPromotion:false,
      modelWeightsModified: false,
      note:normalizedId==="q-learning-agent"
        ? "Only a tabular Q-table was updated in an explicitly marked simulation; no neural model weights or physical device were changed."
        : normalizedId==="game-content-validator"||normalizedId==="vietnamese-poetry-surface-analyzer"
          ? "This deterministic module was regression-evaluated; no model training or weight update applies."
          : "The model was fitted in memory and evaluated on a held-out split. Persisting artifacts and promotion require separate review and storage approval."
    };
  }
}

export const defaultNonGenerativeTrainingExecution = new NonGenerativeTrainingExecutionSystem();
