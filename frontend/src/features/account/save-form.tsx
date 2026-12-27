import { type FormEvent, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { FormError } from "@/components/form-error";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import type { User } from "@/lib/api";

interface Props {
  action: string;
  saved: string; // what to say afterwards
  save: (form: FormData) => Promise<User>;
  children: ReactNode;
}

/** A form that changes the account. */
export function SaveForm({ action, saved, save, children }: Props) {
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    try {
      setUser(await save(new FormData(form)));
      for (const input of form.querySelectorAll<HTMLInputElement>("input[type=password]")) {
        input.value = "";
      }
      toast.success(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {children}
      <FormError message={error} />
      <Button className="w-fit" disabled={busy}>
        {action}
      </Button>
    </form>
  );
}
