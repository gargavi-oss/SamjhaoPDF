import { ArrowLeft, ArrowRight, Download, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormError } from "@/components/form-error";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrary } from "@/features/library/library-context";
import * as api from "@/lib/api";
import { titleFrom } from "@/lib/utils";
import { downloadCard, downloadDeck } from "./deck-image";
import { Flashcard } from "./flashcard";
import { useDecks } from "./use-decks";

export default function DeckPage() {
  const { decks, error } = useDecks();
  const id = Number(useParams().id);
  const deck = decks?.find((d) => d.id === id);

  if (deck) return <OpenDeck key={deck.id} deck={deck} />;
  if (error || !decks) {
    return (
      <Page title="Flashcards" className="max-w-3xl">
        {error ? <FormError message={error} /> : <Skeleton className="h-96 rounded-3xl" />}
      </Page>
    );
  }
  return (
    <Page title="Flashcards not found" description="They may have been deleted.">
      <Button asChild>
        <Link to="/flashcards">Go to your flashcards</Link>
      </Button>
    </Page>
  );
}

function OpenDeck({ deck }: { deck: api.Deck }) {
  const { docs } = useLibrary();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const total = deck.cards.length;
  const pdf = docs?.find((doc) => doc.id === deck.document_id);

  const go = (to: number) => {
    if (to < 0 || to >= total) return;
    setIndex(to);
    setFlipped(false);
  };

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const inside = event.target as HTMLElement;
      if (inside.closest("input, [role=menu], [role=dialog], [role=alertdialog]")) return;
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  async function download(image: Promise<boolean>) {
    try {
      if (await image) toast.success("Picture saved");
    } catch {
      toast.error("The picture couldn't be made. Try again.");
    }
  }

  async function remove() {
    try {
      await api.deleteDeck(deck.id);
      toast.success("Flashcards deleted");
      navigate("/flashcards", { replace: true });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Page
      title={deck.title}
      className="max-w-3xl"
      actions={
        <div className="flex gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Download /> Download PNG
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => download(downloadDeck(deck))}>
                All cards in one picture
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => download(downloadCard(deck, index))}>
                Only this card
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete flashcards"
            title="Delete flashcards"
            onClick={() => setConfirming(true)}
          >
            <Trash2 />
          </Button>
        </div>
      }
    >
      <p className="-mt-2 mb-4 text-sm text-muted-foreground">
        {deck.basis === "general" ? (
          "Not in your PDFs. These cards are from the AI's general knowledge."
        ) : pdf ? (
          <>
            From{" "}
            <Link to={`/documents/${pdf.id}`} className="font-medium text-foreground underline underline-offset-4">
              {titleFrom(pdf.filename)}
            </Link>
          </>
        ) : (
          "From your PDFs"
        )}
      </p>

      <Flashcard
        key={index}
        card={deck.cards[index]}
        seed={deck.id}
        flipped={flipped}
        onFlip={() => setFlipped(!flipped)}
      />

      <div className="mt-4 flex items-center gap-4 sm:mt-6">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous card"
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft />
        </Button>
        <div className="flex-1">
          <p role="status" className="mb-2 text-center text-sm text-muted-foreground tabular-nums">
            {index + 1} of {total}
          </p>
          <Progress value={(100 * (index + 1)) / total} aria-label="Cards seen" className="h-1.5" />
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next card"
          disabled={index === total - 1}
          onClick={() => go(index + 1)}
        >
          <ArrowRight />
        </Button>
      </div>

      {deck.points.length > 0 && (
        <section className="mt-6 rounded-2xl border bg-card p-4 text-sm sm:mt-10 sm:rounded-3xl sm:text-base sm:p-10">
          <h2 className="mb-3 text-lg font-bold sm:mb-5 sm:text-xl tracking-tight">In short</h2>
          <ul className="grid gap-3">
            {deck.points.map((point) => (
              <li key={point} className="flex gap-3 leading-relaxed">
                <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-highlight" />
                {point}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete these flashcards?"
        description={`“${deck.title}” will be deleted. You can't undo this.`}
        action="Delete"
        onConfirm={remove}
      />
    </Page>
  );
}
