"""Deprecated Hybrid MoE HTTP server entrypoint.

Hybrid MoE training remains available for local research, but HTTP inference is
not enabled in OpenMind's native-only runtime.
"""


def serve(*_args, **_kwargs):
    raise RuntimeError(
        "Hybrid MoE HTTP inference is disabled. Only native OM-0 stdio inference is supported."
    )
