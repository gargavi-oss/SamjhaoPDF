import { usePageTitle } from "@/lib/use-page-title";
import { SiteFrame } from "./site-frame";

// Keep this in step with what the app really does.
const SECTIONS = [
  [
    "What is saved",
    "Your name, email, the text of your PDFs, your chats, flashcards, lessons and which ones you have finished. Your password is saved only as a hash, which can't be turned back. The PDF file itself is deleted as soon as it has been read. If reading fails, it is kept until you try again or delete it.",
  ],
  [
    "What is sent to Google",
    "To write an answer, your question and the matching passages go to Google's AI. Lessons send the text of their pages, short PDFs are sent whole, and scanned pages are sent as pictures. The text also goes to an AI service that prepares it for the search. On Google's free service, Google may use this text to improve its products. Don't upload anything confidential.",
  ],
  ["Who can see it", "No other user can see your PDFs or chats. The people who run this site have access to its database."],
  [
    "Cookies",
    "One cookie keeps you logged in. Your browser also remembers your language and how you view your library. There is no advertising or tracking. The photos on this site load from Unsplash, which can see your IP address.",
  ],
  [
    "Deleting",
    "Deleting a PDF removes its text, chat, lessons and flashcards. Answers about it in the chat about all PDFs stay, without the quoted passages. Deleting your account removes everything.",
  ],
];

export function PrivacyPage() {
  usePageTitle("Your data");
  return (
    <SiteFrame>
      <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">What happens to your data</h1>
        <div className="mt-10 grid gap-4">
          {SECTIONS.map(([title, text]) => (
            <section key={title} className="rounded-xl border bg-card p-4 text-sm sm:rounded-2xl sm:p-8 sm:text-base">
              <h2 className="text-lg font-bold tracking-tight">{title}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
            </section>
          ))}
        </div>
      </main>
    </SiteFrame>
  );
}
