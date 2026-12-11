# Papr

**Turn your notes into a question paper in seconds.**

Papr is an AI tool for teachers. Paste a chapter or your notes, choose the mix of questions you want (MCQs, short answers, diagram-based, numericals) and the marks for each, and Papr writes a complete, print-ready exam paper with an answer key.

**Live app:** https://ai-assessment-creator-2y6g.vercel.app
**API health check:** https://ai-assessment-creator-rvax.onrender.com/health

> The backend runs on Render's free tier, which sleeps after about 15 minutes without traffic. The first request after a break can take 30–60 seconds while it wakes up; after that it's fast.

---

## Features

- **Create a paper** from pasted study material, with a title, due date and optional extra instructions (typed or spoken with the mic button).
- **Question mix builder**: pick question types, how many of each and marks per question; totals update as you go.
- **Live progress** while the AI works (reading your material → writing the questions → laying out the paper), pushed over WebSockets with polling as a fallback.
- **Exam-style output**: sections per question type, student name/roll number fields, marks on every question, Easy / Moderate / Hard difficulty badges, MCQ options.
- **Answer key** you can show or hide on the same page.
- **Download as PDF** through the browser's print dialog. Print styles strip the app UI and start each section on a new page.
- **New version**: generate a fresh paper from the same material and question mix. The original is kept.
- **Paper list** with status (Ready, Generating, Failed), search and delete.
- **Responsive** layout: sidebar on desktop, top bar and bottom navigation on mobile.

---

## How it works

```
 Browser (Next.js on Vercel)
   │  1. POST /api/assessments  (material + question mix)
   │  4. live progress over Socket.IO, then GET /api/assessments/:id
   ▼
 API (Express + TypeScript on Render)
   │  2. saves the request in MongoDB, adds a job to the queue
   ▼
 BullMQ worker  ◄── Redis (queue)
   │  3. sends a structured prompt to Groq, gets JSON back,
   │     saves the paper to MongoDB, emits progress events
   ▼
 Groq API (openai/gpt-oss-120b)          MongoDB Atlas (papers)
```

Generation runs in a background worker instead of inside the HTTP request, so a slow AI response never times out the request. Each job gets its own Socket.IO room, failed jobs get up to 3 attempts with exponential backoff, and the frontend also polls in case a socket event is missed.

### Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript |
| Styling | CSS with design tokens (glass + gradient theme), Tailwind base, Unbounded + Manrope fonts |
| Backend | Express, TypeScript |
| Real-time | Socket.IO |
| Queue | BullMQ on Redis |
| Database | MongoDB (Mongoose) |
| AI | Groq API via the OpenAI SDK, model `openai/gpt-oss-120b` |
| Hosting | Vercel (frontend), Render (backend + Redis), MongoDB Atlas |

---

## Run it locally

### Prerequisites

- Node.js 18 or newer
- Docker (for local MongoDB and Redis), or your own MongoDB Atlas cluster and Redis instance
- A Groq API key from https://console.groq.com/keys (free)

### 1. Install

```bash
git clone https://github.com/tiya-v25/AI-Assessment-Creator
cd AI-Assessment-Creator

cd backend && npm install
cd ../frontend && npm install
```

### 2. Start MongoDB and Redis

```bash
# from the project root
docker compose up -d
```

This starts MongoDB on port 27017 and Redis on port 6379.

### 3. Environment variables

`backend/.env`

```env
MONGODB_URI=mongodb://localhost:27017/ai_assessments
REDIS_URL=redis://localhost:6379
GROQ_API_KEY=gsk_your_key_here
PORT=4001
FRONTEND_URL=http://localhost:4000
```

`frontend/.env.local`

```env
NEXT_PUBLIC_API_URL=http://localhost:4001
```

### 4. Start the app

```bash
# terminal 1
cd backend && npm run dev

# terminal 2
cd frontend && npm run dev
```

Open http://localhost:4000.

---

## Configuration

### Backend

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string. Include the database name, e.g. `...mongodb.net/ai_assessments?retryWrites=true&w=majority` |
| `REDIS_URL` | Yes | Redis connection URL for the BullMQ queue |
| `GROQ_API_KEY` | Yes | Groq API key (`gsk_...`). If it's missing, `OPENAI_API_KEY` is used with OpenAI instead |
| `GROQ_MODEL` | No | Override the Groq model. Default `openai/gpt-oss-120b` |
| `FRONTEND_URL` | Yes in production | The frontend's URL, used for CORS. No trailing slash. Several URLs can be comma-separated |
| `PORT` | No | Defaults to `4001`. Hosting platforms set this for you |
| `HOST` | No | Defaults to `0.0.0.0` so the server is reachable inside containers |

### Frontend

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend URL, no trailing slash. Baked in at build time, so redeploy after changing it |

### Branding

The app name and tagline live in `frontend/src/lib/brand.ts`. Change them there and they update everywhere.

---

## Deployment

### Backend on Render (free)

