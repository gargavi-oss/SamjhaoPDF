import { Check } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/auth-context";
import { GoogleButton } from "@/features/auth/google-button";
import * as api from "@/lib/api";

export function GoogleConnection() {
  const { user, setUser } = useAuth();

  async function connect(credential: string) {
    try {
      setUser(await api.connectGoogle(credential));
      toast.success("Google connected");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (!user?.has_google) return <GoogleButton onCredential={connect} />;
  return (
    <p className="flex items-center gap-2 font-medium">
      <Check className="size-4 text-primary" /> Connected
    </p>
  );
}
