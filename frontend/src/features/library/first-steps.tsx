import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { AddButton } from "./add-button";
import { useLibrary } from "./library-context";
import { useAddPdfs } from "./use-add-pdfs";

/** An empty library: what to do first. */
export function FirstSteps() {
  const { uploads } = useLibrary();
  const { addSample } = useAddPdfs();
  const busy = uploads.total > 0;
  return (
    <section className="grid items-center gap-10 overflow-hidden rounded-3xl border bg-card p-7 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <h2 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
          Add a PDF you want to understand
        </h2>
        <p className="mt-4 max-w-md text-lg text-muted-foreground">
          A chapter, lecture notes, a paper or a contract. Your teacher turns it into lessons. You can
          also drop files anywhere on this page.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <AddButton size="lg">Choose a PDF</AddButton>
          <Button size="lg" variant="outline" onClick={addSample} disabled={busy}>
            Try a sample
          </Button>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          Up to 20 MB each. Text goes to Google's AI, so don't add anything confidential.
        </p>
      </div>
      <div aria-hidden className="mx-auto hidden w-full max-w-sm grid-cols-3 items-end gap-4 lg:grid">
        <BookCover title="Your notes" seed={2} className="animate-breathe [animation-delay:-2s]" />
        <BookCover title="Your textbook" seed={1} className="mb-8 animate-breathe" />
        <BookCover title="Your papers" seed={3} className="animate-breathe [animation-delay:-4s]" />
      </div>
    </section>
  );
}
