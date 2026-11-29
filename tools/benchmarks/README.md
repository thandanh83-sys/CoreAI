# CoreAI Benchmarks

## Scope

This directory contains deterministic benchmark contracts for CoreAI's governance, memory, Skill Forge and Host Agent foundations. It is not a benchmark execution service by itself.

- \`foundation-regression-suite.json\` lists stable benchmark IDs, descriptions, metric types and minimum pass scores.
- \`scripts/validate-benchmarks.py\` checks the benchmark registry format and safety policy fields.
- JavaScript component tests remain the executable contract tests. An external benchmark runner may collect reports and pass them to EvolutionEngine.

## Safety boundary

EvolutionEngine accepts a host-injected benchmark runner. The host must execute candidate code in a separately reviewed sandbox/worktree with network and filesystem policy. This repository component does not spawn processes, create temporary workspaces, modify Git refs, generate code or merge pull requests.

Every successful evaluation is only **eligible for human review**. It is not a permission to publish or deploy.
