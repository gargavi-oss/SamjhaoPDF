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
      <MessagesSquare className="absolute top-1/2 left-5 size-5 -translate-y-1/2 text-highlight" aria-hidden />
      <Input
        aria-label="Ask all your PDFs"
        placeholder="Ask all your PDFs"
        maxLength={2000}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
        className="h-15 rounded-2xl pr-16 pl-13 text-lg md:text-lg"
      />
      <Button size="icon" aria-label="Ask" disabled={!question.trim()} className="absolute top-2 right-2">
        <ArrowUp />
      </Button>
    </form>
  );
}
