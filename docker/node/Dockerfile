FROM node:26-bookworm-slim

WORKDIR /app
# La imagen ya trae el usuario "node" con UID/GID 1000, igual que el usuario del host
USER node

CMD ["sh", "-c", "npm ci --no-fund --no-audit && npm run dev"]
