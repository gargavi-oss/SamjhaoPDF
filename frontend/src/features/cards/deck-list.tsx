import { Link } from "react-router";
import { CoverArt, coverStyle } from "@/components/book-cover";
import { FormError } from "@/components/form-error";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrary } from "@/features/library/library-context";
import type { Deck } from "@/lib/api";
import { titleFrom } from "@/lib/utils";
import { useDecks } from "./use-decks";

const GRID = "grid grid-cols-2 gap-3 @md:gap-5 @3xl:grid-cols-3";

/** The saved flashcards, of one PDF or all. */
export function DeckList({ documentId }: { documentId?: number }) {
  const { decks, error } = useDecks();
  const shown = decks?.filter((deck) => !documentId || deck.document_id === documentId);

  if (error) return <FormError message={error} />;
  return (
    <div className="@container">
      {!shown ? (
        <div className={GRID} aria-label="Loading">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : shown.length ? (
        <ul className={GRID}>
          {shown.map((deck) => (
            <DeckTile key={deck.id} deck={deck} showPdf={!documentId} />
          ))}
        </ul>
      ) : (
        <p className="py-4 text-muted-foreground">
          Your flashcards are saved here. Enter a topic, or make them from a lesson or an answer.
        </p>
      )}
    </div>
  );
}

function DeckTile({ deck, showPdf }: { deck: Deck; showPdf: boolean }) {
  const { docs } = useLibrary();
  const pdf = docs?.find((doc) => doc.id === deck.document_id);
  return (
    <li className="min-w-0">
      <Link
        to={`/flashcards/${deck.id}`}
        style={coverStyle(deck.id)}
        className="relative flex h-32 items-end sm:h-44 overflow-hidden rounded-xl p-2 shadow-book sm:rounded-2xl sm:p-4 outline-none transition-transform duration-300 ease-gentle hover:-translate-y-1 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      >
        <CoverArt seed={deck.id} />
        <div className="relative w-full min-w-0 rounded-md bg-cover-label px-3 py-2 sm:rounded-lg sm:px-4 sm:py-3 text-cover-ink">
          <p className="line-clamp-2 text-sm leading-snug sm:text-base font-semibold break-words">{deck.title}</p>
          <p className="mt-0.5 truncate text-xs sm:mt-1 sm:text-sm">
            {deck.cards.length} {deck.cards.length === 1 ? "card" : "cards"}
            {showPdf && pdf && `, ${titleFrom(pdf.filename)}`}
          </p>
        </div>
      </Link>
    </li>
  );
}
