export const capabilityInfo = Object.freeze({
  id:"coordination", purpose:"Validate tasks and produce a bounded dependency plan; does not execute tasks."
});

export function buildExecutionPlan({ tasks = [], maxTasks = 32 } = {}) {
  if (!Array.isArray(tasks)) throw new TypeError("tasks must be an array");
  if (!Number.isInteger(maxTasks) || maxTasks < 1 || maxTasks > 256) throw new RangeError("maxTasks must be 1..256");
  if (tasks.length > maxTasks) throw new RangeError("task count exceeds maxTasks");
  const byId = new Map();
  for (const task of tasks) {
    if (!task || typeof task !== "object" || Array.isArray(task) || typeof task.id !== "string" || !task.id.trim()) throw new TypeError("every task requires a non-empty id");
    if (byId.has(task.id)) throw new Error("duplicate task id: " + task.id);
    const dependsOn = task.dependsOn ?? [];
    if (!Array.isArray(dependsOn) || dependsOn.some(id => typeof id !== "string")) throw new TypeError("dependsOn must be an array of task ids");
    byId.set(task.id, { id:task.id, dependsOn:[...new Set(dependsOn)] });
  }
  for (const task of byId.values()) for (const dependency of task.dependsOn) {
    if (!byId.has(dependency)) throw new Error("unknown dependency " + dependency + " for task " + task.id);
    if (dependency === task.id) throw new Error("task cannot depend on itself: " + task.id);
  }
  const remaining = new Map([...byId].map(([id, task]) => [id, new Set(task.dependsOn)]));
  const layers = [];
  const completed = new Set();
  while (completed.size < byId.size) {
    const ready = [...remaining.entries()].filter(([id, deps]) => !completed.has(id) && [...deps].every(dep => completed.has(dep))).map(([id]) => id).sort();
    if (!ready.length) throw new Error("task dependency cycle detected");
    layers.push(ready);
    ready.forEach(id => completed.add(id));
  }
  return { ok:true, capability:capabilityInfo.id, taskCount:tasks.length, layers, executionPerformed:false };
}
