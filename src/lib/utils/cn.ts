import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge only knows Tailwind's default scale. Our custom type tokens
 * (`text-table`, `text-stat`, …) would otherwise be mistaken for colours and
 * dropped when merged with `text-text-muted`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["xs", "table", "sm", "md", "lg", "xl", "2xl", "stat", "h1", "display"] },
      ],
      shadow: [{ shadow: ["xs", "sm", "card", "popover", "modal"] }],
      rounded: [{ rounded: ["xs", "sm", "input", "md", "lg", "xl", "card", "panel"] }],
    },
  },
});

/** Merge conditional class names and resolve Tailwind conflicts (last wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
