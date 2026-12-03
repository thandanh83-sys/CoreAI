# Task-Bot Competency Training — Reference and Evaluation Only

## Scope

The nine task-bot profiles and their competency curriculum are retained as documentation, prompt-design and held-out evaluation material. They are not active assistants. The canonical OpenMind product currently uses one intelligence core and one OM-0 text model; `UnifiedBotRuntime` is disabled.

## Evaluation assets

The curriculum defines shared and specialty competency dimensions, assessment blueprints and checkpoint-report validation. These are offline evaluation contracts. They do not train or fine-tune OM-0, do not authenticate reviewers and do not demonstrate that a bot can execute tasks.

A passing report remains `CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW`; CI fixtures validate contract behavior only.

## Runtime boundary

- Bot Skill/Prompt files are reference material, not active per-bot system prompts.
- No bot sessions, independent model clients, task delegation or bot-to-bot collaboration are permitted.
- Direct `UnifiedBotRuntime` construction fails with `SINGLE_INTELLIGENCE_ONLY`.
- Voice Assistant and Multimodal Observer are frozen; all audio, image and video work is outside current scope.
- Any future role-specific behavior must be implemented as deterministic capability tools used by the one OpenMind core, not as a separate AI.

## Tests

```bash
npm --prefix library test
```
