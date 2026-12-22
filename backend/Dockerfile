# TaskFlow - backend (REST API) image
FROM node:20-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /usr/src/app

# Dependency files first, so this layer stays cached until they change
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Do not run as root
USER node
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
