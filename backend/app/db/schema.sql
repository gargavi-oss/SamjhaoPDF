-- Runs at startup. EMBED_DIM is replaced with the value from .env.

CREATE TABLE IF NOT EXISTS users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email          TEXT NOT NULL UNIQUE,  -- always lowercase
    name           TEXT NOT NULL,
    password_hash  TEXT,                  -- NULL for accounts that only use Google
    google_id      TEXT UNIQUE,           -- NULL until Google is connected
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per logged-in browser. Only a hash of the cookie is stored.
CREATE TABLE IF NOT EXISTS sessions (
    token_hash  TEXT PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS documents (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    filename    TEXT NOT NULL,
    page_count  INT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Added with user accounts. Documents from before that have no owner, so nobody sees them.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS documents_user_id_idx ON documents(user_id);

CREATE TABLE IF NOT EXISTS chunks (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_id  BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    page         INT NOT NULL,
    content      TEXT NOT NULL,
    embedding    HALFVEC(EMBED_DIM)  -- NULL until the worker has embedded it
);
CREATE INDEX IF NOT EXISTS chunks_document_id_idx ON chunks(document_id);

CREATE TABLE IF NOT EXISTS messages (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_id  BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    role         TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content      TEXT NOT NULL,
    sources      JSONB NOT NULL DEFAULT '[]',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_document_id_idx ON messages(document_id);

-- Knowledge base: PDFs are read in the background, and all of them can be searched together.

-- status: queued -> processing -> ready, or failed
ALTER TABLE documents ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ready';
ALTER TABLE documents ADD COLUMN IF NOT EXISTS pages_done INT NOT NULL DEFAULT 0;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS progress INT NOT NULL DEFAULT 100;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS attempts INT NOT NULL DEFAULT 0;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS note TEXT;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS content_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS documents_hash_idx ON documents(user_id, content_hash);
CREATE INDEX IF NOT EXISTS documents_waiting_idx ON documents(id) WHERE status <> 'ready';

-- The PDF itself, kept only until it has been read.
CREATE TABLE IF NOT EXISTS document_files (
    document_id  BIGINT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
    content      BYTEA NOT NULL
);

ALTER TABLE chunks ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE chunks ADD COLUMN IF NOT EXISTS search TSVECTOR;  -- for keyword search
ALTER TABLE chunks ALTER COLUMN embedding DROP NOT NULL;
UPDATE chunks SET user_id = documents.user_id FROM documents
    WHERE documents.id = chunks.document_id AND chunks.user_id IS NULL AND documents.user_id IS NOT NULL;
UPDATE chunks SET search = to_tsvector('english', content) WHERE search IS NULL;

-- HALFVEC takes half the space of VECTOR, and allows an index above 2,000 dimensions.
DO $$ BEGIN
    IF (SELECT format_type(atttypid, atttypmod) FROM pg_attribute
        WHERE attrelid = 'chunks'::regclass AND attname = 'embedding') LIKE 'vector%' THEN
        ALTER TABLE chunks ALTER COLUMN embedding TYPE HALFVEC(EMBED_DIM);
    END IF;
END $$;
CREATE INDEX IF NOT EXISTS chunks_embedding_idx ON chunks USING hnsw (embedding halfvec_cosine_ops);
CREATE INDEX IF NOT EXISTS chunks_search_idx ON chunks USING gin (search);
CREATE INDEX IF NOT EXISTS chunks_user_id_idx ON chunks(user_id);

-- A message without a document belongs to the chat about all PDFs.
-- basis: pdf (from the PDFs), general (from the AI's own knowledge), chat (a greeting or thanks)
ALTER TABLE messages ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS basis TEXT NOT NULL DEFAULT 'pdf';
ALTER TABLE messages ALTER COLUMN document_id DROP NOT NULL;
UPDATE messages SET user_id = documents.user_id FROM documents
    WHERE documents.id = messages.document_id AND messages.user_id IS NULL AND documents.user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS messages_user_id_idx ON messages(user_id);

-- Lessons: a PDF taught part by part, one set per language. content is NULL until it is written.
CREATE TABLE IF NOT EXISTS lessons (
    document_id  BIGINT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    language     TEXT NOT NULL,
    position     INT NOT NULL,
    title        TEXT NOT NULL,
    first_page   INT NOT NULL,
    last_page    INT NOT NULL,
    content      TEXT,
    sources      JSONB NOT NULL DEFAULT '[]',
    PRIMARY KEY (document_id, language, position)
);

ALTER TABLE lessons ADD COLUMN IF NOT EXISTS done BOOLEAN NOT NULL DEFAULT FALSE;
-- For "continue learning": the last time a lesson was written or finished.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS studied_at TIMESTAMPTZ;

-- A PDF is ready once its text is read. Making its vectors for the search continues afterwards.
ALTER TABLE documents ADD COLUMN IF NOT EXISTS indexed BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS documents_to_index_idx ON documents(id) WHERE NOT indexed;

-- Questions per user and day, for the limits.
CREATE TABLE IF NOT EXISTS usage (
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day        DATE NOT NULL DEFAULT current_date,
    questions  INT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day)
);

-- Remembers which embedding model the vectors come from.
CREATE TABLE IF NOT EXISTS app_state (
    key    TEXT PRIMARY KEY,
    value  TEXT NOT NULL
);

-- Flashcards about a topic, an answer or a lesson. No document: made from all of the user's PDFs.
CREATE TABLE IF NOT EXISTS decks (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_id  BIGINT REFERENCES documents(id) ON DELETE CASCADE,
    origin       TEXT NOT NULL,  -- such as "message:12". The same cards aren't made twice.
    title        TEXT NOT NULL,
    basis        TEXT NOT NULL,
    points       JSONB NOT NULL,
    cards        JSONB NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, origin)
);
CREATE INDEX IF NOT EXISTS decks_document_id_idx ON decks(document_id);
