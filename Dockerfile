# Node 22 (matches .github/workflows/ci.yml). Build with the committed
# pnpm lockfile for reproducible installs.
FROM node:22-alpine

WORKDIR /app

# Enable corepack so the pinned packageManager version is used.
RUN corepack enable

# Install with the lockfile only when it exists; fall back to a plain
# manifest install otherwise.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Copy the rest of the project and build.
COPY . .

RUN pnpm run build

EXPOSE 3000

CMD ["pnpm", "start"]
