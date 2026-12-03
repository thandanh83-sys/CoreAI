"""Frozen local speech adapter entrypoints retained for reference only."""

def _frozen_error():
    error = RuntimeError(
        "Audio processing is frozen in the current OpenMind text-only runtime."
    )
    error.code = "MEDIA_CAPABILITIES_FROZEN"
    return error


def createLocalSpeechAdapters(*args, **kwargs):
    raise _frozen_error()


def registerLocalSpeechAdapters(*args, **kwargs):
    raise _frozen_error()


create_local_speech_adapters = createLocalSpeechAdapters
register_local_speech_adapters = registerLocalSpeechAdapters
