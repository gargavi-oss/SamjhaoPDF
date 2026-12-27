import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { BookCover } from "@/components/book-cover";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// Small examples of the app for the home page. Nothing in them can be used, so they are one picture.
interface PreviewProps {
  label: string;
  className?: string;
  children: ReactNode;
}

function Preview({ label, className, children }: PreviewProps) {
  return (
    <div role="img" aria-label={label} className={cn("rounded-2xl border bg-card p-5 sm:p-7", className)}>
      {children}
    </div>
  );
}

const PATH = ["What osmosis is", "Which way the water goes", "Osmosis in plants", "Osmosis in your body"];

function PathSteps() {
  return (
    <>
      <p className="mb-2 text-sm text-muted-foreground">2 of 4 done</p>
      <Progress value={50} className="mb-4 h-2" />
      <ul className="grid gap-3">
        {PATH.map((title, i) => (
          <li key={title} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                i < 2 && "border-primary bg-primary text-primary-foreground",
                i === 2 && "border-highlight text-highlight",
              )}
            >
              {i < 2 ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={cn("leading-snug", i === 2 && "font-semibold")}>{title}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

const PATH_LABEL = "Example: a PDF about osmosis, split into four lessons. Two are done.";

/** Only the path, small enough to lie on a photo. */
export function LessonPathPreview({ className }: { className?: string }) {
  return (
    <Preview label={PATH_LABEL} className={cn("p-5 text-sm shadow-book sm:p-5", className)}>
      <PathSteps />
    </Preview>
  );
}

export function LessonsPreview() {
  return (
    <Preview label={PATH_LABEL}>
      <div className="flex gap-6">
        <BookCover title="Osmosis" seed={3} footer="12 pages" className="hidden w-32 shrink-0 self-start sm:block" />
        <div className="min-w-0 flex-1">
          <PathSteps />
        </div>
      </div>
    </Preview>
  );
}

function Question({ children }: { children: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-5 py-3 text-primary-foreground">
      {children}
    </p>
  );
}

export function CitedPreview() {
  return (
    <Preview label="Example: an answer with its page number, next to the passage from that page.">
      <Question>Why do salted cucumbers go soft?</Question>
      <p className="mt-5 leading-relaxed">
        Salt pulls water out of the cucumber's cells. Without that water the cells lose their
        firmness, a bit like a balloon losing air.{" "}
        <span className="rounded-full bg-primary/12 px-2 py-0.5 text-sm font-medium text-primary">42</span>
      </p>
      <div className="mt-5 flex gap-5 rounded-lg border bg-card p-5">
        <p className="text-4xl leading-none font-bold tracking-tighter text-highlight">42</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Immersion of plant tissue in a hypertonic medium consequently results in loss of turgor.
        </p>
      </div>
    </Preview>
  );
}

export function MissingPreview() {
  return (
    <Preview label="Example: a question that the PDF doesn't answer. The app says so before it helps.">
      <Question>Who discovered osmosis?</Question>
      <p className="mt-5 w-fit rounded-lg border border-highlight/60 bg-card px-4 py-3 text-sm">
        Not in this PDF. This answer is general knowledge.
      </p>
      <p className="mt-4 leading-relaxed">
        Jean-Antoine Nollet described it in 1748. He saw water pass through a pig's bladder into
        alcohol, but not the other way.
      </p>
    </Preview>
  );
}
