import { useState } from "react";
import * as api from "@/lib/api";

const PARALLEL = 3;

export interface Uploads {
  done: number;
  total: number; // 0 when nothing is uploading
  failed: { name: string; reason: string }[];
}

/** Uploads many files, a few at a time, and remembers which ones failed and why. */
export function useUploads(onFinished: () => Promise<void>) {
  const [uploads, setUploads] = useState<Uploads>({ done: 0, total: 0, failed: [] });

  async function upload(files: File[]): Promise<api.Doc[]> {
    if (uploads.total || !files.length) return [];
    const added: api.Doc[] = [];
    setUploads({ done: 0, total: files.length, failed: [] });
    const waiting = [...files];

    async function uploadNext(): Promise<void> {
      const file = waiting.shift();
      if (!file) return;
      let reason = "";
      try {
        added.push(await api.uploadDocument(file));
      } catch (e) {
        reason = (e as Error).message;
      }
      setUploads((u) => ({
        ...u,
        done: u.done + 1,
        failed: reason ? [...u.failed, { name: file.name, reason }] : u.failed,
      }));
      return uploadNext();
    }

    await Promise.all(Array.from({ length: PARALLEL }, uploadNext));
    await onFinished();
    setUploads((u) => ({ ...u, done: 0, total: 0 }));
    return added;
  }

  return { uploads, upload };
}
