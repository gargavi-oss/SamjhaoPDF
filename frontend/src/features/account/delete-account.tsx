import { type FormEvent, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormError } from "@/components/form-error";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import * as api from "@/lib/api";

export function DeleteAccount() {
  const { user, setUser } = useAuth();
  const [password, setPassword] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    setConfirming(true);
  }

  async function remove() {
    setError("");
    try {
      await api.deleteAccount(password);
      setUser(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {user?.has_password && (
        <FormField
          label="Your password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      )}
      <FormError message={error} />
      <Button variant="outline" className="w-fit">
        Delete account
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete your account?"
        description="Your account, all your PDFs and all your chats will be deleted. You can't undo this."
        action="Delete everything"
        onConfirm={remove}
      />
    </form>
  );
}
