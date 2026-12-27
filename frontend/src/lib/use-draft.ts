import { useState } from "react";
import type { Progress } from "./api";

export interface Draft {
  step: "searching" | "reading" | "writing" | "knowledge";
  text: string;
}

/** Collects the text of an answer while the AI writes it. */
export function useDraft() {
  const [draft, setDraft] = useState<Draft | null>(null);

  function onProgress(progress: Progress) {
    setDraft((current) =>
      progress.type === "step"
        ? { step: progress.step, text: "" }
        : { step: current?.step ?? "writing", text: (current?.text ?? "") + progress.text },
    );
  }

  return { draft, onProgress, clear: () => setDraft(null) };
}
