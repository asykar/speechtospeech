# AI Roleplay — Speech-to-Speech with OpenAI Realtime API

This is an MVP application that demonstrates speech-to-speech interaction using the OpenAI Realtime API via WebRTC.

## Architecture

The project is set up as a monorepo using Bun Workspaces:

- `apps/api`: The backend built with Bun, ElysiaJS, and Drizzle ORM (MySQL).
- `apps/web`: The frontend built with React, Vite, and TypeScript.

```
roleplayai/
├── .github/             # CI workflow + PR template
├── apps/
│   ├── api/             # Backend (Bun + Elysia + Drizzle)
│   │   └── src/
│   │       ├── db/      # Schema + DB connection
│   │       ├── routes/  # Thin route handlers
│   │       └── services/# Business logic layer
│   └── web/             # Frontend (React + Vite)
│       └── src/
│           ├── components/ # Reusable UI components
│           ├── hooks/      # Custom React hooks
│           ├── lib/        # WebRTC client + config
│           └── pages/      # Page components
├── CONTRIBUTING.md      # Development guide
└── docker-compose.yml   # Local MySQL setup
```

## Prerequisites

- [Bun](https://bun.sh/) >= 1.x
- Docker (for MySQL local development)
- OpenAI API Key with access to the Realtime API (`gpt-realtime-2`)

## Quick Start

1. **Clone the repository:**

   ```bash
   git clone <repo-url>
   cd roleplayai
   ```

2. **Setup Environment Variables:**

   ```bash
   cp apps/api/.env.example apps/api/.env
   # Edit apps/api/.env and add your OPENAI_API_KEY
   ```

3. **Start Database:**

   ```bash
   docker compose up -d
   ```

4. **Install Dependencies:**

   ```bash
   bun install
   ```

5. **Run Database Migrations:**

   ```bash
   bun --filter @roleplayai/api db:push
   ```

6. **Start Development Servers:**

   ```bash
   # Terminal 1: Backend
   bun --filter @roleplayai/api dev

   # Terminal 2: Frontend
   bun --filter @roleplayai/web dev
   ```

## Available Scripts

**Root:**

- `bun run lint`: Run ESLint on all workspaces.
- `bun run typecheck`: Run TypeScript type checking on all workspaces.
- `bun run format`: Format code with Prettier.

**Backend (`@roleplayai/api`):**

- `bun run dev`: Start Elysia server.
- `bun run db:generate`: Generate Drizzle migrations.
- `bun run db:push`: Push schema to database.

**Frontend (`@roleplayai/web`):**

- `bun run dev`: Start Vite development server.
- `bun run build`: Build for production.

## API Documentation

When the backend is running, interactive Swagger UI is available at:

```
http://localhost:3001/swagger
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for branching strategy, commit message format, and the PR workflow.
