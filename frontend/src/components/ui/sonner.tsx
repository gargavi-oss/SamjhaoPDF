import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Short messages in the corner. Call `toast()` from "sonner" to show one. */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-lg)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
