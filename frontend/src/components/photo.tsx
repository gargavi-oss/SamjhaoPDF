import type { ReactNode } from "react";
import { type PhotoName, photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";

const WIDTHS = [480, 800, 1200, 1800];

interface Props {
  name: PhotoName;
  alt?: string; // left out when the photo is only decoration
  sizes: string; // how wide it is shown, so that small screens load a small file
  eager?: boolean; // for photos that are visible right away
  className?: string; // sets the size of the frame
  imageClassName?: string;
  children?: ReactNode; // drawn over the photo
}

/** A photo. If it can't load, the frame stays as a plain color. */
export function Photo({ name, alt = "", sizes, eager, className, imageClassName, children }: Props) {
  return (
    <div className={cn("relative isolate overflow-hidden bg-(--cover-blue)", className)}>
      <img
        src={photoUrl(name, 1200)}
        srcSet={WIDTHS.map((width) => `${photoUrl(name, width)} ${width}w`).join(", ")}
        sizes={sizes}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        onError={(event) => {
          event.currentTarget.hidden = true;
        }}
        className={cn("absolute inset-0 -z-10 size-full object-cover", imageClassName)}
      />
      {children}
    </div>
  );
}
