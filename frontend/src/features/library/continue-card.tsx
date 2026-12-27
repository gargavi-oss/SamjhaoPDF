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
      className="flex items-center gap-4 rounded-2xl bg-sidebar p-4 sm:rounded-3xl text-sidebar-foreground sm:gap-8 sm:p-7"
    >
      <BookCover title={title} seed={doc.id} className="hidden w-28 shrink-0 sm:block" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-sidebar-muted sm:text-sm">Continue learning</p>
        <h2 className="mt-0.5 line-clamp-2 text-lg sm:mt-1 sm:text-2xl font-bold tracking-tight break-words">{title}</h2>
        <div className="mt-2.5 flex max-w-sm sm:mt-4 items-center gap-3 text-sm text-sidebar-muted">
          <Progress
            value={(100 * doc.lessons_done) / doc.lessons_total}
            aria-label="Lessons done"
            className="h-2 bg-sidebar-accent [&>*]:bg-(--cover-amber)"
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
