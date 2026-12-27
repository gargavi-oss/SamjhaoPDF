import { ArrowUp } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  disabled: boolean;
  startWith?: string;
  onSend: (question: string) => Promise<boolean>;
}

/** Enter sends the question, Shift+Enter starts a new line. */
export function Composer({ disabled, startWith = "", onSend }: Props) {
  const [text, setText] = useState(startWith);
  const question = text.trim();

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!question || disabled) return;
    setText("");
    const answered = await onSend(question);
    if (!answered) setText((current) => current || question);
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <form onSubmit={send} className="relative mx-auto w-full max-w-3xl">
      <Textarea
        aria-label="Your question"
        autoFocus={!!startWith}
        placeholder="Ask a question"
        maxLength={2000}
        rows={1}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKey}
        className="max-h-48 min-h-15 resize-none rounded-2xl bg-card py-4.5 pr-16 pl-5 md:text-base"
      />
      <Button
        size="icon"
        aria-label="Send"
        className="absolute right-2 bottom-2"
        disabled={!question || disabled}
      >
        <ArrowUp />
      </Button>
    </form>
  );
}
