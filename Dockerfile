FROM node:24-alpine AS builder

ARG GA_TRACKING_ID=""
ENV NEXT_PUBLIC_GA_TRACKING_ID=${GA_TRACKING_ID}
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /opt/black-womens-suffrage
COPY package.json package-lock.json .npmrc ./
RUN npm ci --omit=dev --ignore-scripts
COPY components ./components
COPY constants ./constants
COPY lib ./lib
COPY pages ./pages
COPY public ./public
COPY scripts ./scripts
COPY stylesheets ./stylesheets
COPY *.js ./
COPY jsconfig.json ./
RUN --mount=type=secret,id=sentry_auth \
    SENTRY_AUTH_TOKEN=$(cat /run/secrets/sentry_auth 2>/dev/null || true) \
    npm run build

FROM node:24-alpine
RUN apk add --no-cache tini

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /opt/black-womens-suffrage
COPY components ./components
COPY constants ./constants
COPY lib ./lib
COPY pages ./pages
COPY stylesheets ./stylesheets
COPY *.js ./
COPY package.json package-lock.json .npmrc jsconfig.json ./
# public includes the sitemap written by the build.
COPY --from=builder /opt/black-womens-suffrage/public ./public
COPY --chown=node:node --from=builder /opt/black-womens-suffrage/.next ./.next
COPY --from=builder /opt/black-womens-suffrage/node_modules ./node_modules
USER node

EXPOSE 3000
HEALTHCHECK CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:3000/api/health"]
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["npm", "run", "start"]
