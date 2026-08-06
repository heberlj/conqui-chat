interface RadioProps {
  checked: boolean;
}

export function Radio({ checked }: RadioProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition-colors ${
        checked ? "ring-tg-blue" : "ring-tg-border"
      }`}
    >
      {checked && <span className="h-2.5 w-2.5 rounded-full bg-tg-blue" />}
    </span>
  );
}
