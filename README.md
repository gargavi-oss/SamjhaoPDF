# SamjhaoPDF

Your own teacher for any PDF. Upload a PDF and learn it lesson by lesson, in 10 languages, with detailed
explanations, examples and questions to check yourself. Then ask about any topic until it makes
sense, in one PDF or all of them. Every fact from a PDF shows its page. If your PDFs don't have the
answer, SamjhaoPDF says so and teaches it from general knowledge.

- **Frontend:** React + TypeScript (Vite), Tailwind CSS, shadcn/ui
- **Backend:** Python (FastAPI), with a LangGraph agent
- **Database:** PostgreSQL with the pgvector extension
- **AI:** Google's free API. Gemini Flash-Lite teaches, the open model Gemma 4 steps in when it is
  busy, and Gemini Embedding powers the search

## Run it

You need Docker, Python 3.10+, Node 22+ and a free Gemini API key from
https://aistudio.google.com/apikey (no card needed).

**1. Database** (from the project folder, with Docker running)

```bash
docker compose up -d
```

**2. Backend**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env    # then open .env and paste your key after LLM_API_KEY=
python -m uvicorn app.main:app --reload
```

**3. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and create an account. The API docs are at http://localhost:8000/docs.

## Turn on Google sign-in

Email sign-up works without this. For the Google button you need a free client ID:

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a project
   and an OAuth client of type **Web application**.
2. Under **Authorized JavaScript origins**, add both `http://localhost` and `http://localhost:5173`.
   You don't need a redirect URI or the client secret.
3. Copy the client ID into `GOOGLE_CLIENT_ID=` in `backend/.env` and restart the backend.

While the Google app is in testing mode, only the test users you list there can sign in.

## Like an app on the phone

Open the site in Safari, tap **Share > Add to Home Screen**, and it opens in full screen with its own
icon. On Android, Chrome offers **Install app** in its menu. The name, icons and start page are in
`frontend/public/manifest.webmanifest` and `frontend/index.html`.

## Put it online

The `Dockerfile` builds the frontend and the backend into one server. `render.yaml` tells Render how to
run it. Both hosts below have a free plan.

1. **Database:** create a project on https://neon.com in the Singapore region. Choose **Connect**, turn
   **Connection pooling** off, and copy the connection string.
2. **Code:** push everything to GitHub.
3. **App:** on https://render.com, choose **New > Blueprint** and pick the repository. Render asks for:
   - `DATABASE_URL`: the string from Neon
   - `LLM_API_KEY`: your Gemini key
   - `GOOGLE_CLIENT_ID`: the same as in your `.env`
4. **Google sign-in:** add the new address, such as `https://samjhaopdf.onrender.com`, to the
   **Authorized JavaScript origins** of your client ID. Under **Audience**, publish the app so that
   everyone can sign in.

Every push to GitHub then updates the site. On Render's free plan, the app sleeps after 15 quiet
minutes, and the next visitor waits about a minute.

## Accounts

- Every document belongs to one user, and every query for documents checks the owner.
- Passwords are stored as Argon2 hashes. A login is a random token in a cookie that JavaScript
  can't read, and the database keeps only its hash.
- After 10 wrong passwords, logging in to that account is blocked for 15 minutes.
- PDFs uploaded before accounts existed have no owner, so they don't show up. Upload them again.

## How it works

### Reading a PDF

Uploads go into a queue in the database, and a background worker reads them one by one:

1. **Text** comes from each page in reading order, with words joined that were split at a line end.
2. **Tables** with ruled lines are also saved row by row, with the header repeated in every piece.
3. **Scanned pages** are sent to Gemini as pictures, which writes down the text. This uses one chat
   call per scanned page.
4. The text is split into passages of about 1,200 characters. **From here on, the PDF is ready.**
5. In the background, each passage becomes a vector, so that the search understands meaning. Until
   that is done, or when a free limit runs out, the search goes by words.

Every page is saved as soon as it is done, so a restart continues from the same place.

### Teaching a PDF

`services/lesson_service.py` first asks the AI to split the PDF into lessons. `utils/lesson_plan.py`
then makes sure that every page belongs to one, whatever the AI suggested. A lesson is written when
it is opened for the first time, from the full text of its pages, and then saved. Finished lessons are
saved too, so the library can show how far you are.

The teacher's style is in `agent/prompts.py`. Change it there.

### Answering a question

```mermaid
flowchart TD
    start([Question]) -->|short PDF| whole[read_whole_document] --> teach
    start -->|first question| retrieve
    start -->|follow-up| rewrite[rewrite_question] --> retrieve[retrieve]
    retrieve --> teach[teach_from_pdf]
    teach -->|needs the whole PDF| overview[read_overview] --> teach
    teach -->|not in these passages| other[try_other_words] --> retrieve
    teach -->|not in the PDFs| general[teach_from_knowledge]
```

A PDF of up to about 48,000 characters goes to the AI completely, without a search. Otherwise
`retrieve` searches by meaning (vectors) and by words (PostgreSQL full-text search) at the same time.
Most questions need one AI call, follow-ups in long PDFs two, and questions that aren't in the PDFs up
to five. The answer is sent to the browser while it is written (`controllers/streaming.py`).

### Flashcards

`services/flashcard_service.py` makes them from a lesson, an answer in the chat, or any topic. A topic
is first looked up in the PDFs. If it isn't there, the cards come from general knowledge and say so.
Each set counts as one question, and the same set isn't made twice. The PNG pictures are drawn in
the browser by `frontend/src/features/cards/deck-image.ts`.

