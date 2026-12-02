import { cn } from "@/lib/utils/cn";

import { fieldBoxClasses } from "./input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: React.Ref<HTMLTextAreaElement>;
}

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldBoxClasses, "min-h-24 resize-y px-3.5 py-3", className)}
      {...props}
    />
  );
}
