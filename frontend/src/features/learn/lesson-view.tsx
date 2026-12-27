import { ArrowRight, Check, MessagesSquare, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnswerText } from "@/features/chat/answer-text";
import { withoutCitations } from "@/features/chat/citations";
import { MakeDeckButton } from "@/features/cards/make-deck-button";
import { groupByPage, type SourcePage } from "@/features/chat/sources";
import type { Deck, Lesson } from "@/lib/api";
import type { Draft } from "@/lib/use-draft";
import { pageRange } from "./lesson-path";

interface Props {
  lesson: Lesson;
  total: number;
  next?: Lesson;
  finished: boolean; // every lesson of the PDF is done
  draft: Draft | null; // set while this lesson is being written
  busy: boolean; // some lesson is being written
  onWrite: () => void;
  onDone: () => void; // done with this lesson, on to the next one
  makeDeck: () => Promise<Deck>;
  onAsk: (text: string) => void;
  onOpenPage: (page: SourcePage) => void;
}

export function LessonView(props: Props) {
  const { lesson, total, next, finished, draft, busy, onWrite, onDone, makeDeck, onAsk, onOpenPage } =
    props;
  return (
    <article className="mx-auto max-w-3xl">
      <div className="rounded-2xl border bg-card px-4 py-5 sm:rounded-3xl sm:px-12 sm:py-12">
        <p className="text-sm text-muted-foreground">
          Lesson {lesson.position} of {total}, {pageRange(lesson).toLowerCase()}
        </p>
        <h2 className="mt-1.5 mb-5 text-2xl sm:mt-2 sm:mb-8 leading-tight font-bold tracking-tight break-words sm:text-4xl">
          {lesson.title}
        </h2>
        {draft ? (
          draft.text.trim() ? (
            <AnswerText text={withoutCitations(draft.text)} large />
          ) : (
            <div role="status">
              <p className="mb-6 flex items-center gap-3 text-muted-foreground">
                <span className="scanner" />
                Preparing your lesson
              </p>
              <div aria-hidden className="grid gap-3">
                <Skeleton className="h-5" />
                <Skeleton className="h-5 w-11/12" />
                <Skeleton className="h-5 w-3/4" />
              </div>
            </div>
          )
        ) : lesson.content ? (
          <AnswerText
            text={lesson.content}
            sources={lesson.sources}
            pages={groupByPage(lesson.sources)}
            onOpenPage={onOpenPage}
            large
          />
        ) : (
          <Button size="lg" onClick={onWrite} disabled={busy}>
            Teach me this lesson
          </Button>
        )}
      </div>

      {!draft && lesson.content && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(next || !lesson.done) && (
              <Button
                size="lg"
                onClick={onDone}
                disabled={busy && !!next && !next.content}
                className="h-auto min-h-13 max-w-full py-2.5 whitespace-normal"
              >
                {next ? (
                  <>
                    <span className="text-left">
                      {lesson.done ? "Next" : "Done, next"}: {next.title}
                    </span>
                    <ArrowRight />
                  </>
                ) : (
                  <>
                    <Check /> Finish
                  </>
                )}
              </Button>
            )}
            <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" variant="outline" onClick={() => onAsk(`About "${lesson.title}": `)}>
              <MessagesSquare /> Ask about this
            </Button>
            <MakeDeckButton size="lg" variant="outline" request={makeDeck} />
            <Button
              variant="ghost"
              size="icon-lg"
              onClick={onWrite}
              disabled={busy}
              aria-label="Write this lesson again"
              title="Write this lesson again"
            >
              <RotateCcw />
            </Button>
            </div>
          </div>
          {finished && (
            <section className="mt-8 animate-rise rounded-2xl bg-sidebar p-5 sm:rounded-3xl text-sidebar-foreground sm:p-10">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">You've finished every lesson</h3>
              <p className="mt-2 max-w-md text-sidebar-muted">
                The best way to remember it is to test yourself now, and again in a few days.
              </p>
              <Button
                className="mt-6 bg-cover-label text-cover-ink hover:bg-cover-label/85"
                onClick={() =>
                  onAsk("Test me on this whole PDF with ten questions. Ask one at a time and wait for my answer.")
                }
              >
                Test me on everything
              </Button>
            </section>
          )}
        </>
      )}
    </article>
  );
}
