import { useState } from "react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { Doc } from "@/lib/api";
import { pageCount, titleFrom } from "@/lib/utils";
import { useLibrary } from "./library-context";

/** Shown until a PDF has been read. */
export function NotReady({ doc }: { doc: Doc }) {
  const { retry } = useLibrary();
  const [busy, setBusy] = useState(false);
  const failed = doc.status === "failed";

  async function tryAgain() {
    setBusy(true);
    await retry(doc.id).catch((e: Error) => toast.error(e.message));
    setBusy(false);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 py-4 sm:gap-8 sm:flex-row sm:items-center sm:gap-12 sm:py-16">
      <BookCover
        title={titleFrom(doc.filename)}
        seed={doc.id}
        footer={pageCount(doc.page_count)}
        className={failed ? "w-28 shrink-0 grayscale sm:w-44" : "w-28 shrink-0 animate-breathe sm:w-44"}
      />
      <div className="w-full">
        <h2 className="text-xl font-bold sm:text-2xl tracking-tight">
          {failed ? "This PDF couldn't be read" : "Your teacher is reading this PDF"}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {doc.note ?? "It takes a moment. Scanned pages take longer."}
        </p>
        {failed ? (
          <Button className="mt-6" onClick={tryAgain} disabled={busy}>
            Try again
          </Button>
        ) : (
          <Progress value={doc.progress} aria-label="Progress" className="mt-6 h-2" />
        )}
      </div>
    </div>
  );
}
