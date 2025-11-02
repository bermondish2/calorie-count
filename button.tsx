import * as React from "react";
import clsx from "@/lib/clsx";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default"|"secondary"|"ghost"; size?: "default"|"icon" };
export function Button({ className, variant="default", size="default", ...props }: Props) {
  const base = "inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition active:scale-[0.98]";
  const variants = {
    default: "bg-black text-white hover:opacity-90",
    secondary: "bg-white text-black border border-black/10 hover:bg-black/5",
    ghost: "bg-transparent hover:bg-black/5"
  } as const;
  const sizes = { default: "h-10 rounded-xl", icon: "h-9 w-9 rounded-xl p-0" } as const;
  return <button className={clsx(base, variants[variant], sizes[size], className)} {...props} />;
}
export default Button;
