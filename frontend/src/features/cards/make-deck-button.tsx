import { Layers } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import type { Deck } from "@/lib/api";
import { useMakeDeck } from "./use-make-deck";

interface Props extends ComponentProps<typeof Button> {
  request: () => Promise<Deck>;
}

export function MakeDeckButton({ request, ...props }: Props) {
  const { busy, make } = useMakeDeck();
  return (
    <Button {...props} disabled={busy} onClick={() => make(request)}>
      {busy ? <span className="scanner -my-1 scale-75" /> : <Layers />}
      {busy ? "Making flashcards" : "Make flashcards"}
    </Button>
  );
}
