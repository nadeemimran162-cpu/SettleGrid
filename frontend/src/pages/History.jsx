import React, { useMemo, useState, useEffect, useRef } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Lock,
  Calendar,
  Download,
  Upload,
  FileSpreadsheet,
} from "lucide-react";
import AppNavbar from "../components/AppNavbar";
import AppFooter from "../components/AppFooter";

const STORAGE_KEY = "sg_spaces_ledger_v1";
const LOCKED_MONTHS_KEY = "sg_locked_months_v1";
const PAGE_SIZE = 10;

const readJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey || "").split("-");
  if (!y || !m) return monthKey;
  const dt = new Date(Number(y), Number(m) - 1, 1);
  return Number.isNaN(dt.getTime())
    ? monthKey
    : dt.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function escapeCSV(val) {
  let str = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function downloadBlob(content, type, filename) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function History() {
  const [spaces, setSpaces] = useState(() => {
    const parsed = readJSON(STORAGE_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [lockedMonths, setLockedMonths] = useState(() => {
    const parsed = readJSON(LOCKED_MONTHS_KEY, {});
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  });

  const [query, setQuery] = useState("");
  const [spaceFilter, setSpaceFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const allExpenses = useMemo(() => {
    return spaces
      .flatMap((sp) =>
        (sp.expenses || []).map((e) => ({
          ...e,
          spaceId: sp.id,
          spaceName: sp.name,
        }))
      )
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  }, [spaces]);

  const categories = useMemo(() => {
    return Array.from(
      new Set(allExpenses.map((e) => e.category || "Other"))
    ).sort();
  }, [allExpenses]);

  const monthOptions = useMemo(() => {
    const map = new Map();
    allExpenses.forEach((exp) => {
      const mk = String(exp.date || "").slice(0, 7);
      if (!mk) return;
      const prev = map.get(mk) || { monthKey: mk, count: 0, total: 0 };
      prev.count += 1;
      prev.total += Number(exp.amount || 0);
      map.set(mk, prev);
    });
    return Array.from(map.values()).sort((a, b) =>
      b.monthKey.localeCompare(a.monthKey)
    );
  }, [allExpenses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExpenses.filter((e) => {
      if (
        selectedMonth !== "all" &&
        String(e.date || "").slice(0, 7) !== selectedMonth
      )
        return false;
      if (spaceFilter !== "all" && e.spaceId !== spaceFilter) return false;
      if (categoryFilter !== "all" && (e.category || "Other") !== categoryFilter)
        return false;
      if (!q) return true;
      return [e.paidBy, e.category, e.spaceName, e.note].some((field) =>
        String(field || "").toLowerCase().includes(q)
      );
    });
  }, [allExpenses, query, spaceFilter, categoryFilter, selectedMonth]);

  useEffect(() => {
    setPage(1);
  }, [query, spaceFilter, categoryFilter, selectedMonth]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginated = useMemo(
    () => filtered.slice(startIdx, startIdx + PAGE_SIZE),
    [filtered, startIdx]
  );

  const totalShown = useMemo(
    () => filtered.reduce((s, e) => s + Number(e.amount || 0), 0),
    [filtered]
  );

  const showingFrom = filtered.length === 0 ? 0 : startIdx + 1;
  const showingTo = Math.min(startIdx + PAGE_SIZE, filtered.length);

  const handleExportCSV = () => {
    if (filtered.length === 0) return showToast("No bills to export");
    const headers = [
      "Date",
      "Space",
      "Category",
      "Paid By",
      "Note",
      "Amount (PKR)",
    ];
    const rows = filtered.map((e) =>
      [
        e.date,
        e.spaceName,
        e.category || "Other",
        e.paidBy,
        e.note || "",
        Number(e.amount || 0),
      ]
        .map(escapeCSV)
        .join(",")
    );
    const label = selectedMonth === "all" ? getLocalTodayISO() : selectedMonth;
    downloadBlob(
      [headers.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8;",
      `settlegrid-bills-${label}.csv`
    );
    showToast(`Exported ${filtered.length} bills to CSV`);
  };

  const handleExportBackup = () => {
    const payload = {
      app: "SettleGrid",
      version: 1,
      exportedAt: new Date().toISOString(),
      spaces,
      lockedMonths,
    };
    downloadBlob(
      JSON.stringify(payload, null, 2),
      "application/json",
      `settlegrid-backup-${getLocalTodayISO()}.json`
    );
    showToast("Full backup downloaded (JSON)");
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        const importedSpaces = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.spaces)
          ? parsed.spaces
          : null;
        if (!importedSpaces) return showToast("Invalid backup file format");

        const importedLocks =
          parsed &&
          typeof parsed.lockedMonths === "object" &&
          !Array.isArray(parsed.lockedMonths)
            ? parsed.lockedMonths
            : lockedMonths;

        if (
          !window.confirm(
            `Restore ${importedSpaces.length} spaces from backup? This will replace your current data.`
          )
        ) {
          return;
        }

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(importedSpaces));
          localStorage.setItem(LOCKED_MONTHS_KEY, JSON.stringify(importedLocks));
        } catch {
          return showToast("Storage quota exceeded while restoring backup");
        }

        setSpaces(importedSpaces);
        setLockedMonths(importedLocks);
        setSelectedMonth("all");
        setSpaceFilter("all");
        setCategoryFilter("all");
        setQuery("");
        setPage(1);
        showToast("Backup restored successfully");
      } catch {
        showToast("Could not read backup file");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="sg-page min-h-screen flex flex-col overflow-x-hidden">
      <AppNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        <header className="sg-page-header border-b pb-4 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Bill <span className="sg-serif-gold font-semibold">History</span>
            </h1>
            <p className="sg-muted text-xs sm:text-sm mt-1">
              Search, filter, export CSV, or backup your personal ledger.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="sg-pill-summary rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs">
              Showing {filtered.length} bills:{" "}
              <span className="font-bold text-[#0c3b2e] tabular-nums">
                PKR {totalShown.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={handleExportCSV}
              className="sg-btn sg-btn-teal inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
              title="Download filtered bills as CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#ccfbf1]" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="sg-btn sg-btn-forest inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
              title="Download full JSON backup"
            >
              <Download className="w-3.5 h-3.5 text-[#d8bc88]" />
              Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="sg-btn sg-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
              title="Restore from a JSON backup file"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </div>
        </header>

        {/* Search & Filters */}
        <section className="sg-card rounded-2xl p-3 sm:p-4 shadow-xs space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative flex items-center">
              <Search className="w-4 h-4 text-[#8d6b32] absolute left-3 pointer-events-none" />
              <input
                type="text"
                aria-label="Search bills"
                placeholder="Search by name, category, space, or note..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="sg-input w-full rounded-xl pl-9 pr-3 py-2 text-sm outline-none transition-colors"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by space"
                value={spaceFilter}
                onChange={(e) => setSpaceFilter(e.target.value)}
                className="sg-input w-full rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors"
              >
                <option value="all">All Spaces</option>
                {spaces.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="sg-input w-full rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {monthOptions.length > 0 && (
            <div className="pt-2.5 border-t border-[#ece7dc] flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#8d6b32] shrink-0 mr-1">
                <Calendar className="w-3.5 h-3.5" />
                Month:
              </span>

              <button
                type="button"
                onClick={() => setSelectedMonth("all")}
                className={`sg-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  selectedMonth === "all" ? "is-active" : ""
                }`}
              >
                All Months
                <span className="sg-chip-count text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full">
                  {allExpenses.length}
                </span>
              </button>

              {monthOptions.map((m) => {
                const active = selectedMonth === m.monthKey;
                const isLocked = Boolean(lockedMonths?.[m.monthKey]);
                return (
                  <button
                    key={m.monthKey}
                    type="button"
                    onClick={() => setSelectedMonth(m.monthKey)}
                    className={`sg-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      active ? "is-active" : ""
                    }`}
                  >
                    <span>{formatMonthLabel(m.monthKey)}</span>
                    {isLocked && (
                      <Lock
                        className={`w-3 h-3 ${
                          active ? "text-[#d8bc88]" : "text-[#8d6b32]"
                        }`}
                      />
                    )}
                    <span className="sg-chip-count text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-full">
                      {m.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Table / Cards */}
        <section className="sg-card rounded-2xl shadow-xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#ece7dc] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-[#b5945b] shrink-0" />
              <h2 className="font-serif text-lg font-semibold tracking-tight text-[#0c3b2e] truncate">
                {selectedMonth === "all"
                  ? "All Logged Bills"
                  : `${formatMonthLabel(selectedMonth)} Bills`}
              </h2>
              {selectedMonth !== "all" && lockedMonths?.[selectedMonth] && (
                <span className="sg-badge-lock inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0">
                  <Lock className="w-2.5 h-2.5" /> Locked
                </span>
              )}
            </div>

            {selectedMonth !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedMonth("all")}
                className="text-xs font-semibold text-[#8d6b32] hover:text-[#0c3b2e] cursor-pointer shrink-0"
              >
                Show All
              </button>
            )}
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-[#f0ece2]">
            {paginated.length === 0 ? (
              <div className="sg-muted px-4 py-10 text-center text-xs">
                No bills match your filter.
              </div>
            ) : (
              paginated.map((exp) => (
                <div
                  key={exp.id}
                  className="p-4 space-y-1.5 hover:bg-[#faf8f3] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0f766e] truncate">
                        {exp.spaceName}
                      </div>
                      <div className="text-xs font-semibold text-[#8d6b32]">
                        {exp.paidBy}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold tabular-nums text-[#0c3b2e]">
                        PKR {Number(exp.amount || 0).toLocaleString()}
                      </div>
                      <div className="sg-muted text-[11px] tabular-nums">
                        {exp.date}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="sg-badge-cat inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                      {exp.category || "Other"}
                    </span>
                    <span className="sg-muted text-xs truncate">
                      {exp.note || "—"}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="sg-table-head text-xs font-bold uppercase tracking-wide">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Space</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Paid By</th>
                  <th className="px-5 py-3">Note</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ece2]">
                {paginated.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="sg-muted px-5 py-10 text-center text-xs"
                    >
                      No bills match your filter.
                    </td>
                  </tr>
                ) : (
                  paginated.map((exp) => (
                    <tr
                      key={exp.id}
                      className="hover:bg-[#faf8f3] transition-colors"
                    >
                      <td className="sg-muted px-5 py-3 tabular-nums whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#0f766e] whitespace-nowrap">
                        {exp.spaceName}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span className="sg-badge-cat inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
                          {exp.category || "Other"}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-semibold text-[#8d6b32] whitespace-nowrap">
                        {exp.paidBy}
                      </td>
                      <td className="sg-muted px-5 py-3">{exp.note || "—"}</td>
                      <td className="px-5 py-3 text-right font-bold tabular-nums text-[#0c3b2e] whitespace-nowrap">
                        PKR {Number(exp.amount || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {filtered.length > PAGE_SIZE && (
            <div className="sg-pagination-bar px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="sg-pill-summary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold tabular-nums shadow-xs">
                Showing{" "}
                <span className="font-bold text-[#0f766e]">
                  {showingFrom}–{showingTo}
                </span>{" "}
                of{" "}
                <span className="font-bold text-[#0c3b2e]">
                  {filtered.length}
                </span>{" "}
                bills
              </div>

              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="sg-page-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-[#a88446]" />
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      aria-current={num === safePage ? "page" : undefined}
                      className={`sg-page-num min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                        num === safePage ? "is-active" : ""
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="sg-page-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 text-[#a88446]" />
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="sg-toast fixed bottom-5 right-5 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}

      <AppFooter />
    </div>
  );
}