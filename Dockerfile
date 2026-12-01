# Étape 1 : construction du front
FROM node:22-alpine AS front
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Étape 2 : serveur (sert aussi le front construit)
FROM node:22-alpine
ENV NODE_ENV=production DATA_DIR=/var/data PORT=10000
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=front /app/frontend/dist /app/frontend/dist
EXPOSE 10000
CMD ["node", "src/server.js"]
