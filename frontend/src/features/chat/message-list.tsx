import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MakeDeckButton } from "@/features/cards/make-deck-button";
import { makeAnswerDeck, type Message } from "@/lib/api";
import type { Draft } from "@/lib/use-draft";
import { AnswerText } from "./answer-text";
import { withoutCitations } from "./citations";
import { SourceList } from "./source-list";
import { groupByPage, type SourcePage } from "./sources";

export function Question({ text }: { text: string }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-[0.9375rem] sm:px-5 sm:py-3 sm:text-base text-primary-foreground break-words whitespace-pre-wrap">
      {text}
    </p>
  );
}

function NotInPdf({ library }: { library: boolean }) {
  return (
    <p className="w-fit rounded-lg border border-highlight/60 bg-card px-4 py-3 text-sm">
      <strong className="font-medium">Not in your {library ? "PDFs" : "PDF"}.</strong>{" "}
      <span className="text-muted-foreground">This answer is from the AI's general knowledge.</span>
    </p>
  );
}

interface AnswerProps {
  message: Message;
  library: boolean; // in the chat about all PDFs, the names of the PDFs matter
  onOpenPage: (page: SourcePage) => void;
}

export function Answer({ message, library, onOpenPage }: AnswerProps) {
  const pages = groupByPage(message.sources);

  async function copy() {
    try {
      await navigator.clipboard.writeText(withoutCitations(message.content));
      toast.success("Answer copied");
    } catch {
      toast.error("Your browser didn't allow copying");
    }
  }

  return (
    <div className="grid gap-4">
      {message.basis === "general" && <NotInPdf library={library} />}
      <AnswerText text={message.content} sources={message.sources} pages={pages} onOpenPage={onOpenPage} />
      <div className="flex flex-wrap items-center gap-2">
        <SourceList pages={pages} showNames={library} onOpenPage={onOpenPage} />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy answer"
          title="Copy answer"
          onClick={copy}
          className="text-muted-foreground"
        >
          <Copy />
        </Button>
        {message.basis !== "chat" && (
          <MakeDeckButton
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            request={() => makeAnswerDeck(message.id)}
          />
        )}
      </div>
    </div>
  );
}

const STEPS = {
  searching: "Finding the right pages",
  reading: "Reading the PDF",
  writing: "Thinking",
  knowledge: "Thinking",
};

/** An answer that is still being written. */
export function DraftAnswer({ draft, library }: { draft: Draft | null; library: boolean }) {
  if (!draft?.text.trim()) {
    return (
      <p role="status" className="flex items-center gap-3 text-muted-foreground">
        <span className="scanner" />
        {STEPS[draft?.step ?? "searching"]}
      </p>
    );
  }
  return (
    <div className="grid gap-4">
      {draft.step === "knowledge" && <NotInPdf library={library} />}
      <AnswerText text={withoutCitations(draft.text)} />
    </div>
  );
}
