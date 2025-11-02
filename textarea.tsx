import * as React from "react";
import clsx from "@/lib/clsx";
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={clsx("w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/10", className)} {...props} />
  )
);
Textarea.displayName = "Textarea";
export default Textarea;
