FROM node:20.18.1-alpine3.20

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    OPENMIND_HOST_ADAPTER_MODULE=/run/openmind/host-adapter/index.mjs

WORKDIR /opt/openmind
COPY CATALOG ./CATALOG
COPY agents ./agents
COPY library ./library

RUN chown -R node:node /opt/openmind
USER node

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "library/adapters/generative_runtime/server.js"]
