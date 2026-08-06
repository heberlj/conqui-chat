import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-xs font-medium text-tg-text-secondary"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export const inputClassName =
  "w-full rounded-lg bg-tg-input px-3 py-2.5 text-sm text-tg-text placeholder:text-tg-muted focus:outline-none focus:ring-2 focus:ring-tg-blue/50";
