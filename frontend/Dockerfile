FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
# Installs can be slow on a poor connection, so npm is told to keep retrying
# instead of giving up part way through.
RUN npm config set fetch-retries 5 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    npm ci --no-audit --no-fund

COPY tsconfig.json next.config.ts postcss.config.mjs ./
COPY app ./app
COPY components ./components
COPY lib ./lib

# The API URL is read by the browser, so it is baked in when the bundle is built
# rather than read from the container's environment at run time.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