### Backend structure

A request goes `routes -> controllers -> services`. Services only know the interfaces in
`domain/ports.py`. PostgreSQL, the AI models, Google and the PDF libraries sit on the outside and implement
those interfaces.

```mermaid
flowchart LR
    routes --> controllers --> services
    services --> ports["domain: models, ports, errors"]
    agent --> ports
    db -.implements.-> ports
    integrations -.implements.-> ports
    pdf -.implements.-> ports
```

| In `backend/app` | What belongs there |
| --- | --- |
| `domain/` | Models, errors, and the interfaces ("ports") that the rest is built around |
| `services/` | The app's logic: accounts, PDFs, lessons, flashcards, chat, limits, and the worker that reads PDFs |
| `agent/` | The LangGraph workflow: `graph.py` (order), `nodes.py` (steps), `search.py`, `prompts.py`, `state.py` |
| `db/` | All SQL: one repository class per topic, and the tables in `schema.sql` |
| `integrations/` | The AI (`ai.py`), an optional search model on this computer (`local_embedder.py`), and Google sign-in (`google.py`) |
| `pdf/` | Opening PDFs and the ways to read a page |
| `routes/`, `controllers/`, `schemas/` | URLs, request handling, and the shape of input and output |
| `middleware/` | Error messages and request logging |
| `utils/` | Small helpers: splitting text, passwords, rate limits |
| `frontend.py` | Serves the built frontend when the app is online |
| `container.py` | Builds every object and connects them |
| `dependencies.py` | What a controller can ask for, such as the logged-in user |

### Design patterns, and why each is here

| Pattern | Where | What it gives you |
| --- | --- | --- |
| Ports and adapters | `domain/ports.py` | Change the AI provider or database without touching the logic |
| Dependency injection | `frontend.py` | Serves the built frontend when the app is online |
| `container.py` | Every class gets what it needs from outside, so tests can pass in fakes |
| Repository | `db/*_repository.py` | SQL in one place, always limited to one user |
| Adapter | `integrations/ai.py` | Provider errors become the app's own errors |
| Decorator | `ChatWithBackup` in `integrations/ai.py` | A second model steps in when the first is busy |
| Strategy | `pdf/strategies.py` | A new kind of page is one new class |
| Facade | `RagAgent.answer()` | The rest of the app doesn't depend on LangGraph |
| Application factory | `factory.py` | The same app runs with real parts or with fakes |

### Tests

They need no database, API key or internet connection:

```bash
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest
```

`tests/test_architecture.py` fails if the core starts to import the outside world.

### Frontend structure

| In `frontend/src` | What belongs there |
| --- | --- |
| `features/` | One folder per part of the app: `home`, `auth`, `library`, `learn`, `chat`, `cards`, `account` |
| `layout/` | The frame around logged-in pages: sidebar, quick search and user menu |
| `components/` | Pieces used by several features, such as `Page` and `FormField` |
| `components/ui/` | shadcn/ui components |
| `lib/` | API calls and small helpers |

In a feature, hooks such as `use-conversation.ts` hold the logic and components only draw it.

Colors and fonts are at the top of `index.css`. `book-cover.tsx` draws the covers. The
photos are free ones from Unsplash and load from its server; `lib/photos.ts` lists them. The
sample that new users can try is `frontend/public/sample.pdf`. `components.json` is set up for the shadcn
command, so you can add more components, including Aceternity's:

```bash
npx shadcn@latest add dialog
npx shadcn@latest add @aceternity/spotlight
```

## Change the AI models

All settings are in `backend/.env`; `.env.example` explains them. Any API in the OpenAI format works.
After you change the search model, new vectors are made from the saved text. Nobody has to upload
anything again.

**Free search for hundreds of PDFs.** Google's free limit is about 1,000 passages a day. Cloudflare's
free plan (10,000 "Neurons" a day) is enough for about 9 million tokens, or roughly 25,000 passages:

1. Create a free account at https://dash.cloudflare.com and open **Workers AI**.
2. Create an API token for Workers AI and copy your account ID.
3. Set this in `backend/.env` and restart the backend:

```bash
EMBED_BASE_URL=https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/v1
EMBED_API_KEY=YOUR_TOKEN
EMBED_MODEL=@cf/qwen/qwen3-embedding-0.6b
EMBED_DIM=1024
```

**On your own computer.** Slower, but without limits: install `requirements-local.txt` and set
`EMBED_PROVIDER=local`, `EMBED_MODEL=Qwen/Qwen3-Embedding-0.6B` and `EMBED_DIM=1024`.

## Limits for users

`PDF_LIMIT` and `QUESTIONS_PER_DAY` apply to each user. All users share your one AI key, so keep the
total below its daily limit, which you can see at https://aistudio.google.com/rate-limit.

## Limits of this version

- There is no email verification or "forgot password", because both need an email service.
- Text from your PDFs is sent to Google, and on the free tier Google may use it to improve its
  products. Don't upload private or confidential files.
- Run only one backend process, because the worker that reads PDFs lives inside it.
- Charts are only read on scanned pages. Tables without lines are read as plain text.
- Summaries of long PDFs in the chat are based on 60 passages spread over the document. Lessons use
  all of the text.
- PDFs uploaded before the knowledge base keep their old text. Delete and upload them again to use
  the better reading.
- There are no payments yet, so there is only a free plan.
- Before putting it online: read `privacy-page.tsx` and change it to fit you, add terms, and use https with
  `COOKIE_SECURE=true` (the `Dockerfile` already sets it).
