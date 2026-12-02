FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/opt/openmind

WORKDIR /opt/openmind

# CPU-only PyTorch: no external inference service or hosted model endpoint.
RUN python -m pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch

COPY library/foundation_models ./foundation_models

RUN useradd --system --uid 10001 --create-home openmind
USER openmind

EXPOSE 8765
CMD ["python", "-m", "foundation_models.openmind_lm", "serve", "--checkpoint", "/models/openmind-om0.pt", "--host", "0.0.0.0", "--host-port", "8765"]
