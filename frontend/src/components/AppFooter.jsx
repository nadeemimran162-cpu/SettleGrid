import React from "react";
import Logo from "./Logo";

const YEAR = new Date().getFullYear();

const FOOTER_ITEMS = [
  { key: "copyright", label: `© ${YEAR} SettleGrid`, className: "" },
  { key: "stack", label: "Built with MERN", className: "" },
  { key: "legal", label: "Terms & Privacy", className: "sg-footer-legal" },
];

export default function AppFooter() {
  return (
    <footer className="sg-footer mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs">
        <Logo className="h-6" variant="dark" />
        {FOOTER_ITEMS.map(({ key, label, className }) => (
          <React.Fragment key={key}>
            <span className="sg-footer-dot" aria-hidden="true">
              ·
            </span>
            <span className={className || undefined}>{label}</span>
          </React.Fragment>
        ))}
      </div>
    </footer>
  );
}