FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
# Installs can be slow on a poor connection, so npm is told to keep retrying
# instead of giving up part way through.
RUN npm config set fetch-retries 5 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm ci --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
COPY migrations ./migrations

RUN npm run build

EXPOSE 4000
CMD ["node", "dist/index.js"]
