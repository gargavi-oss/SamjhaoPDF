import { useEffect, useState } from "react";
import { useLibrary } from "@/features/library/library-context";
import * as api from "@/lib/api";
import { useDraft } from "@/lib/use-draft";

/** The lessons of a PDF in one language. `null` while loading, empty if they aren't planned yet. */
export function useLessons(documentId: number, language: string) {
  const [lessons, setLessons] = useState<api.Lesson[] | null>(null);
  const [position, setPosition] = useState(1); // the open lesson
  const [writing, setWriting] = useState<number | null>(null); // the lesson that is being written
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState("");
  const { draft, onProgress, clear } = useDraft();
  const { refresh, refreshUsage } = useLibrary();

  useEffect(() => {
    let ignore = false;
    setLessons(null);
    setError("");
    api.listLessons(documentId, language).then(
      (list) => {
        if (ignore) return;
        setLessons(list);
        // Continue where the student stopped.
        const next = list.find((lesson) => !lesson.done);
        setPosition(next?.position ?? 1);
      },
      (e: Error) => !ignore && setError(e.message),
    );
    return () => {
      ignore = true;
    };
  }, [documentId, language]);

  async function write(at: number) {
    setPosition(at);
    setWriting(at);
    setError("");
    try {
      const written = await api.writeLesson(documentId, language, at, onProgress);
      setLessons((list) => list && list.map((l) => (l.position === at ? written : l)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWriting(null);
      clear();
      refreshUsage();
    }
  }

  async function setDone(at: number, done: boolean) {
    const mark = (value: boolean) =>
      setLessons((list) => list && list.map((l) => (l.position === at ? { ...l, done: value } : l)));
    mark(done); // right away: waiting for the server would feel slow
    try {
      await api.setLessonDone(documentId, language, at, done);
      refresh();
    } catch (e) {
      mark(!done);
      setError((e as Error).message);
    }
  }

  /** Opens a lesson, and has it written if nobody opened it before. */
  function open(at: number) {
    setPosition(at);
    setError("");
    if (writing === null && !lessons?.[at - 1]?.content) write(at);
  }

  async function start() {
    setPlanning(true);
    setError("");
    try {
      setLessons(await api.planLessons(documentId, language));
      setPlanning(false);
      await write(1);
    } catch (e) {
      setError((e as Error).message);
      setPlanning(false);
    }
  }

  return { lessons, position, writing, planning, draft, error, open, write, start, setDone };
}
