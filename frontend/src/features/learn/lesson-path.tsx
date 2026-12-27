import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { Lesson } from "@/lib/api";
import { cn } from "@/lib/utils";

export const pageRange = ({ first_page, last_page }: Lesson) =>
  first_page === last_page ? `Page ${first_page}` : `Pages ${first_page}–${last_page}`;

export function LessonProgress({ lessons }: { lessons: Lesson[] }) {
  const done = lessons.filter((lesson) => lesson.done).length;
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground tabular-nums">
        {done} of {lessons.length} done
      </p>
      <Progress value={(100 * done) / lessons.length} aria-label="Lessons done" className="h-2" />
    </div>
  );
}

interface Props {
  lessons: Lesson[];
  position: number;
  onOpen: (position: number) => void;
}

/** The lessons as a path to walk along. */
export function LessonPath({ lessons, position, onOpen }: Props) {
  return (
    <ol>
      {lessons.map((lesson, i) => {
        const current = lesson.position === position;
        return (
          <li key={lesson.position} className="relative">
            {i < lessons.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-8 -bottom-4 left-[1.6875rem] w-0.5",
                  lesson.done ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <button
              type="button"
              aria-current={current ? "step" : undefined}
              onClick={() => onOpen(lesson.position)}
              className={cn(
                "relative flex w-full gap-3 rounded-lg px-3 py-3 text-left text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                current ? "bg-card" : "hover:bg-card/60",
              )}
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold tabular-nums",
                  lesson.done
                    ? "border-primary bg-primary text-primary-foreground"
                    : current
                      ? "border-highlight bg-card text-highlight"
                      : "border-border bg-background text-muted-foreground",
                )}
              >
                {lesson.done ? <Check className="size-4" aria-label="Done" /> : lesson.position}
              </span>
              <span className="min-w-0 pt-1">
                <span className={cn("block leading-snug break-words", current && "font-semibold")}>
                  {lesson.title}
                </span>
                <span className="mt-0.5 block text-muted-foreground">{pageRange(lesson)}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
