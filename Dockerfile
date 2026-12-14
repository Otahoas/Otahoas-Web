FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN npm i -g pnpm@10.28.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm i --frozen-lockfile

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm i -g pnpm@10.28.1

# Mount PAYLOAD_SECRET as a build secret (NOT stored in image layers)
RUN --mount=type=secret,id=payload_secret \
  export PAYLOAD_SECRET="$(cat /run/secrets/payload_secret)" && \
  pnpm build

FROM node:26-alpine@sha256:86e5f875d14818ce8131f24a3e8936c20694140045b8f03b645e60534852424e AS runner
WORKDIR /app
ENV NODE_ENV=production
# ✅ add pnpm to runtime container so you can run "pnpm seed"
RUN npm i -g pnpm@10.28.1

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
RUN mkdir -p /app/public/media && chown nextjs:nodejs /app/public/media
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node","server.js"]
