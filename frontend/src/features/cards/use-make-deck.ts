import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useLibrary } from "@/features/library/library-context";
import type { Deck } from "@/lib/api";

/** Makes flashcards and opens them. */
export function useMakeDeck() {
  const [busy, setBusy] = useState(false);
  const { refreshUsage } = useLibrary();
  const navigate = useNavigate();

  async function make(request: () => Promise<Deck>) {
    setBusy(true);
    try {
      const deck = await request();
      navigate(`/flashcards/${deck.id}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      refreshUsage();
    }
  }

  return { busy, make };
}
