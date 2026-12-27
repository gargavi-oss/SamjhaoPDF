import { useEffect, useState } from "react";
import { useLibrary } from "@/features/library/library-context";
import * as api from "@/lib/api";
import { useDraft } from "@/lib/use-draft";

/** The messages about one PDF, or about all PDFs if there is no id. */
export function useConversation(documentId?: number) {
  const [messages, setMessages] = useState<api.Message[] | null>(null); // null while loading
  const [pending, setPending] = useState(""); // the question being answered
  const [error, setError] = useState("");
  const { draft, onProgress, clear } = useDraft();
  const { refreshUsage } = useLibrary();

  useEffect(() => {
    let ignore = false;
    api.listMessages(documentId).then(
      (list) => !ignore && setMessages(list),
      (e: Error) => !ignore && setError(e.message),
    );
    return () => {
      ignore = true;
    };
  }, [documentId]);

  /** Returns false if the question wasn't answered, so it can be sent again. */
  async function send(question: string): Promise<boolean> {
    if (pending) return false;
    setPending(question);
    setError("");
    try {
      const answer = await api.ask(documentId, question, onProgress);
      const asked: api.Message = { ...answer, id: -answer.id, role: "user", content: question, sources: [] };
      setMessages((list) => [...(list ?? []), asked, answer]);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setPending("");
      clear();
      refreshUsage();
    }
  }

  return { messages, pending, draft, error, send };
}
