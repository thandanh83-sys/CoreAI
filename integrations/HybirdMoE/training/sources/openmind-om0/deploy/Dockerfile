FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    OPENMIND_HOST_ADAPTER_MODULE=/run/openmind/host-adapter/index.mjs \
    OPENMIND_PYTHON=/opt/openmind/.venv/bin/python \
    PYTHONDONTWRITEBYTECODE=1

# Runtime inference is local. Python/PyTorch are installed into the image at
# build time; the model checkpoint is mounted read-only at container startup.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 python3-venv ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /opt/openmind
RUN python3 -m venv /opt/openmind/.venv \
    && /opt/openmind/.venv/bin/pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple torch

COPY CATALOG ./CATALOG
COPY agents ./agents
COPY library ./library
RUN mkdir -p artifacts

RUN chown -R node:node /opt/openmind
USER node

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "library/adapters/generative_runtime/server.js"]
