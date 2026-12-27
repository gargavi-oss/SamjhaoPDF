import type { ReactNode } from "react";

interface Props {
  title: string;
  text?: string;
  children: ReactNode;
}

export function Section({ title, text, children }: Props) {
  return (
    <section className="@container rounded-2xl border bg-card p-4 sm:p-8">
      <div className="grid gap-6 @2xl:grid-cols-[1fr_1.3fr] @2xl:gap-12">
        <div>
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          {text && <p className="mt-1.5 max-w-72 text-sm text-muted-foreground">{text}</p>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
