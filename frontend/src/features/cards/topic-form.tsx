import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LanguageSelect } from "@/features/learn/language-select";
import { useLanguage } from "@/features/learn/languages";
import * as api from "@/lib/api";
import { useMakeDeck } from "./use-make-deck";

/** Flashcards about any topic, from one PDF or from all of them. */
export function TopicForm({ documentId }: { documentId?: number }) {
  const { busy, make } = useMakeDeck();
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useLanguage();

  function submit(event: FormEvent) {
    event.preventDefault();
    make(() => api.makeTopicDeck(documentId ?? null, topic.trim(), language));
  }

  return (
    <form onSubmit={submit} className="@container rounded-2xl border bg-card p-5 sm:p-7">
      <Label htmlFor="topic" className="text-lg font-bold tracking-tight">
        Which topic do you want to remember?
      </Label>
      <div className="mt-4 grid gap-3 @xl:grid-cols-[1fr_10rem_auto]">
        <Input
          id="topic"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          maxLength={200}
          placeholder="For example: compound interest"
          disabled={busy}
        />
        <LanguageSelect value={language} onChange={setLanguage} disabled={busy} />
        <Button disabled={busy || !topic.trim()}>
          {busy && <span className="scanner -my-1 scale-75" />}
          {busy ? "Making flashcards" : "Make flashcards"}
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {documentId
          ? "For a whole lesson, open the lesson and press Make flashcards."
          : "Searches all your PDFs for the topic."}
      </p>
    </form>
  );
}
