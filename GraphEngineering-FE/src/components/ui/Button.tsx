import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#1f6f62] text-white hover:bg-[#17584d] focus-visible:ring-[#1f6f62] disabled:bg-[#8fbab3]",
  secondary:
    "bg-[#e8f2ef] text-[#17584d] hover:bg-[#d7eae4] focus-visible:ring-[#1f6f62]",
  outline:
    "border border-[#cdd9d4] bg-white text-[#14221e] hover:bg-[#f1f5f3] focus-visible:ring-[#1f6f62]",
  ghost:
    "bg-transparent text-[#354b44] hover:bg-[#ebf1ee] focus-visible:ring-[#1f6f62]",
  danger:
    "bg-[#b83b3b] text-white hover:bg-[#992e2e] focus-visible:ring-[#b83b3b] disabled:bg-[#dda0a0]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
}
