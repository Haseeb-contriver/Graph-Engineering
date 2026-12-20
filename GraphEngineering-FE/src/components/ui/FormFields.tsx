import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

const fieldBaseClass =
  "w-full rounded-lg border border-[#cdd9d4] bg-white px-3 py-2 text-sm text-[#14221e] placeholder:text-[#7c8e88] focus:border-[#1f6f62] focus:outline-none focus:ring-2 focus:ring-[#1f6f62]/20 disabled:cursor-not-allowed disabled:bg-[#f3f6f5]";

export function FieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor?: string;
  children: string;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-sm font-medium text-[#22352f]"
    >
      {children}
      {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-medium text-rose-700">
      {message}
    </p>
  );
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(function Input({ className, hasError, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        fieldBaseClass,
        hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-200",
        className
      )}
      {...props}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function Textarea({ className, hasError, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        fieldBaseClass,
        "min-h-[84px] resize-y",
        hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-200",
        className
      )}
      {...props}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function Select({ className, hasError, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        fieldBaseClass,
        hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-200",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
