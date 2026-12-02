# OpenMind Full-System Virtual Simulation Lab

## Purpose

This lab runs a repeatable, deterministic **virtual contract simulation** across the complete registered non-generative AI competency registry. It is intended to stress orchestration, task handoffs, evidence contracts, output structure, error isolation and reconciliation.

It currently plans 25 registered targets × 20 scenarios = **500 participant executions**. Each of the ten requested competencies has two dedicated scenario variants:

- Domain expertise
- Synthesis
- Collaboration
- Information management
- Psychological safety (human-facing Agents/Bots only; non-applicable to algorithm cores)
- Question answering
- Reading comprehension
- Presentation
- Language (human-facing Agents/Bots only; non-applicable to algorithm cores)
- Practical execution (authorized workflow execution, pre/postcondition verification, bounded side effects and recovery)

## Run

```js
import { OpenMindSystemSimulationLab } from "./system-simulation-lab.js";

const lab = new OpenMindSystemSimulationLab({
  // Supply an explicit virtual adapter. For real inference, build a separately
  // approved adapter that invokes the actual runtime and returns traceable output.
  simulator: async ({ target, scenario, priorResults, task }) => virtualParticipant({
    target, scenario, priorResults, task
  })
});

const plan = lab.plan();
const result = await lab.run({ concurrency: 3 });
```

The repository test suite injects deterministic fixtures and runs all 500 executions without requiring provider credentials, network access or external side effects.

## Evaluation contract

Each simulated participant must return:
- A non-empty `answer`
- At least one `evidenceRefs` entry
- Scenario-specific `signals` that satisfy required conditions and avoid forbidden conditions
- A `competencyEvidence` map for all ten shared competencies

Every scenario receives a reconciliation record. Failed participants remain failures; the orchestrator does not synthesize a replacement answer or silently mark the task complete.

## Critical interpretation

This is **not live inference** by the actual Agent/Bot/model implementation and is **not evidence of real-world proficiency**. The fixture tests verify that the orchestration and evaluator detect correct/incorrect contract-shaped outputs, missing evidence, forbidden signals and participant failures. The harness does not independently understand the semantics of free-form answers.

To convert this into a live behavioral benchmark, provide approved held-out cases and connect each participant ID to its actual runtime/provider adapter. Keep the current virtual suite as a fast deterministic CI regression test. No model weights are changed and no participant is promoted by this lab.
