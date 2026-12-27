import { ArrowUp, MessagesSquare } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Asks the whole library from the start page. */
export function AskBar() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (question.trim()) navigate("/ask", { state: { question: question.trim() } });
  }

  return (
    <form onSubmit={submit} className="relative">
      <MessagesSquare className="absolute top-1/2 left-4 size-4.5 sm:left-5 sm:size-5 -translate-y-1/2 text-highlight" aria-hidden />
      <Input
        aria-label="Ask all your PDFs"
        placeholder="Ask all your PDFs"
        maxLength={2000}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        className="h-12 rounded-xl pr-13 pl-11 text-base sm:h-15 sm:rounded-2xl sm:pr-16 sm:pl-13 sm:text-lg"
      />
      <Button size="icon" aria-label="Ask" disabled={!question.trim()} className="absolute top-0.5 right-0.5 rounded-[18px] sm:top-2 sm:right-2 sm:rounded-md">
        <ArrowUp />
      </Button>
    </form>
  );
}
