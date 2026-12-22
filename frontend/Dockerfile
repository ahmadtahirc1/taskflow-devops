# TaskFlow - frontend image (multi-stage build)

# Stage 1: build and check the static files
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json build.js ./
COPY public ./public
RUN npm run build

# Stage 2: serve them with nginx (Node is not in the final image)
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=5 \
  CMD wget -qO- http://127.0.0.1/ || exit 1
