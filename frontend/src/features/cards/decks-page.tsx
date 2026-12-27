import { Page } from "@/components/page";
import { DeckList } from "./deck-list";
import { TopicForm } from "./topic-form";

export default function DecksPage() {
  return (
    <Page title="Flashcards">
      <div className="grid gap-10">
        <TopicForm />
        <DeckList />
      </div>
    </Page>
  );
}
