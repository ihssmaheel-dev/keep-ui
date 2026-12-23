import * as React from "react";

export function BrandMark({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2.25"
        y="2.25"
        width="15.5"
        height="15.5"
        rx="3.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="7" cy="7" r="1.3" fill="currentColor" />
      <circle cx="13" cy="13" r="1.3" fill="currentColor" />
      <path
        d="M12.5 7H13.5M6.5 13H7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
