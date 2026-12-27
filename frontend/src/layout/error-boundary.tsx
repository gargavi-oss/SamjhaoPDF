import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Shows a way out if a page crashes, instead of an empty screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-xl px-6 py-24">
        <h1 className="text-4xl font-bold tracking-tight">Something went wrong</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Your PDFs and lessons are safe. Load the page again to continue.
        </p>
        <Button size="lg" className="mt-8" onClick={() => window.location.reload()}>
          Load again
        </Button>
      </main>
    );
  }
}
