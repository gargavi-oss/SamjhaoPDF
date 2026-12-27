import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Short messages at the top. Call `toast()` from "sonner" to show one. */
export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="top-center" // the bottom of a phone screen has the tab bar and the question box
      mobileOffset={{ top: "calc(4.75rem + env(safe-area-inset-top))" }}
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
