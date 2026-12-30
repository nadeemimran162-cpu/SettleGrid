import React from "react";

export default function Logo({
  className = "h-9",
  variant = "dark",
  showSublabel = true,
}) {
  const normalizedVariant = variant === "light" ? "light" : "dark";
  const isLight = normalizedVariant === "light";
  const toneClass = isLight ? "is-light" : "is-dark";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 36 36"
        className="h-full w-auto shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2"
          y="2"
          width="32"
          height="32"
          rx="9"
          fill={isLight ? "#0c3b2e" : "#f7f5ef"}
          stroke="#a88446"
          strokeWidth="1.6"
        />
        <path
          d="M10 13h16M10 23h16M14 9v18M22 9v18"
          stroke={isLight ? "#f7f5ef" : "#0c3b2e"}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="22" cy="13" r="2.2" fill="#c9a563" />
      </svg>

      <div className="leading-none text-left">
        <div
          className={`sg-logo-title ${toneClass} text-base sm:text-lg font-extrabold tracking-tight`}
        >
          Settle
          <span className="sg-logo-accent font-serif italic font-semibold">
            Grid
          </span>
        </div>
        {showSublabel && (
          <div
            className={`sg-logo-sub ${toneClass} text-[9px] uppercase tracking-[0.22em] mt-0.5`}
          >
            Ledger Studio
          </div>
        )}
      </div>
    </div>
  );
}