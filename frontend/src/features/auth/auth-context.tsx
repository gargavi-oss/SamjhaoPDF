import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import * as api from "@/lib/api";

interface Auth {
  user: api.User | null;
  setUser: (user: api.User | null) => void;
  loading: boolean;
  googleClientId: string;
  limits: { pdfs: number; questions: number } | null; // null until the server answers
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.User | null>(null);
  const [session, setSession] = useState<api.Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.setOnLoggedOut(() => setUser(null));
    api
      .getSession()
      .then((session) => {
        setUser(session.user);
        setSession(session);
      })
      .catch(() => {}) // the forms show the error when they are used
      .finally(() => setLoading(false));
  }, []);

  const googleClientId = session?.google_client_id ?? "";
  const limits = session && { pdfs: session.pdf_limit, questions: session.questions_per_day };
  return (
    <AuthContext value={{ user, setUser, loading, googleClientId, limits }}>{children}</AuthContext>
  );
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}
