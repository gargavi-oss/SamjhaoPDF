import { type FormEvent, type ReactNode, useState } from "react";
import { BookCover } from "@/components/book-cover";
import { FormError } from "@/components/form-error";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import * as api from "@/lib/api";
import { usePageTitle } from "@/lib/use-page-title";
import { useAuth } from "./auth-context";
import { GoogleButton } from "./google-button";

interface Props {
  title: string;
  action: string;
  submit: (form: FormData) => Promise<api.User>;
  footer: ReactNode;
  children: ReactNode;
}

/** The page that logging in and signing up share. */
export function AuthForm({ title, action, submit, footer, children }: Props) {
  const { setUser } = useAuth();
  usePageTitle(title);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(request: () => Promise<api.User>) {
    setBusy(true);
    setError("");
    try {
      setUser(await request()); // app.tsx then opens the right page
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => submit(form));
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col">
        <header className="flex items-center justify-between px-5 py-5 sm:px-10">
          <Logo />
          <ThemeToggle />
        </header>
        <main className="mx-auto my-auto w-full max-w-md px-5 py-10 sm:px-8">
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          <p className="mt-3 mb-8 text-muted-foreground">{footer}</p>
          <GoogleButton onCredential={(credential) => run(() => api.logInWithGoogle(credential))} />
          <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or with your email
          </div>
          <form className="grid gap-5" onSubmit={handleSubmit}>
            {children}
            <FormError message={error} />
            <Button size="lg" disabled={busy}>
              {action}
            </Button>
          </form>
        </main>
      </div>
      <aside className="m-3 hidden flex-col justify-between overflow-hidden rounded-3xl bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div aria-hidden className="mx-auto grid w-full max-w-md grid-cols-3 items-end gap-6 pt-[12vh]">
          <BookCover title="Your notes" seed={2} className="animate-breathe [animation-delay:-2s]" />
          <BookCover title="Your textbook" seed={1} className="mb-10 animate-breathe" />
          <BookCover title="Your papers" seed={3} className="animate-breathe [animation-delay:-4s]" />
        </div>
        <p className="max-w-lg text-balance text-4xl leading-tight font-bold tracking-tight">
          Learn from the PDFs you already have, one lesson at a time.
        </p>
      </aside>
    </div>
  );
}

export const authLink = "font-medium text-primary underline-offset-4 hover:underline";
