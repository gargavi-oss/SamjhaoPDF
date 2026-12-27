import { Progress } from "@/components/ui/progress";
import type { Doc } from "@/lib/api";
import { isWaiting } from "./library-context";

/** One line about a PDF: being read, failed, or how far the student is. */
export function DocumentProgress({ doc }: { doc: Doc }) {
  const { lessons_total: total, lessons_done: done } = doc;
  if (doc.status === "failed") return <p className="text-highlight">{doc.note}</p>;
  if (isWaiting(doc)) {
    return (
      <p className="text-muted-foreground">
        {doc.note ?? (doc.status === "queued" ? "Waiting to be read" : `Reading, ${doc.progress}%`)}
      </p>
    );
  }
  if (!total) return <p className="text-muted-foreground">Ready to learn</p>;
  return (
    <div className="grid gap-2">
      <p className="text-muted-foreground">
        {done === total ? "Finished" : `${done} of ${total} lessons`}
      </p>
      <Progress value={(100 * done) / total} aria-label="Lessons done" className="h-1.5" />
    </div>
  );
}
