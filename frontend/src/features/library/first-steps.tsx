import { Photo } from "@/components/photo";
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
    <section className="grid items-center gap-10 overflow-hidden rounded-3xl border bg-card p-7 sm:p-12 lg:grid-cols-[1.3fr_1fr]">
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
      <Photo
        name="stack"
        sizes="26rem"
        eager
        className="hidden aspect-square rounded-2xl lg:block"
        imageClassName="scale-125 object-[50%_40%]"
      />
    </section>
  );
}
