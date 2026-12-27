import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const pageCount = (n: number) => `${n} ${n === 1 ? "page" : "pages"}`;

/** "rent_agreement-2026.pdf" -> "rent agreement 2026" */
export const titleFrom = (filename: string) =>
  filename
    .replace(/\.pdf$/i, "")
    .replace(/[_\-.]+/g, " ")
    .trim() || filename;
