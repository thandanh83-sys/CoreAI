import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function analyzeMatrix({ components, matrix }) {
  if (!Array.isArray(components)) throw new TypeError("components must be an array");
  if (!matrix || !Array.isArray(matrix.experiments)) throw new TypeError("matrix.experiments must be an array");
  const byId = new Map();
  for (const component of components) {
    if (!component || typeof component.id !== "string" || !component.id) continue;
    if (byId.has(component.id)) throw new Error("duplicate component id: " + component.id);
    byId.set(component.id, component);
  }
  const seen = new Set();
  const experiments = matrix.experiments.map((experiment) => {
    if (!experiment || typeof experiment.id !== "string" || !experiment.id) throw new TypeError("each experiment needs an id");
    if (seen.has(experiment.id)) throw new Error("duplicate experiment id: " + experiment.id);
    seen.add(experiment.id);
    if (!Array.isArray(experiment.components) || experiment.components.length === 0) {
      throw new TypeError("experiment " + experiment.id + " needs component references");
    }
    if (new Set(experiment.components).size !== experiment.components.length) {
      throw new Error("duplicate component reference in experiment: " + experiment.id);
    }
    const missing = experiment.components.filter((id) => !byId.has(id));
    const disabled = experiment.components.filter((id) => byId.has(id) && byId.get(id).enabled !== true);
    const selected = experiment.components.map((id) => byId.get(id)).filter(Boolean);
    const categories = [...new Set(selected.map((item) => item.category).filter(Boolean))].sort();
    let status = "READY_FOR_REVIEW";
    if (missing.length) status = "BLOCKED_MISSING_COMPONENT";
    else if (disabled.length) status = "BLOCKED_DISABLED_COMPONENT";
    else if (experiment.kind === "source_research_to_native" || experiment.kind === "blocked_until_enabled") status = "REFERENCE_OR_ADAPTER_GATED";
    return {
      id: experiment.id,
      name: experiment.name,
      status,
      composition_kind: categories.length > 1 ? "cross_layer" : "within_layer",
      component_ids: [...experiment.components],
      categories,
      missing_component_ids: missing,
      disabled_component_ids: disabled,
      source_modules: experiment.source_modules || [],
      future_adapters: experiment.future_adapters || [],
      failure_cases: experiment.failure_cases || [],
      acceptance: experiment.acceptance || [],
      status_note: experiment.status_note || null
    };
  });
  return {
    schema_version: 1,
    mode: "PLAN_ONLY_NOT_EXECUTED",
    source_component_count: components.length,
    experiment_count: experiments.length,
    ready_for_review: experiments.filter((x) => x.status === "READY_FOR_REVIEW").length,
    reference_or_adapter_gated: experiments.filter((x) => x.status === "REFERENCE_OR_ADAPTER_GATED").length,
    blocked: experiments.filter((x) => x.status.startsWith("BLOCKED_")).length,
    experiments
  };
}

export async function loadAndAnalyze({ rootDirectory = root } = {}) {
  const components = JSON.parse(await readFile(resolve(rootDirectory, "CATALOG/discovered-components.json"), "utf8"));
  const matrix = JSON.parse(await readFile(resolve(rootDirectory, "experiments/capability-fusion-lab/matrix.json"), "utf8"));
  return analyzeMatrix({ components: components.components, matrix });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await loadAndAnalyze();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.experiments.some((item) => item.status === "BLOCKED_MISSING_COMPONENT")) process.exitCode = 1;
}
