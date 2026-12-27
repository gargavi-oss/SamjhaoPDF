export interface User {
  id: number;
  email: string;
  name: string;
  has_password: boolean;
  has_google: boolean;
}

export interface Doc {
  id: number;
  filename: string;
  page_count: number;
  status: "queued" | "processing" | "ready" | "failed";
  progress: number; // percent
  note: string | null; // why it is waiting or failed
  created_at: string;
  studied_at: string | null;
  lessons_total: number; // 0 until the lessons are planned
  lessons_done: number;
}

export interface Source {
  document_id: number | null; // null in answers from before the knowledge base
  filename: string | null;
  page: number;
  content: string | null; // null after the PDF was deleted
}

export interface Lesson {
  position: number; // starts at 1
  title: string;
  first_page: number;
  last_page: number;
  content: string | null; // null until it is written
  done: boolean;
  sources: Source[];
}

export interface Card {
  front: string;
  back: string;
}

export interface Deck {
  id: number;
  document_id: number | null; // null if made from all PDFs
  title: string;
  basis: Message["basis"];
  points: string[]; // the topic in short
  cards: Card[];
  created_at: string;
}

export interface Usage {
  pdfs: number;
  pdf_limit: number;
  questions_today: number;
  questions_per_day: number;
}

export interface Session {
  user: User | null;
  google_client_id: string; // empty if Google sign-in is off
  pdf_limit: number;
  questions_per_day: number;
}

export interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
  basis: "pdf" | "general" | "chat";
}

// AuthProvider sets this, so an expired login sends the user back to the login page.
let onLoggedOut = () => {};
export const setOnLoggedOut = (callback: () => void) => {
  onLoggedOut = callback;
};

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("Can't reach the server. Check your connection and try again.");
  });

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth/")) onLoggedOut();
    const data = await response.json().catch(() => null);
    throw new Error(data?.detail ?? "Can't reach the server. Is the backend running?");
  }
  return response;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await send(method, path, body);
  return response.status === 204 ? (undefined as T) : response.json();
}

/** What arrives while the AI works. A new step means that earlier text no longer counts. */
export type Progress =
  | { type: "step"; step: "searching" | "reading" | "writing" | "knowledge" }
  | { type: "text"; text: string };

type Line<T> = Progress | { type: "done"; result: T } | { type: "error"; detail: string };

/** Reads an answer while it is written. The backend sends one JSON object per line. */
async function stream<T>(
  path: string,
  body: unknown,
  onProgress: (progress: Progress) => void,
): Promise<T> {
  const broken = () => new Error("The connection was lost. Try again.");
  const response = await send("POST", path, body);
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  while (true) {
    const { value, done } = await reader.read().catch(() => {
      throw broken();
    });
    if (done) throw broken(); // it ended without a result
    const lines = (waiting + value).split("\n");
    waiting = lines.pop()!;
    for (const text of lines) {
      const line: Line<T> = JSON.parse(text);
      if (line.type === "done") return line.result;
      if (line.type === "error") throw new Error(line.detail);
      onProgress(line);
    }
  }
}

export const getSession = () => request<Session>("GET", "/auth/session");
export const signUp = (name: string, email: string, password: string) =>
  request<User>("POST", "/auth/signup", { name, email, password });
export const logIn = (email: string, password: string) =>
  request<User>("POST", "/auth/login", { email, password });
export const logInWithGoogle = (credential: string) =>
  request<User>("POST", "/auth/google", { credential });
export const logOut = () => request<void>("POST", "/auth/logout");

export const changeName = (name: string) => request<User>("PUT", "/account/name", { name });
export const changePassword = (current_password: string, new_password: string) =>
  request<User>("PUT", "/account/password", { current_password, new_password });
export const connectGoogle = (credential: string) =>
  request<User>("PUT", "/account/google", { credential });

export const getUsage = () => request<Usage>("GET", "/account/usage");
export const deleteAccount = (password: string) =>
  request<void>("POST", "/account/delete", { password });

export const listDocuments = () => request<Doc[]>("GET", "/documents");
export const deleteDocument = (id: number) => request<void>("DELETE", `/documents/${id}`);
export const retryDocument = (id: number) => request<Doc>("POST", `/documents/${id}/retry`);
export function uploadDocument(file: File) {
  const body = new FormData();
  body.append("file", file);
  return request<Doc>("POST", "/documents", body);
}

// Without a document id, these are about all of the user's PDFs.
const chatPath = (id?: number) => (id ? `/documents/${id}/messages` : "/library/messages");
export const listMessages = (id?: number) => request<Message[]>("GET", chatPath(id));
export const ask = (
  id: number | undefined,
  question: string,
  onProgress: (progress: Progress) => void,
) => stream<Message>(chatPath(id), { question }, onProgress);

const lessonsPath = (id: number, language: string) => `/documents/${id}/lessons/${language}`;
export const listLessons = (id: number, language: string) =>
  request<Lesson[]>("GET", lessonsPath(id, language));
export const planLessons = (id: number, language: string) =>
  request<Lesson[]>("POST", lessonsPath(id, language));
export const writeLesson = (
  id: number,
  language: string,
  position: number,
  onProgress: (progress: Progress) => void,
) => stream<Lesson>(`${lessonsPath(id, language)}/${position}`, undefined, onProgress);
export const setLessonDone = (id: number, language: string, position: number, done: boolean) =>
  request<void>("PUT", `${lessonsPath(id, language)}/${position}/done`, { done });

export const listDecks = () => request<Deck[]>("GET", "/flashcards");
export const makeTopicDeck = (document_id: number | null, topic: string, language: string) =>
  request<Deck>("POST", "/flashcards/topic", { document_id, topic, language });
export const makeLessonDeck = (id: number, language: string, position: number) =>
  request<Deck>("POST", `/flashcards/lesson/${id}/${language}/${position}`);
export const makeAnswerDeck = (messageId: number) =>
  request<Deck>("POST", `/flashcards/message/${messageId}`);
export const deleteDeck = (id: number) => request<void>("DELETE", `/flashcards/${id}`);
