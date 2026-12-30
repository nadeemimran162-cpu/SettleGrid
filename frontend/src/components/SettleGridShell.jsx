import React from "react";
import { Bell, ChevronDown, Plus } from "lucide-react";
import Logo from "./Logo";

const TABS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "history", label: "History" },
  { key: "spaces", label: "Spaces" },
  { key: "settlements", label: "Settlements" },
];

const AVATAR_PALETTE = [
  "is-sky",
  "is-emerald",
  "is-amber",
  "is-indigo",
  "is-rose",
  "is-teal",
];

const BADGE_TONES = new Set(["emerald", "amber", "rose", "sky", "neutral"]);

export function SettleGridLogo({ subtitle }) {
  return (
    <div className="flex flex-col">
      <Logo className="h-8" variant="light" />
      {subtitle ? (
        <div className="text-[11px] font-medium text-slate-500 pl-10 -mt-0.5">
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

export function SgCard({ children, className = "" }) {
  return <div className={`sg-ui-card rounded-xl ${className}`}>{children}</div>;
}

export function SgBadge({ tone = "neutral", children, className = "" }) {
  const toneClass = BADGE_TONES.has(tone) ? `is-${tone}` : "is-neutral";

  return (
    <span
      className={`sg-ui-badge ${toneClass} inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${className}`}
    >
      {children}
    </span>
  );
}

export function MemberAvatar({ name, size = "sm" }) {
  const initials = (name || "SG")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const paletteClass =
    AVATAR_PALETTE[
      Array.from(name || "").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
        AVATAR_PALETTE.length
    ];

  const dims = size === "md" ? "h-8 w-8 text-xs" : "h-6 w-6 text-[10px]";

  return (
    <span
      title={name}
      className={`sg-avatar ${paletteClass} ${dims} rounded-full font-bold inline-flex items-center justify-center shrink-0`}
    >
      {initials || "SG"}
    </span>
  );
}

export default function SettleGridShell({
  activeTab = "dashboard",
  onTabChange,
  spaces = [],
  activeSpaceId,
  onSpaceChange,
  userName = "Ali",
  primaryActionLabel,
  onPrimaryAction,
  children,
}) {
  const selectedSpaceId = activeSpaceId || spaces[0]?.id || "";

  return (
    <div className="sg-layout-shell min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sg-layout-header sticky top-0 z-30 border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <SettleGridLogo />

            {spaces.length > 0 && (
              <div className="relative hidden sm:block">
                <select
                  aria-label="Select space"
                  value={selectedSpaceId}
                  onChange={(e) => onSpaceChange?.(e.target.value)}
                  className="sg-shell-select appearance-none rounded-lg border pl-3 pr-8 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  {spaces.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      {sp.name} · {sp.type}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="sg-shell-bell p-1.5 rounded-lg cursor-pointer transition"
            >
              <Bell className="w-4 h-4" />
            </button>
            <MemberAvatar name={userName} size="md" />
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="sg-layout-subnav border-t">
          <nav
            aria-label="Workspace tabs"
            className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-6 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onTabChange?.(tab.key)}
                  className={`sg-layout-tab py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                    active ? "is-active" : ""
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {primaryActionLabel && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={onPrimaryAction}
              disabled={typeof onPrimaryAction !== "function"}
              className="sg-shell-action inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold shadow-2xs cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              {primaryActionLabel}
            </button>
          </div>
        )}
        {children}
      </main>

      {/* Compact Footer */}
      <footer className="sg-shell-compact-footer border-t">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2.5">
            <Logo className="h-6" variant="light" />
            <span>·</span>
            <span>Built with MERN</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Terms &amp; Privacy</span>
            <span>© {new Date().getFullYear()} SettleGrid</span>
          </div>
        </div>
      </footer>
    </div>
  );
}