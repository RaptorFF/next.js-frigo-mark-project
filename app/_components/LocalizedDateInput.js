import { useRef } from "react";

export function formatDateForDisplay(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return value;

  return `${match[3]}.${match[2]}.${match[1]}.`;
}

export default function LocalizedDateInput({
  id,
  name,
  value,
  onChange,
  min,
  max,
  required,
  className = "",
}) {
  const inputRef = useRef(null);
  const openingPickerRef = useRef(false);

  const openDatePicker = (event) => {
    const input = inputRef.current;
    if (
      !input ||
      event.target === input ||
      openingPickerRef.current
    ) {
      return;
    }

    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }

    openingPickerRef.current = true;
    try {
      input.focus();
      input.click();
    } finally {
      openingPickerRef.current = false;
    }
  };

  return (
    <div
      onClick={openDatePicker}
      className={`relative flex w-full cursor-pointer items-center justify-between gap-3 focus-within:ring-2 focus-within:ring-blue-600 ${className}`}
    >
      <span
        aria-hidden="true"
        className={
          value ? "" : "text-gray-400 dark:text-slate-400"
        }
      >
        {value ? formatDateForDisplay(value) : "Izaberite datum"}
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-5 w-5 shrink-0"
      >
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </svg>
      <input
        ref={inputRef}
        id={id}
        type="date"
        name={name}
        lang="sr-Latn-RS"
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        required={required}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
      />
    </div>
  );
}
