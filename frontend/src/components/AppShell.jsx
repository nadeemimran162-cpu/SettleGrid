import React from "react";
import { useNavigate } from "react-router-dom";
import Logo from "./Logo";

const YEAR = new Date().getFullYear();

export default function AppShell({
  title,
  subtitle,
  badge,
  action,
  maxWidth = "max-w-6xl",
  children,
}) {
  const navigate = useNavigate();
  const containerWidth = maxWidth || "max-w-6xl";

  return (
    <div className="sg-page min-h-screen flex flex-col">
      <header className="sg-shell-header sticky top-0 z-20 backdrop-blur border-b">
        <div
          className={`${containerWidth} mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4`}
        >
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="Go to SettleGrid Home"
            className="inline-flex items-center shrink-0 cursor-pointer transition hover:opacity-90"
          >
            <Logo className="h-9" variant="light" />
          </button>

          {action && <div className="flex items-center gap-3 shrink-0">{action}</div>}
        </div>
      </header>

      <main
        className={`flex-1 ${containerWidth} w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6`}
      >
        {(title || subtitle || badge) && (
          <div className="sg-page-header flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-5">
            <div className="min-w-0 space-y-1">
              {title && (
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight break-words">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="sg-muted text-sm break-words">{subtitle}</p>
              )}
            </div>

            {badge && (
              <span className="sg-pill-summary text-xs font-semibold px-3 py-1 rounded-full self-start sm:self-auto shrink-0">
                {badge}
              </span>
            )}
          </div>
        )}

        {children}
      </main>

      <footer className="sg-shell-footer border-t">
        <div
          className={`${containerWidth} mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs`}
        >
          <span>© {YEAR} SettleGrid · Shared Utility Ledger</span>
          <span className="text-[#d8bc88]">PKR Ready · Monthly Lock</span>
        </div>
      </footer>
    </div>
  );
}