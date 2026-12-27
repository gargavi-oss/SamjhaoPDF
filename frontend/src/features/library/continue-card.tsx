import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Doc } from "@/lib/api";
import { titleFrom } from "@/lib/utils";

/** The unfinished PDF that the student opened last. */
export const lastStudied = (docs: Doc[]) =>
  docs
    .filter((doc) => doc.studied_at && doc.lessons_done < doc.lessons_total)
    .sort((a, b) => b.studied_at!.localeCompare(a.studied_at!))[0];

export function ContinueCard({ doc }: { doc: Doc }) {
  const title = titleFrom(doc.filename);
  return (
    <section
      aria-label="Continue learning"
      className="flex items-center gap-6 rounded-3xl bg-sidebar p-5 text-sidebar-foreground sm:gap-8 sm:p-7"
    >
      <BookCover title={title} seed={doc.id} className="hidden w-28 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-sidebar-muted">Continue learning</p>
        <h2 className="mt-1 line-clamp-2 text-2xl font-bold tracking-tight break-words">{title}</h2>
        <div className="mt-4 flex max-w-sm items-center gap-3 text-sm text-sidebar-muted">
          <Progress
            value={(100 * doc.lessons_done) / doc.lessons_total}
            aria-label="Lessons done"
            className="h-2 bg-sidebar-accent [&>*]:bg-(--cover-marigold)"
          />
          <span className="shrink-0 tabular-nums">
            {doc.lessons_done} of {doc.lessons_total}
          </span>
        </div>
      </div>
      <Button asChild className="shrink-0 bg-cover-label text-cover-ink hover:bg-cover-label/85">
        <Link to={`/documents/${doc.id}`}>
          Continue <ArrowRight />
        </Link>
      </Button>
    </section>
  );
}
