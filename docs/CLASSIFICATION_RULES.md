# Classification Rules

## Primary category

Assign a single primary_category according to the module's main technical responsibility. Use keywords and additional tags for secondary responsibilities rather than duplicating modules.

## Category tests

- Core system: shared runtime, cache, foundational utilities or stable entry facade.
- Agent system: agent lifecycle, registration, coordination, routing or orchestration.
- Input processing: parsing, NLP, intent recognition, entity extraction or normalization.
- Output processing: response generation, normalization or serialization.
- Reasoning and decision: analysis, planning, evaluation or decision logic beyond simple data formatting.
- Memory system: persistence and retrieval of prior interaction or episodic state.
- Knowledge system: structured domain knowledge and retrieval.
- Conversation system: dialogue turns, conversational state and identity/persona.
- Prompt engineering: prompt templates, construction, evaluation and instruction management.
- Validation and safety: schema/rule validation, quality checks and safety constraints.
- Data/model adapters: data access, provider integration and model abstraction.
- Tools and automation: callable tools, workflows and automation.
- Specialized AI: a specialized agent or engine with a clearly bounded domain.
- Experimental: prototype quality or unverified operational maturity.
- Unclassified: insufficient evidence to identify the role reliably.

## Do not over-classify

- A filename containing agent is not proof of an autonomous agent.
- A gameplay behavior script is not automatically reusable AI.
- A prompt-containing file may be a domain-specific tool rather than a general prompt engine.
- A validator is a validation component, not a model.
- A data adapter is not a knowledge base or embedding system unless its implementation proves that capability.

## Provenance and licensing

Every module must retain its source repository and exact path. License status must be verified independently; absence of a declared GitHub license is not permission to redistribute or reuse.
