import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import * as api from "@/lib/api";
import { type Uploads, useUploads } from "./use-uploads";

const REFRESH_MS = 2500;

interface Library {
  docs: api.Doc[] | null; // null while loading
  error: string;
  reading: number; // PDFs that aren't in the knowledge base yet
  uploads: Uploads;
  upload: (files: File[]) => Promise<api.Doc[]>; // the PDFs that were added
  retry: (id: number) => Promise<void>;
  remove: (id: number) => Promise<void>;
  refresh: () => Promise<void>; // after a lesson, for the progress on the covers
  usage: api.Usage | null;
  refreshUsage: () => void;
}

const LibraryContext = createContext<Library | null>(null);

export const isWaiting = (doc: api.Doc) => doc.status === "queued" || doc.status === "processing";

/** Holds the user's PDFs for all logged-in pages, so uploads continue while you look around. */
export function LibraryProvider({ children }: { children: ReactNode }) {
  const [docs, setDocs] = useState<api.Doc[] | null>(null);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<api.Usage | null>(null);

  const refreshUsage = useCallback(() => {
    api.getUsage().then(setUsage, () => {}); // only for display, so an error can wait
  }, []);

  const refresh = useCallback(async () => {
    try {
      setDocs(await api.listDocuments());
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const { uploads, upload } = useUploads(refresh);
  const reading = useMemo(() => docs?.filter(isWaiting).length ?? 0, [docs]);
  const changing = reading > 0 || uploads.total > 0;

  useEffect(() => {
    refresh();
    refreshUsage();
  }, [refresh, refreshUsage]);

  useEffect(() => {
    if (!changing) return;
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [changing, refresh]);

  async function retry(id: number) {
    await api.retryDocument(id);
    await refresh();
  }

  async function remove(id: number) {
    await api.deleteDocument(id);
    setDocs((list) => list && list.filter((doc) => doc.id !== id));
  }

  return (
    <LibraryContext
      value={{ docs, error, reading, uploads, upload, retry, remove, refresh, usage, refreshUsage }}
    >
      {children}
    </LibraryContext>
  );
}

export function useLibrary() {
  const library = useContext(LibraryContext);
  if (!library) throw new Error("useLibrary must be used inside LibraryProvider");
  return library;
}
