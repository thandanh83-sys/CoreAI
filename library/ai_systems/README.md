# Non-generative AI systems

This layer catalogs and optionally executes AI systems that do not generate new content. It includes supervised and unsupervised learning, reinforcement learning and recommendation systems.

Generative models and provider routing remain in the existing generative runtime and model-provider router. The registry rejects entries marked `generative: true`.

Built-in entries are references to existing implementations under `library/machine_learning/`. A catalog entry does not mean its model is trained, loaded or deployed. Runtime execution requires an explicitly registered handler.
