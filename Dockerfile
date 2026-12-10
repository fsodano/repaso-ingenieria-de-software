# syntax=docker/dockerfile:1

# 1. Dependencias completas, para empaquetar.
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. Empaquetado. Acá no se chequea nada: el typecheck vive en el hook de
# pre-commit y en el CI. Este stage sólo produce dist/main.js.
FROM node:26-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.json ./
COPY src ./src
RUN npm run bundle

# 3. Sólo dependencias de producción, sin devDependencies ni caché.
FROM node:26-alpine AS prod-deps
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 4. Imagen final: el bundle, las dependencias de producción y nada más.
FROM node:26-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Lo necesita Node para tratar dist/main.js como ESM ("type": "module").
COPY package.json ./

# El proceso corre como `node`, así que la carpeta de logs tiene que ser suya.
RUN mkdir -p logs && chown -R node:node logs

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/openapi.json').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]
