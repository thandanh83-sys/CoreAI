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
    if (!Array.isArray(experiment.components) || experiment.components.length < 1) throw new TypeError("experiment " + experiment.id + " needs component references");
    if (experiment.components.some((id) => typeof id !== "string" || !id.trim())) throw new TypeError("experiment " + experiment.id + " has an invalid component reference");
    if (new Set(experiment.components).size !== experiment.components.length) throw new Error("duplicate component reference in experiment: " + experiment.id);
    const missing = experiment.components.filter((id) => !byId.has(id));
    const disabled = experiment.components.filter((id) => byId.has(id) && byId.get(id).enabled !== true);
    const selected = experiment.components.map((id) => byId.get(id)).filter(Boolean);
    const categories = [...new Set(selected.map((item) => item.category).filter(Boolean))].sort();
    const sourceModules = Array.isArray(experiment.source_modules) ? [...experiment.source_modules] : [];
    const futureAdapters = Array.isArray(experiment.future_adapters) ? [...experiment.future_adapters] : [];
    const gatingReasons = [];
    if (sourceModules.length) gatingReasons.push("source_modules_not_activated");
    if (futureAdapters.length) gatingReasons.push("future_adapters_not_implemented");
    if (experiment.kind === "source_research_to_native") gatingReasons.push("source_research_requires_native_adaptation");
    if (experiment.kind === "blocked_until_enabled") gatingReasons.push("component_or_adapter_not_enabled");
    let status = "READY_FOR_REVIEW";
    if (missing.length) status = "BLOCKED_MISSING_COMPONENT";
    else if (disabled.length) status = "BLOCKED_DISABLED_COMPONENT";
    else if (gatingReasons.length) status = "REFERENCE_OR_ADAPTER_GATED";
    return {
      id:experiment.id,name:experiment.name||experiment.id,status,
      composition_kind:categories.length>1?"cross_layer":"within_layer",
      declared_kind:experiment.kind||"unspecified",component_ids:[...experiment.components],categories,
      missing_component_ids:missing,disabled_component_ids:disabled,source_modules:sourceModules,
      future_adapters:futureAdapters,gating_reasons:gatingReasons,hypothesis:experiment.hypothesis||null,
      collision_points:experiment.collision_points||[],failure_cases:experiment.failure_cases||[],
      metrics:experiment.metrics||[],acceptance:experiment.acceptance||[],promotion_gate:experiment.promotion_gate||null
    };
  });
  return {
    schema_version:1,mode:"PLAN_ONLY_NOT_EXECUTED",source_component_count:components.length,
    experiment_count:experiments.length,
    ready_for_review:experiments.filter(x=>x.status==="READY_FOR_REVIEW").length,
    reference_or_adapter_gated:experiments.filter(x=>x.status==="REFERENCE_OR_ADAPTER_GATED").length,
    blocked:experiments.filter(x=>x.status.startsWith("BLOCKED_")).length,experiments
  };
}
export async function loadAndAnalyze({ rootDirectory=root }={}) {
  const components=JSON.parse(await readFile(resolve(rootDirectory,"CATALOG/discovered-components.json"),"utf8"));
  const matrix=JSON.parse(await readFile(resolve(rootDirectory,"experiments/capability-fusion-lab/matrix.json"),"utf8"));
  return analyzeMatrix({components:components.components,matrix});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const report=await loadAndAnalyze();
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
  if(report.experiments.some(x=>x.status.startsWith("BLOCKED_"))) process.exitCode=1;
}
