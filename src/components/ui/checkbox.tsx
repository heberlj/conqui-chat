import { CheckIcon } from "@/components/icons";

interface CheckboxProps {
  checked: boolean;
}

export function Checkbox({ checked }: CheckboxProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
        checked ? "bg-tg-blue" : "bg-transparent ring-1 ring-inset ring-tg-border"
      }`}
    >
      {checked && <CheckIcon className="h-3.5 w-3.5 text-white" />}
    </span>
  );
}