1. **New → Key Value** (Redis). Plan: Free. Set **Maxmemory policy** to `noeviction`, which BullMQ needs. Copy the **Internal** URL.
2. **New → Web Service** from this repo, in the **same region** as the Key Value:
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
   - Health Check Path: `/health`
   - Instance type: Free
3. Add the environment variables from the table above (`REDIS_URL` = the internal Key Value URL). Don't set `PORT`.
4. In MongoDB Atlas, go to **Network Access** and add `0.0.0.0/0`, since Render has no fixed outbound IP.
5. When the logs show `MongoDB connected` and the service is live, `https://<your-service>.onrender.com/health` returns `{"status":"ok"}`.

### Frontend on Vercel

1. Import the repo with Root Directory `frontend`.
2. Add `NEXT_PUBLIC_API_URL=https://<your-service>.onrender.com` as a **Config** (not Secret) variable. Vercel won't store `NEXT_PUBLIC_` variables as secrets.
3. Deploy. If you change the variable later, redeploy without the build cache.

`backend/railway.json` is also included if you prefer Railway for the backend.

### Troubleshooting

| What you see | Likely cause |
|---|---|
| "Network Error" when generating | Backend is asleep or down, or `NEXT_PUBLIC_API_URL` is wrong. Open `/health` on the backend |
| CORS error in the browser console | `FRONTEND_URL` on the backend doesn't exactly match the site's URL |
| `querySrv ENOTFOUND` in backend logs | `MONGODB_URI` is wrong or still a placeholder |
| Backend can't reach MongoDB | Atlas Network Access doesn't include `0.0.0.0/0` |
| Paper fails with "model does not exist" | Groq retired the model. Set `GROQ_MODEL` to a current one from https://console.groq.com/docs/models |

---

## API

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/api/assessments` | Create a paper. Body: `{ material, blueprint: [{ type, quantity, marks }], instructions?, dueDate?, title? }`. Returns `{ jobId, assessmentId }` |
| `GET` | `/api/assessments` | List the 50 most recent papers |
| `GET` | `/api/assessments/:id` | Get one paper by its ID or job ID, including the generated result |
| `DELETE` | `/api/assessments/:id` | Delete a paper |

Question types are `MCQ`, `SHORT`, `DIAGRAM` and `NUMERICAL`.

Socket.IO: emit `subscribe` with the `jobId`, then listen for `job:status`, `job:complete` and `job:error`.

---

## Design decisions

**Prompting.** The system prompt defines a strict JSON schema and the request uses `response_format: json_object`. The teacher's question mix sets the exact number of questions and the marks for each type. Difficulty is spread roughly 40% easy, 40% medium, 20% hard unless the instructions say otherwise. Raw model text is never shown; the JSON is parsed and rendered by typed React components.

**PDF export.** Plain CSS print rules instead of a headless browser: `break-before: page` per section, `break-inside: avoid` per question, and all app chrome hidden in print.

**Look and feel.** A dark "ink" canvas with a violet-to-blue aurora, frosted-glass panels and gradient actions. The exam paper itself stays a plain white serif sheet, so what you see is what prints.

---

## Project structure

```
AI-Assessment-Creator/
├── backend/
│   ├── src/
│   │   ├── index.ts                  # Express + Socket.IO server, CORS
│   │   ├── models/Assessment.ts      # Mongoose schema
│   │   ├── routes/assessments.ts     # REST endpoints
│   │   ├── services/openai.ts        # Prompt + Groq/OpenAI call
│   │   ├── workers/assessmentWorker.ts # BullMQ worker
│   │   └── socket/index.ts           # Emit helper
│   └── railway.json
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx              # Your papers (home)
│       │   ├── create/page.tsx       # New paper form + progress
│       │   ├── result/[id]/page.tsx  # Paper view, answers, PDF, new version
│       │   ├── groups, library, toolkit, settings  # Coming-soon pages
│       │   ├── layout.tsx            # Fonts, shell, background
│       │   └── globals.css           # Design tokens and shared styles
│       ├── components/
│       │   ├── Sidebar.tsx, TopBar.tsx, MobileBottomNav.tsx
│       │   ├── LogoMark.tsx, ComingSoon.tsx
│       │   └── result/ExamPaper.tsx  # Printable paper
│       └── lib/
│           ├── api.ts, socket.ts     # Backend client
│           └── brand.ts              # App name and tagline
└── docker-compose.yml                # Local MongoDB + Redis
```

---

## Known limitations and roadmap

- **No accounts yet.** Everyone using a deployment sees the same list of papers. Next step: Google sign-in, a short profile (school, city) and papers scoped to each user.
- **File upload reads `.txt` only.** PDFs and images are accepted by the picker but their text isn't extracted yet, so paste the text instead. Next step: server-side PDF text extraction.
- **Paper titles** on the home page come from the generated paper rather than the title you typed.
- **No authentication on the API**, so anyone with the URL can create or delete papers.
- **Classes, Library and AI toolkit** are placeholders for upcoming features.
