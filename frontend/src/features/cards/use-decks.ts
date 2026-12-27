import { useEffect, useState } from "react";
import * as api from "@/lib/api";

/** All flashcards of the user. */
export function useDecks() {
  const [decks, setDecks] = useState<api.Deck[] | null>(null); // null while loading
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    api.listDecks().then(
      (list) => !ignore && setDecks(list),
      (e: Error) => !ignore && setError(e.message),
    );
    return () => {
      ignore = true;
    };
  }, []);

  return { decks, error };
}
