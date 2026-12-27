import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { BookCover } from "@/components/book-cover";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { usePageTitle } from "@/lib/use-page-title";
import { cn } from "@/lib/utils";
import { BookDemo } from "./book-demo";
import { CitedPreview, LessonsPreview, MissingPreview } from "./previews";
import { SiteFrame } from "./site-frame";

// What people can add. The numbers pick the color and picture of the cover.
const USES: [title: string, text: string, seed: number][] = [
  ["Textbook chapters", "Get through a hard chapter, one lesson at a time.", 1],
  ["Lecture notes", "Turn a pile of slides into something you can revise.", 2],
  ["Research papers", "Find out what they did, and why it matters.", 13],
  ["Contracts", "Read what you sign in everyday words.", 4],
];

const QUESTIONS = [
  [
    "Can I trust the answers?",
    "Use them to understand a document faster, not to replace it. The teacher adds its own examples to what the PDF says, and it can make mistakes, so open the page when something matters. For legal, medical or money decisions, ask a professional.",
  ],
  [
    "Which languages does it teach in?",
    "English, Hindi, Hinglish, Bengali, Marathi, Tamil, Telugu, Spanish, French and German. The PDF can be in another language than the lessons.",
  ],
  [
    "Does it read scanned PDFs?",
    "Yes. It looks at a picture of each scanned page and writes down the text. Blurry scans and handwriting can go wrong.",
  ],
  [
    "Who can see my PDFs?",
    "No other user can. Parts of the text are sent to Google's AI to write the answers, so don't upload anything confidential.",
  ],
  [
    "Which AI is behind it?",
    "Gemini from Google writes the lessons and answers. When it is busy, Google's open model Gemma 4 steps in.",
  ],
];

export function HomePage() {
  usePageTitle("");
  const { user, limits } = useAuth();
  const start = (className?: string) => (
    <Button size="lg" className={className} asChild>
      <Link to={user ? "/documents" : "/signup"}>{user ? "Open your library" : "Start learning free"}</Link>
    </Button>
  );
  const included = [
    limits && `${limits.pdfs.toLocaleString()} PDFs, up to 20 MB each`,
    limits && `${limits.questions.toLocaleString()} questions and lessons a day`,
    "Lessons and flashcards in 10 languages",
    "Scanned pages and tables",
  ].filter((item) => item !== null);

  return (
    <SiteFrame>
      <main>
        <section className="mx-auto max-w-6xl px-5 pt-10 pb-20 sm:px-8 sm:pt-16 sm:pb-28">
          <h1 className="max-w-4xl text-5xl leading-[1.04] font-bold tracking-tighter sm:text-7xl">
            Any PDF, explained by your own teacher
          </h1>
          <div className="mt-7 mb-12 flex flex-wrap items-center justify-between gap-x-12 gap-y-7">
            <p className="max-w-xl text-lg text-muted-foreground sm:text-xl">
              SamjhaoPDF turns your textbooks, notes and papers into lessons in simple words, answers your
              questions, and always shows you the page.
            </p>
            {start()}
          </div>
          <BookDemo />
        </section>

        <section className="bg-sidebar text-sidebar-foreground">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <h2 className="mb-12 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">
              For everything you have to read
            </h2>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
              {USES.map(([title, text, seed]) => (
                <li key={title}>
                  <BookCover
                    title={title}
                    seed={seed}
                    className="transition-transform duration-500 ease-gentle hover:-translate-y-2"
                  />
                  <p className="mt-5 text-sidebar-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Band id="how" title="From upload to understanding">
          <div className="grid gap-16 sm:gap-24">
            <Feature
              title="Lessons, not a summary"
              text="Every part of the PDF is explained in detail, with examples and questions to check yourself. Turn any lesson or topic into flashcards, and download them as a picture."
              preview={<LessonsPreview />}
            />
            <Feature
              flip
              title="Answers that show their page"
              text="Ask about one PDF or your whole library. Pick a page number to read the exact passage, so you never have to take the AI's word for it."
              preview={<CitedPreview />}
            />
            <Feature
              title="Honest when it isn't in there"
              text="If your PDF doesn't cover a question, SamjhaoPDF says so first. Then it helps with general knowledge, clearly marked."
              preview={<MissingPreview />}
            />
          </div>
        </Band>

        <Band id="price" title="Price">
          <div className="grid gap-10 rounded-3xl border bg-card p-7 sm:p-12 md:grid-cols-2">
            <div>
              <p className="text-6xl font-bold tracking-tighter">Free</p>
              <p className="mt-3 max-w-xs text-muted-foreground">No card needed. There is only one plan for now.</p>
              {start("mt-8")}
            </div>
            <ul className="grid content-center gap-4 text-lg">
              {included.map((item) => (
                <li key={item} className="flex gap-3">
                  <Check className="mt-0.5 size-5 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Band>

        <Band id="questions" title="Questions">
          <Accordion type="single" collapsible className="rounded-3xl border bg-card px-6 sm:px-10">
            {QUESTIONS.map(([question, answer]) => (
              <AccordionItem key={question} value={question}>
                <AccordionTrigger className="py-6 text-lg font-semibold">{question}</AccordionTrigger>
                <AccordionContent className="max-w-2xl pb-6 text-base leading-relaxed text-muted-foreground">
                  {answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Band>
      </main>
    </SiteFrame>
  );
}

function Band({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8 sm:py-24">
      <h2 className="mb-10 text-3xl font-bold tracking-tight sm:mb-14 sm:text-5xl">{title}</h2>
      {children}
    </section>
  );
}

interface FeatureProps {
  title: string;
  text: string;
  preview: ReactNode;
  flip?: boolean;
}

function Feature({ title, text, preview, flip }: FeatureProps) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
      <div className={cn(flip && "lg:order-last")}>
        <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h3>
        <p className="mt-4 max-w-md text-lg text-muted-foreground">{text}</p>
      </div>
      {preview}
    </div>
  );
}
