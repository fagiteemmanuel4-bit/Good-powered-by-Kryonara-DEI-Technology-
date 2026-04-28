# Stick

**An open-source AI design agent that turns a single prompt into a complete, multi-screen app design.**

A pixel-perfect clone of Google Stitch, built with Next.js 16, the Vercel AI SDK, Gemini, and Inngest.

[Live Demo](https://stick-coral.vercel.app/)

---

## Overview

Stick is an AI-powered design tool that lets you describe an entire app in plain English and watch it design every screen for you in real time. Type "a fitness tracker dashboard" and within seconds you'll have a complete design system, dashboard, profile screen, and more — all rendered live on an infinite canvas.

This repo is the full implementation accompanying the [YouTube build series](https://www.youtube.com/watch?v=G_99ZxDhVvo). Every line of code, every architectural decision, and every gotcha is explained across the videos.

## Features

- **Real-time AI generation** — watch screens stream in live as Gemini designs them
- **Infinite canvas** — pan, zoom, and arrange screens freely with `react-zoom-pan-pinch` and `react-rnd`
- **Live agent reasoning** — see the AI's planning text stream into the side panel character-by-character
- **Multi-screen consistency** — generated screens share a coherent design system
- **Iterative editing** — add new screens to existing projects with one prompt; the AI matches the existing style
- **Code & design view** — toggle between rendered design and syntax-highlighted source via Shiki
- **Project history** — every generation is saved and resumable
- **Movable frames** — drag any screen to rearrange your canvas

## Tech Stack

| Layer             | Technology                                        |
| ----------------- | ------------------------------------------------- |
| Framework         | Next.js 16 (App Router)                           |
| Language          | TypeScript                                        |
| Database          | Postgres on Neon                                  |
| ORM               | Prisma 7                                          |
| Background jobs   | Inngest                                           |
| AI                | Vercel AI SDK 6 + Gemini 3.0 Flash via AI Gateway |
| Auth              | Better Auth                                       |
| Styling           | Tailwind CSS 4                                    |
| UI primitives     | shadcn/ui                                         |
| Canvas            | `react-zoom-pan-pinch` + `react-rnd`              |
| Code highlighting | Shiki                                             |

## Architecture

The interesting bit isn't the UI — it's the data flow that makes generation feel instant.

```
User prompt
    ↓
POST /api/project/generate
    ↓
Create Project row (status: ANALYZING)
    ↓
Inngest event dispatched
    ↓
┌─────────────────────────────────────┐
│  Inngest function (long-running)    │
│  ├─ Step 1: Stream planning text    │ → DB writes every 80 chars
│  ├─ Step 2: Generate sitemap        │ → DB write
│  ├─ Step 3: Create skeleton pages   │ → DB writes
│  ├─ Step 4: Loop generate each page │ → DB write per page
│  └─ Step 5: Generate suggestions    │ → DB write
└─────────────────────────────────────┘
    ↓
Frontend polls GET /api/project/[id] every 1.2s
    ↓
UI re-renders with latest state
```

Three things make this work:

1. **Inngest handles long-running tasks.** Generating a full app takes 60-90 seconds — way over Vercel's serverless timeout. Inngest splits it into checkpointed steps that resume on failure.
2. **The database is the streaming channel.** No WebSockets, no SSE. Every meaningful state change is a database write, and the frontend polls. Boring, simple, and bulletproof.
3. **Skeleton pages render immediately.** The frontend sees placeholder rows before any HTML exists, so users get visual feedback in under a second — long before generation actually completes.

## Quick Start

### Prerequisites

- Node.js 20+
- A Postgres database (Neon free tier works great)
- A Vercel AI Gateway API key
- An Inngest account (free tier is plenty)

### Setup

```bash
# Clone and install
git clone https://github.com/atiqullah-naemi/Stick.git
cd Stick
npm install

# Environment variables
cp .env.example .env.local
# Edit .env.local with your keys (see below)

# Database
npx prisma db push
npx prisma generate

# Run dev servers (in two terminals)
npm run dev
npx inngest-cli@latest dev
```

Open `http://localhost:3000` and start designing.

### Environment Variables

```bash
# Database
DATABASE_URL="postgresql://..."

# AI Gateway (https://vercel.com/ai-gateway)
AI_GATEWAY_API_KEY="..."

# Inngest (https://inngest.com)
INNGEST_EVENT_KEY="..."
INNGEST_SIGNING_KEY="..."

# Better Auth
BETTER_AUTH_SECRET="..."  # generate with: openssl rand -base64 32
BETTER_AUTH_URL="http://localhost:3000"
```

## How It Works

### Generation pipeline

The `generateAppAction` Inngest function runs five sequential steps:

1. **Plan** — streams a 2-3 sentence design plan into the project's `agentMessage` field, writing to the DB every 80 characters so the frontend can show the text appearing in real time.
2. **Sitemap** — uses Gemini's structured output to generate a 4-page sitemap. The first page is always a Design System.
3. **Skeleton** — creates `Page` rows with `generating: true`. The frontend immediately shows loading placeholders.
4. **Per-page generation** — loops through the sitemap, generates each page's HTML, and updates `donePages`.
5. **Suggestions** — generates 3-4 follow-up prompts for the user to try next.

### Adding screens to existing projects

When a user types into the chat bar on an existing project, the `generatePageAction` runs a smaller version of the pipeline. It fetches one existing page as a style reference and feeds the first 600 chars to Gemini as a style anchor — this keeps new screens consistent with the original design language.

### Real-time updates

The project page polls `GET /api/project/[id]` every 1.2 seconds while `status` is `ANALYZING` or `GENERATING`, then drops to every 8 seconds when `COMPLETED`. A `statusRef` keeps the latest status outside React state so the polling interval doesn't need to re-create itself on every update.

## License

Use this however you want. If you build something cool with it, I'd love to hear about it.

## Acknowledgements

- [Google Stick](https://Stick.withgoogle.com) for the original product and design inspiration
- [Inngest](https://inngest.com) for making long-running AI tasks not painful
- [Vercel AI SDK](https://sdk.vercel.ai) for clean abstractions over LLMs
- [shadcn/ui](https://ui.shadcn.com) for the UI primitives

---

**If this project helped you, consider starring the repo ⭐ and subscribing on [YouTube](https://www.youtube.com/@programmingwithatiq/videos).**

Built by [Atiqullah Naemi](https://github.com/atiqullah-naemi)
