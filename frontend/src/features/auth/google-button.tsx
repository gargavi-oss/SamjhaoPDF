import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-context";

interface GoogleId {
  initialize(options: {
    client_id: string;
    callback: (response: { credential: string }) => void;
  }): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let script: Promise<void> | undefined;
function loadGoogle() {
  script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://accounts.google.com/gsi/client";
    tag.onload = () => resolve();
    tag.onerror = () => {
      script = undefined; // try again next time
      tag.remove();
      reject(new Error("blocked"));
    };
    document.head.append(tag);
  });
  return script;
}

const GOOGLE_HEIGHT = 40; // of Google's "large" button

/** Looks like our buttons. Google's own button has a fixed size and shape, so it lies on top,
 * invisible, and takes the click. It gives us a signed token, which the backend checks. */
export function GoogleButton({ onCredential }: { onCredential: (c: string) => void }) {
  const { googleClientId } = useAuth();
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callback.current = onCredential;
  });

  useEffect(() => {
    if (!googleClientId) return;
    let ignore = false;
    loadGoogle().then(
      () => {
        const element = holder.current;
        if (ignore || !element || !window.google) return;
        const { id } = window.google.accounts;
        id.initialize({
          client_id: googleClientId,
          callback: (response) => callback.current(response.credential),
        });
        const { offsetWidth, offsetHeight } = element.parentElement!;
        const width = Math.min(offsetWidth, 400); // Google allows no more
        element.replaceChildren();
        id.renderButton(element, { size: "large", text: "continue_with", width });
        element.style.width = `${width}px`;
        element.style.transform = `scale(${offsetWidth / width}, ${offsetHeight / GOOGLE_HEIGHT})`;
      },
      () => !ignore && setFailed(true),
    );
    return () => {
      ignore = true;
    };
  }, [googleClientId]);

  if (googleClientId && !failed) {
    return (
      <div className="group relative overflow-hidden rounded-lg focus-within:ring-[3px] focus-within:ring-ring/50">
        <Button asChild variant="outline" size="lg" className="w-full group-hover:bg-accent">
          <div aria-hidden>
            <GoogleLogo />
            Continue with Google
          </div>
        </Button>
        <div ref={holder} className="absolute top-0 left-0 origin-top-left opacity-[0.01]" />
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <Button type="button" variant="outline" size="lg" disabled>
        <GoogleLogo />
        Continue with Google
      </Button>
      <p className="text-sm text-muted-foreground">
        {failed
          ? "Google sign-in couldn't load. An ad blocker may be stopping it."
          : "Google sign-in isn't set up yet. Use your email for now."}
      </p>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
