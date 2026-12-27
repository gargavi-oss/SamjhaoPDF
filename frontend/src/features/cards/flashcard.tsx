import { CoverArt, coverStyle } from "@/components/book-cover";
import type { Card } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Props {
  card: Card;
  seed: number; // the color of the deck
  flipped: boolean;
  onFlip: () => void;
}

const FACE = "[grid-area:1/1] relative flex min-h-80 overflow-hidden rounded-3xl backface-hidden shadow-book sm:min-h-96";

/** A card with a question. It turns around to show the answer. */
export function Flashcard({ card, seed, flipped, onFlip }: Props) {
  return (
    <button
      type="button"
      onClick={onFlip}
      className="block w-full rounded-3xl text-left outline-none perspective-[1600px] focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <span
        className={cn(
          "grid transition-transform duration-500 ease-gentle transform-3d",
          flipped && "rotate-y-180",
        )}
      >
        <span aria-hidden={flipped} style={coverStyle(seed)} className={cn(FACE, "items-end p-4 sm:p-6")}>
          <CoverArt seed={seed} />
          <span className="relative w-full rounded-2xl bg-cover-label px-5 py-5 text-cover-ink sm:px-8 sm:py-7">
            <span className="block text-2xl leading-snug font-bold tracking-tight text-balance break-words sm:text-3xl">
              {card.front}
            </span>
            <span className="mt-3 block text-sm">Press to see the answer</span>
          </span>
        </span>
        <span
          aria-hidden={!flipped}
          className={cn(FACE, "rotate-y-180 flex-col justify-center border bg-card p-7 sm:p-12")}
        >
          <span className="mb-4 block text-sm text-muted-foreground">{card.front}</span>
          <span className="block text-xl leading-relaxed font-medium break-words sm:text-2xl sm:leading-relaxed">
            {card.back}
          </span>
        </span>
      </span>
    </button>
  );
}
