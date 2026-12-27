import { useEffect, useRef } from "react";
import { FormError } from "@/components/form-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { SourcePage } from "@/features/chat/sources";
import { type Doc, makeLessonDeck } from "@/lib/api";
import { LanguageSelect } from "./language-select";
import { useLanguage } from "./languages";
import { LessonPath, LessonProgress } from "./lesson-path";
import { LessonView } from "./lesson-view";
import { StartLearning } from "./start-learning";
import { useLessons } from "./use-lessons";

interface Props {
  doc: Doc;
  onOpenPage: (page: SourcePage) => void;
  onAsk: (text: string) => void;
}

/** The whole PDF as lessons. Each one is written when it is opened for the first time. */
export function LearnView({ doc, onOpenPage, onAsk }: Props) {
  const [language, setLanguage] = useLanguage();
  const { lessons, position, writing, planning, draft, error, open, write, start, setDone } =
    useLessons(doc.id, language);
  const page = useRef<HTMLDivElement>(null);
  const busy = planning || writing !== null;
  const lesson = lessons?.[position - 1];
  const next = lessons?.[position];
  const languageSelect = <LanguageSelect value={language} onChange={setLanguage} disabled={busy} />;

  useEffect(() => {
    page.current?.scrollTo(0, 0);
  }, [position, language]);

  function finishLesson() {
    if (!lesson?.done) setDone(position, true);
    if (next) open(position + 1);
  }

  if (!lesson) {
    return (
      <div className="min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-10 sm:py-8">
        {lessons ? (
          <StartLearning
            doc={doc}
            planning={planning}
            error={error}
            languageSelect={languageSelect}
            onStart={start}
          />
        ) : error ? (
          <FormError message={error} />
        ) : (
          <div className="mx-auto flex max-w-3xl items-center gap-14 py-2 sm:py-14" aria-label="Loading">
            <Skeleton className="aspect-[3/4] w-40 shrink-0 rounded-xl sm:w-60" />
            <div className="grid flex-1 gap-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-20" />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <nav
        aria-label="Lessons"
        className="hidden w-80 shrink-0 flex-col overflow-y-auto border-r px-4 py-6 xl:flex"
      >
        <div className="mb-6 grid gap-5 px-1">
          <LessonProgress lessons={lessons} />
          {languageSelect}
        </div>
        <LessonPath lessons={lessons} position={position} onOpen={open} />
      </nav>
      <div ref={page} className="min-w-0 flex-1 overflow-y-auto px-3 py-5 sm:px-10 sm:py-10">
        <div className="mx-auto mb-5 grid max-w-3xl grid-cols-[1fr_9rem] gap-2 sm:grid-cols-[1fr_11rem] sm:gap-3 xl:hidden">
          <div className="col-span-2">
            <LessonProgress lessons={lessons} />
          </div>
          <Select value={String(position)} onValueChange={(value) => open(Number(value))}>
            <SelectTrigger aria-label="Lesson" className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lessons.map((l) => (
                <SelectItem key={l.position} value={String(l.position)}>
                  {l.position}. {l.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {languageSelect}
        </div>
        <div className="mx-auto mb-5 max-w-3xl empty:hidden">
          <FormError message={error} />
        </div>
        <LessonView
          lesson={lesson}
          total={lessons.length}
          next={next}
          finished={lessons.every((l) => l.done)}
          draft={writing === position ? (draft ?? { step: "writing", text: "" }) : null}
          busy={busy}
          onWrite={() => write(position)}
          onDone={finishLesson}
          makeDeck={() => makeLessonDeck(doc.id, language, position)}
          onAsk={onAsk}
          onOpenPage={onOpenPage}
        />
      </div>
    </>
  );
}
