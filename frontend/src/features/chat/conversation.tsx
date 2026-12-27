import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import type { Doc } from "@/lib/api";
import { Composer } from "./composer";
import { Answer, DraftAnswer, Question } from "./message-list";
import type { SourcePage } from "./sources";
import { useConversation } from "./use-conversation";

const SUGGESTIONS = [
  "Explain the hardest part of this PDF",
  "What should I remember from this?",
  "Test me with five questions",
];
const FOLLOW_UPS = [
  ["Explain it more simply", "Explain that again in much simpler words, step by step."],
  ["Give me an example", "Give me another example of that, and work through it."],
  ["Test me", "Ask me three questions about that, one easy, one medium, one hard. Wait for my answers."],
];

interface Props {
  doc?: Doc; // left out in the chat about all PDFs
  startWith?: string; // already in the text box, for example "About lesson 2: "
  onOpenPage: (page: SourcePage) => void;
}

export function Conversation({ doc, startWith, onOpenPage }: Props) {
  const { messages, pending, draft, error, send } = useConversation(doc?.id);
  const end = useRef<HTMLDivElement>(null);
  const library = !doc;
  const navigate = useNavigate();
  const asked: string | undefined = useLocation().state?.question; // from the box on the start page
  const sent = useRef(false);
  const last = messages?.at(-1);

  useEffect(() => {
    if (!asked || !messages || sent.current) return;
    sent.current = true;
    navigate(".", { replace: true, state: null }); // so that loading again doesn't ask again
    send(asked);
  });

  // Not while text arrives, so you can read from the top without the page moving.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, pending, draft?.step, error]);

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-8">
        <div className="mx-auto grid max-w-3xl gap-6 sm:gap-8">
          {messages?.length === 0 && !pending && (
            <div className="py-2 sm:py-14">
              <h2 className="text-2xl leading-tight font-bold tracking-tight sm:text-4xl">
                What should I explain?
              </h2>
              <p className="mt-2 max-w-md text-sm sm:mt-3 sm:text-lg text-muted-foreground">
                {doc
                  ? "Ask about any topic, word or page. I explain it until it makes sense."
                  : "I look through your whole library and show you which PDF each answer comes from."}
              </p>
              {doc && (
                <div className="mt-5 grid gap-2 sm:mt-7 sm:grid-cols-3">
                  {SUGGESTIONS.map((text) => (
                    <button
                      key={text}
                      type="button"
                      onClick={() => send(text)}
                      className="rounded-lg border bg-card p-3 text-left text-sm sm:p-4 sm:text-base leading-snug font-medium outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {messages?.map((message) =>
            message.role === "user" ? (
              <Question key={message.id} text={message.content} />
            ) : (
              <Answer key={message.id} message={message} library={library} onOpenPage={onOpenPage} />
            ),
          )}
          {last?.role === "assistant" && last.basis !== "chat" && !pending && (
            <div className="-mt-3 flex flex-wrap gap-2">
              {FOLLOW_UPS.map(([label, message]) => (
                <Button key={label} variant="secondary" size="sm" onClick={() => send(message)}>
                  {label}
                </Button>
              ))}
            </div>
          )}
          {pending && (
            <>
              <Question text={pending} />
              <DraftAnswer draft={draft} library={library} />
            </>
          )}
          <FormError message={error} />
          <div ref={end} />
        </div>
      </div>
      <div className="px-3 pb-3 sm:px-10 sm:pb-6">
        <Composer key={startWith} startWith={startWith} disabled={!messages || !!pending} onSend={send} />
      </div>
    </>
  );
}
