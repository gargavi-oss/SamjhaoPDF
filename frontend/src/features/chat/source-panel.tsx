import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/lib/use-media-query";
import type { SourcePage } from "./sources";

interface Props {
  page: SourcePage | null;
  onClose: () => void;
}

/** The passages behind an answer: beside the chat on wide screens, over it on small ones. */
export function SourcePanel({ page, onClose }: Props) {
  const wide = useMediaQuery("(min-width: 1280px)");
  if (!page) return null;

  if (wide) {
    return (
      <aside aria-label={`Page ${page.page}`} className="relative w-96 shrink-0 animate-rise overflow-y-auto border-l bg-card p-8">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4"
          aria-label="Close"
          onClick={onClose}
        >
          <X />
        </Button>
        <Passages page={page} />
      </aside>
    );
  }
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto p-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:max-w-md">
        <SheetTitle className="sr-only">Page {page.page}</SheetTitle>
        <SheetDescription className="sr-only">Passages used in the answer</SheetDescription>
        <Passages page={page} />
      </SheetContent>
    </Sheet>
  );
}

function Passages({ page }: { page: SourcePage }) {
  return (
    <>
      <p className="text-sm text-muted-foreground">Page</p>
      <p className="text-7xl leading-none font-bold tracking-tighter text-highlight">{page.page}</p>
      {page.filename && <p className="mt-5 font-medium break-words">{page.filename}</p>}
      <div className="mt-5 grid gap-4 border-t pt-5 text-sm leading-relaxed">
        {page.passages.map((passage, i) => (
          <p key={i} className="break-words whitespace-pre-line">
            {passage.content ?? "This PDF was deleted."}
          </p>
        ))}
      </div>
    </>
  );
}
