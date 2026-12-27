import { GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { BookCover } from "@/components/book-cover";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import type { Doc } from "@/lib/api";
import { cn, pageCount, titleFrom } from "@/lib/utils";

interface Props {
  doc: Doc;
  planning: boolean;
  error: string;
  languageSelect: ReactNode;
  onStart: () => void;
}

/** The first page of a book, before its lessons exist. */
export function StartLearning({ doc, planning, error, languageSelect, onStart }: Props) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-5 py-0 sm:py-2 sm:flex-row sm:items-center sm:gap-14 sm:py-14">
      <BookCover
        title={titleFrom(doc.filename)}
        seed={doc.id}
        footer={pageCount(doc.page_count)}
        className={cn("w-28 shrink-0 sm:w-60", planning && "animate-breathe")}
      />
      <div className="w-full">
        <h2 className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">
          {planning ? "Planning your lessons" : "Ready when you are"}
        </h2>
        <p className="mt-2 max-w-md text-sm sm:mt-3 sm:text-lg text-muted-foreground">
          {planning
            ? "Your teacher is looking through the pages and splitting them into lessons."
            : "Your teacher splits this PDF into lessons and explains every part, with examples and questions to check yourself."}
        </p>
        <div className="mt-6 empty:hidden">
          <FormError message={error} />
        </div>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <div className="grid w-44 gap-2">
            <span className="text-sm font-medium">Teach me in</span>
            {languageSelect}
          </div>
          <Button onClick={onStart} disabled={planning}>
            {planning ? <span className="scanner scale-75" /> : <GraduationCap />}
            Start learning
          </Button>
        </div>
      </div>
    </div>
  );
}
